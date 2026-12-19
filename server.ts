import dotenv from 'dotenv';
import express, {type Request as ExpressRequest, type Response as ExpressResponse} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {createLocalCmsEnv} from './server/cmsLocalAdapter.ts';
import {handleCmsApiRequest, resolveDynamicSeoHtml} from './worker/router.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface BookingRecord {
  reference: string;
  clientName: string;
  email: string;
  phone: string;
  organization: string;
  eventType: string;
  preferredDate: string;
  timeSlot: string;
  guestCount: number;
  budgetTier: string;
  venuePreference: string;
  notes: string;
  status: 'Confirmed' | 'Pending Review';
  createdAt: string;
}

interface ContactRecord {
  reference: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  inquiryType: string;
  eventDate: string;
  eventLocation: string;
  audienceSize: string;
  message: string;
  createdAt: string;
}

interface StoreData {
  bookings: BookingRecord[];
  contacts: ContactRecord[];
  heldDates: string[];
}

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const SEED_HELD_DATES = [
  '2026-12-19',
  '2026-12-20',
  '2026-12-24',
  '2026-12-25',
  '2026-12-31',
  '2027-01-01',
  '2027-01-09',
  '2027-01-16',
  '2027-01-23',
];

const SEED_BOOKINGS: BookingRecord[] = [
  {
    reference: 'WHP-2026-8412',
    clientName: 'Shashi Bhushan',
    email: 'concierge@stellarinnovations.example',
    phone: '+91 93431 11115',
    organization: 'Stellar Innovations Pvt. Ltd.',
    eventType: 'Corporate Events & MICE',
    preferredDate: '2026-12-19',
    timeSlot: '11:30 IST',
    guestCount: 450,
    budgetTier: '₹25L – ₹50L',
    venuePreference: 'Bengaluru Convention Center',
    notes: 'Annual corporate leadership showcase with custom wrap-around LED stage and partner awards.',
    status: 'Confirmed',
    createdAt: '2026-12-01T14:22:00.000Z',
  },
];

function ensureStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: StoreData = {
      bookings: SEED_BOOKINGS,
      contacts: [],
      heldDates: SEED_HELD_DATES,
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as StoreData;
    return {
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : SEED_BOOKINGS,
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      heldDates: Array.isArray(parsed.heldDates) ? parsed.heldDates : SEED_HELD_DATES,
    };
  } catch {
    return {
      bookings: SEED_BOOKINGS,
      contacts: [],
      heldDates: SEED_HELD_DATES,
    };
  }
}

function saveStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

function generateReference(prefix: string): string {
  const year = new Date().getFullYear();
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${digits}`;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function sanitizeText(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().slice(0, maxLength);
}

async function readRawRequestBody(req: ExpressRequest): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

async function expressToWebRequest(req: ExpressRequest): Promise<Request> {
  const proto =
    (typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].split(',')[0].trim()
      : req.protocol) || 'http';
  const host = req.headers.host || 'localhost:3000';
  const fullUrl = `${proto}://${host}${req.originalUrl}`;
  const method = req.method.toUpperCase();

  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) {
      for (const item of v) headers.append(k, item);
    } else {
      headers.set(k, v);
    }
  }

  if (method === 'GET' || method === 'HEAD') {
    return new Request(fullUrl, {method, headers});
  }

  const bodyBuf = await readRawRequestBody(req);
  return new Request(fullUrl, {
    method,
    headers,
    body: bodyBuf.length > 0 ? new Uint8Array(bodyBuf) : undefined,
  });
}

async function sendWebResponse(res: ExpressResponse, webRes: Response): Promise<void> {
  res.status(webRes.status);
  webRes.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  const ab = await webRes.arrayBuffer();
  res.send(Buffer.from(ab));
}

async function createServer() {
  const app = express();
  const cmsEnv = createLocalCmsEnv(__dirname);

  // CMS API + Sitemap + Media endpoints handled BEFORE express.json so multipart & JSON both stream cleanly
  app.use(async (req, res, next) => {
    const reqPath = req.path;
    if (
      reqPath === '/sitemap.xml' ||
      reqPath === '/robots.txt' ||
      reqPath.startsWith('/api/public/') ||
      reqPath.startsWith('/api/admin/')
    ) {
      try {
        const webReq = await expressToWebRequest(req);
        const webRes = await handleCmsApiRequest(webReq, cmsEnv, {
          resolveLocalAsset: async (assetPath) => {
            const safeRel = assetPath.replace(/^\/+/, '');
            const candidate = path.resolve(__dirname, 'public', safeRel);
            if (!candidate.startsWith(path.resolve(__dirname, 'public')) || !fs.existsSync(candidate)) {
              return null;
            }
            const ext = path.extname(candidate).toLowerCase();
            const mime =
              ext === '.jpg' || ext === '.jpeg'
                ? 'image/jpeg'
                : ext === '.png'
                  ? 'image/png'
                  : ext === '.webp'
                    ? 'image/webp'
                    : ext === '.avif'
                      ? 'image/avif'
                      : 'application/octet-stream';
            return new Response(fs.readFileSync(candidate), {
              status: 200,
              headers: {
                'Content-Type': mime,
                'X-Content-Type-Options': 'nosniff',
                'Cache-Control': 'public, max-age=3600',
              },
            });
          },
        });
        if (webRes) {
          await sendWebResponse(res, webRes);
          return;
        }
      } catch (err) {
        console.error('[CMS Bridge Error]', err);
        res.status(500).json({error: 'Internal CMS server error.'});
        return;
      }
    }
    next();
  });

  app.use(express.json({limit: '1mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({status: 'ok'});
  });

  app.get('/api/availability', (_req, res) => {
    const store = ensureStore();
    const bookedDates = Array.from(
      new Set([
        ...store.heldDates,
        ...store.bookings.map((b) => b.preferredDate),
      ]),
    ).sort();

    res.json({
      bookedDates,
      timeSlots: ['10:00 IST', '11:30 IST', '14:30 IST', '17:00 IST'],
    });
  });

  app.get('/api/bookings/:reference', (req, res) => {
    const ref = sanitizeText(req.params.reference, 40).toUpperCase();
    const store = ensureStore();
    const found = store.bookings.find((b) => b.reference.toUpperCase() === ref);
    if (!found) {
      res.status(404).json({error: 'No production reservation found for that reference code.'});
      return;
    }
    res.json({booking: found});
  });

  app.post('/api/bookings', (req, res) => {
    const clientName = sanitizeText(req.body?.clientName, 120);
    const email = sanitizeText(req.body?.email, 160);
    const phone = sanitizeText(req.body?.phone, 60);
    const organization = sanitizeText(req.body?.organization, 160);
    const eventType = sanitizeText(req.body?.eventType, 80);
    const preferredDate = sanitizeText(req.body?.preferredDate, 20);
    const timeSlot = sanitizeText(req.body?.timeSlot, 40);
    const guestCount = Number(req.body?.guestCount) || 0;
    const budgetTier = sanitizeText(req.body?.budgetTier, 80);
    const venuePreference = sanitizeText(req.body?.venuePreference, 120);
    const notes = sanitizeText(req.body?.notes, 1500);

    if (!clientName || !isValidEmail(email) || !eventType || !preferredDate || !timeSlot) {
      res.status(400).json({
        error: 'Please provide your name, a valid email address, event tier, date, and consultation time.',
      });
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
      res.status(400).json({error: 'Invalid production date format.'});
      return;
    }

    if (guestCount < 10 || guestCount > 25000) {
      res.status(400).json({error: 'Guest count must be between 10 and 25,000.'});
      return;
    }

    const store = ensureStore();
    const unavailable = new Set([
      ...store.heldDates,
      ...store.bookings.map((b) => b.preferredDate),
    ]);

    if (unavailable.has(preferredDate)) {
      res.status(409).json({
        error: 'That production date has just been reserved. Please select another available date.',
      });
      return;
    }

    let reference = generateReference('WHP');
    while (store.bookings.some((b) => b.reference === reference)) {
      reference = generateReference('WHP');
    }

    const createdAt = new Date().toISOString();
    const booking: BookingRecord = {
      reference,
      clientName,
      email,
      phone: phone || 'Not provided',
      organization: organization || 'Private Client',
      eventType,
      preferredDate,
      timeSlot,
      guestCount,
      budgetTier: budgetTier || 'Custom Production Scope',
      venuePreference: venuePreference || 'Bengaluru / Destination Venue',
      notes: notes || 'Standard executive production briefing.',
      status: 'Confirmed',
      createdAt,
    };

    store.bookings.push(booking);
    store.heldDates = Array.from(new Set([...store.heldDates, preferredDate]));
    saveStore(store);

    const messageId = `<${reference.toLowerCase()}.${Date.now()}@mail.whitehorseproductions.in>`;
    const textBody = [
      `Dear ${clientName},`,
      '',
      `Thank you for connecting with White Horse Productions ("Crafting Beyond Imagination. Perfecting Every Detail.").`,
      `Your production consultation and target event date hold is confirmed.`,
      '',
      `RESERVATION SUMMARY`,
      `Reference Code: ${reference}`,
      `Event Category: ${eventType}`,
      `Target Event Date: ${preferredDate}`,
      `Briefing Slot: ${timeSlot}`,
      `Estimated Guests: ${guestCount}`,
      `Venue / Destination: ${booking.venuePreference}`,
      `Allocated Scope: ${booking.budgetTier}`,
      '',
      `Our production team will walk you through our 5-step execution plan—from discovery & concept design to venue sourcing, ground transport, and on-ground execution.`,
      '',
      `Warm regards,`,
      `White Horse Productions`,
      `Ground Floor, KSCMF Guest House Building, #8 Cunningham Road, Bangalore`,
      `+91 93431 11115 · whitehorseproductions868@gmail.com · whpdotorg@gmail.com`,
    ].join('\n');

    res.status(201).json({
      booking,
      emailConfirmation: {
        messageId,
        reference,
        to: email,
        from: 'White Horse Productions <whitehorseproductions868@gmail.com>',
        subject: `Production Hold Confirmed — ${eventType} (${reference})`,
        sentAt: createdAt,
        slaWindow: 'Consultation slot locked · Venue & stage dossier in preparation',
        textBody,
      },
    });
  });

  app.post('/api/contact', (req, res) => {
    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 160);
    const phone = sanitizeText(req.body?.phone, 40);
    const company = sanitizeText(req.body?.company, 160);
    const inquiryType = sanitizeText(req.body?.inquiryType, 100);
    const eventDate = sanitizeText(req.body?.eventDate, 80);
    const eventLocation = sanitizeText(req.body?.eventLocation, 140);
    const audienceSize = sanitizeText(req.body?.audienceSize, 80);
    const message = sanitizeText(req.body?.message, 2500);

    if (!name || !isValidEmail(email) || !message) {
      res.status(400).json({
        error: 'Please enter your name, a valid email address, and project requirements.',
      });
      return;
    }

    const store = ensureStore();
    let reference = generateReference('INQ');
    while (store.contacts.some((c) => c.reference === reference)) {
      reference = generateReference('INQ');
    }

    const createdAt = new Date().toISOString();
    const inquiry: ContactRecord = {
      reference,
      name,
      email,
      phone: phone || 'Not provided',
      company: company || 'Independent / Private',
      inquiryType: inquiryType || 'Corporate Events',
      eventDate: eventDate || 'Flexible Timeline',
      eventLocation: eventLocation || 'Bengaluru / To Be Confirmed',
      audienceSize: audienceSize || 'To Be Confirmed',
      message,
      createdAt,
    };

    store.contacts.push(inquiry);
    saveStore(store);

    const messageId = `<${reference.toLowerCase()}.${Date.now()}@mail.whitehorseproductions.org>`;
    const textBody = [
      `Dear ${name},`,
      '',
      `Thank you for contacting White Horse Productions. Our Bengaluru studio desk has received your enquiry.`,
      '',
      `ENQUIRY SUMMARY`,
      `Reference: ${reference}`,
      `Organization: ${inquiry.company}`,
      `Phone: ${inquiry.phone}`,
      `Event Type: ${inquiry.inquiryType}`,
      `Event Date: ${inquiry.eventDate}`,
      `Event Location: ${inquiry.eventLocation}`,
      `Approximate Audience Size: ${inquiry.audienceSize}`,
      '',
      `Requirements:`,
      `"${message}"`,
      '',
      `Our Cunningham Road team will follow up within 1 business day to discuss venue options and production scope.`,
      '',
      `Warm regards,`,
      `White Horse Productions`,
      `Ground Floor, KSCMF Guest House Building, #8 Cunningham Road, Bangalore`,
      `+91 93431 11115 · whitehorseproductions868@gmail.com · whpdotorg@gmail.com`,
    ].join('\n');

    res.status(201).json({
      inquiry,
      emailConfirmation: {
        messageId,
        reference,
        to: email,
        from: 'White Horse Productions <whitehorseproductions868@gmail.com>',
        subject: `Enquiry Confirmation — ${inquiry.inquiryType} (${reference})`,
        sentAt: createdAt,
        slaWindow: 'Enquiry logged · Bengaluru production desk reply within 1 business day',
        textBody,
      },
    });
  });

  const isProd = process.env.NODE_ENV === 'production';

  // Permanent redirects from legacy /blog listing URLs to /works (preserving /blog/:slug articles)
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    const clean = req.path.replace(/\/+$/, '') || '/';
    const qIndex = req.originalUrl.indexOf('?');
    const qs = qIndex >= 0 ? req.originalUrl.slice(qIndex) : '';
    if (clean === '/blog') {
      res.redirect(301, `/works${qs}`);
      return;
    }
    if (clean.startsWith('/blog/category/')) {
      const rest = clean.slice('/blog/category/'.length);
      res.redirect(301, `/works/category/${rest}${qs}`);
      return;
    }
    next();
  });

  const shouldInjectSeo = (reqPath: string, hostHeader?: string): boolean => {
    const host = (hostHeader || '').toLowerCase();
    const clean = reqPath.replace(/\/+$/, '') || '/';
    return (
      host.startsWith('admin.') ||
      clean === '/' ||
      clean === '/home' ||
      clean === '/about' ||
      clean === '/services' ||
      clean.startsWith('/services/') ||
      clean === '/portfolio' ||
      clean.startsWith('/portfolio/') ||
      clean === '/works' ||
      clean.startsWith('/works/') ||
      clean === '/blog' ||
      clean.startsWith('/blog/') ||
      clean === '/contact' ||
      clean === '/gifting' ||
      clean === '/downloads' ||
      clean === '/booking' ||
      clean === '/admin' ||
      clean.startsWith('/admin/') ||
      clean === '/login'
    );
  };

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });

    app.use(async (req, res, next) => {
      if (req.method === 'GET' && shouldInjectSeo(req.path, req.headers.host)) {
        try {
          const templatePath = path.resolve(__dirname, 'index.html');
          const rawTemplate = fs.readFileSync(templatePath, 'utf-8');
          const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
          const proto = req.protocol || 'http';
          const reqUrl = new URL(`${proto}://${req.headers.host || 'localhost:3000'}${req.originalUrl}`);
          const seo = await resolveDynamicSeoHtml(reqUrl, transformed, cmsEnv);
          if (seo) {
            for (const [k, v] of Object.entries(seo.headers)) {
              res.setHeader(k, v);
            }
            res.status(seo.status).setHeader('Content-Type', 'text/html; charset=utf-8').send(seo.html);
            return;
          }
        } catch (err) {
          vite.ssrFixStacktrace(err as Error);
        }
      }
      next();
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, {index: false}));
    app.get('*', async (req, res) => {
      const indexHtmlPath = path.join(distDir, 'index.html');
      const baseHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
      if (shouldInjectSeo(req.path, req.headers.host)) {
        const proto =
          (typeof req.headers['x-forwarded-proto'] === 'string'
            ? req.headers['x-forwarded-proto'].split(',')[0].trim()
            : req.protocol) || 'http';
        const reqUrl = new URL(`${proto}://${req.headers.host || 'localhost:3000'}${req.originalUrl}`);
        const seo = await resolveDynamicSeoHtml(reqUrl, baseHtml, cmsEnv);
        if (seo) {
          for (const [k, v] of Object.entries(seo.headers)) {
            res.setHeader(k, v);
          }
          res.status(seo.status).setHeader('Content-Type', 'text/html; charset=utf-8').send(seo.html);
          return;
        }
      }
      res.sendFile(indexHtmlPath);
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`White Horse Productions server listening on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
