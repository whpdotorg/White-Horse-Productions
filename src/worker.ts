import {handleCmsApiRequest, resolveDynamicSeoHtml} from '../worker/router.ts';
import type {CmsEnv} from '../worker/types.ts';

function isEdgeCacheablePublicGet(url: URL, method: string): boolean {
  if (method !== 'GET') return false;
  if (url.searchParams.has('preview')) return false;
  if (
    url.pathname.startsWith('/api/admin/') ||
    url.pathname.startsWith('/admin') ||
    url.pathname === '/login'
  ) {
    return false;
  }
  return (
    url.pathname.startsWith('/api/public/') ||
    url.pathname === '/sitemap.xml' ||
    url.pathname === '/blog' ||
    url.pathname.startsWith('/blog/')
  );
}

const DEFAULT_HELD_DATES = [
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

function jsonOut(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {'Content-Type': 'application/json; charset=utf-8'},
  });
}

function cleanStr(val: unknown, maxLen = 500): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

async function handleLegacyStudioEndpoints(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();

  if (url.pathname === '/api/health' && method === 'GET') {
    return jsonOut({status: 'ok'});
  }

  if (url.pathname === '/api/availability' && method === 'GET') {
    return jsonOut({
      bookedDates: DEFAULT_HELD_DATES,
      timeSlots: ['10:00 IST', '11:30 IST', '14:30 IST', '17:00 IST'],
    });
  }

  if (url.pathname === '/api/bookings' && method === 'POST') {
    let body: Record<string, unknown> = {};
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonOut({error: 'Invalid JSON body.'}, 400);
    }

    const clientName = cleanStr(body.clientName, 120);
    const email = cleanStr(body.email, 160);
    const phone = cleanStr(body.phone, 60);
    const organization = cleanStr(body.organization, 160);
    const eventType = cleanStr(body.eventType, 80);
    const preferredDate = cleanStr(body.preferredDate, 20);
    const timeSlot = cleanStr(body.timeSlot, 40);
    const guestCount = Number(body.guestCount) || 0;
    const budgetTier = cleanStr(body.budgetTier, 80);
    const venuePreference = cleanStr(body.venuePreference, 120);
    const notes = cleanStr(body.notes, 1500);

    if (!clientName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !eventType || !preferredDate || !timeSlot) {
      return jsonOut(
        {
          error:
            'Please provide your name, a valid email address, event tier, date, and consultation time.',
        },
        400,
      );
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
      return jsonOut({error: 'Invalid production date format.'}, 400);
    }
    if (guestCount < 10 || guestCount > 25000) {
      return jsonOut({error: 'Guest count must be between 10 and 25,000.'}, 400);
    }

    const year = new Date().getFullYear();
    const reference = `WHP-${year}-${Math.floor(1000 + Math.random() * 9000)}`;
    const createdAt = new Date().toISOString();
    const booking = {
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
      status: 'Confirmed' as const,
      createdAt,
    };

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
      `Warm regards,`,
      `White Horse Productions`,
      `+91 93431 11115 · whitehorseproductions@gmail.com`,
    ].join('\n');

    return jsonOut(
      {
        booking,
        emailConfirmation: {
          messageId: `<${reference.toLowerCase()}.${Date.now()}@mail.whitehorseproductions.org>`,
          reference,
          to: email,
          from: 'White Horse Productions <whitehorseproductions@gmail.com>',
          subject: `Production Hold Confirmed — ${eventType} (${reference})`,
          sentAt: createdAt,
          slaWindow: 'Consultation slot locked · Venue & stage dossier in preparation',
          textBody,
        },
      },
      201,
    );
  }

  if (url.pathname === '/api/contact' && method === 'POST') {
    let body: Record<string, unknown> = {};
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonOut({error: 'Invalid JSON body.'}, 400);
    }

    const name = cleanStr(body.name, 120);
    const email = cleanStr(body.email, 160);
    const company = cleanStr(body.company, 160);
    const inquiryType = cleanStr(body.inquiryType, 80);
    const eventDate = cleanStr(body.eventDate, 40);
    const message = cleanStr(body.message, 2000);

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
      return jsonOut(
        {error: 'Please enter your name, a valid email address, and project details.'},
        400,
      );
    }

    const year = new Date().getFullYear();
    const reference = `INQ-${year}-${Math.floor(1000 + Math.random() * 9000)}`;
    const createdAt = new Date().toISOString();
    const inquiry = {
      reference,
      name,
      email,
      company: company || 'Independent / Private',
      inquiryType: inquiryType || 'General Production Inquiry',
      eventDate: eventDate || 'Flexible Timeline',
      message,
      createdAt,
    };

    return jsonOut(
      {
        inquiry,
        emailConfirmation: {
          messageId: `<${reference.toLowerCase()}.${Date.now()}@mail.whitehorseproductions.org>`,
          reference,
          to: email,
          from: 'White Horse Productions <whitehorseproductions@gmail.com>',
          subject: `Automated Confirmation: Inquiry Received (${reference})`,
          sentAt: createdAt,
          slaWindow: 'Automated dispatch completed · Producer reply within 4 business hours',
          textBody: `Dear ${name},\n\nThank you for contacting White Horse Productions (${reference}).\n\nSubmitted Note:\n"${message}"`,
        },
      },
      201,
    );
  }

  return null;
}

export default {
  async fetch(request: Request, env: CmsEnv): Promise<Response> {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();

    const cacheStorage = (globalThis as unknown as {caches?: {default?: Cache}}).caches;
    const edgeCache = cacheStorage?.default;
    const shouldCheckCache = Boolean(edgeCache && isEdgeCacheablePublicGet(url, method));

    if (shouldCheckCache && edgeCache) {
      const cached = await edgeCache.match(request);
      if (cached) {
        return cached;
      }
    }

    // 1. Existing booking / contact / health endpoints
    const legacyResp = await handleLegacyStudioEndpoints(request);
    if (legacyResp) return legacyResp;

    // 2. Unified CMS API & Sitemap & Media R2 streaming
    const apiResponse = await handleCmsApiRequest(request, env, {
      resolveLocalAsset: async (assetPath) => {
        if (!env.ASSETS) return null;
        const assetUrl = new URL(assetPath, url.origin);
        const resp = await env.ASSETS.fetch(new Request(assetUrl.toString()));
        return resp.ok ? resp : null;
      },
    });
    if (apiResponse) {
      if (shouldCheckCache && edgeCache && apiResponse.status === 200) {
        const cc = apiResponse.headers.get('Cache-Control') || '';
        if (!cc.includes('no-store')) {
          await edgeCache.put(request, apiResponse.clone());
        }
      }
      return apiResponse;
    }

    // 3. Serve built SPA static assets from Cloudflare Workers ASSETS binding
    if (!env.ASSETS) {
      return new Response('Static ASSETS binding not configured.', {status: 500});
    }

    const isHtmlNavigation =
      method === 'GET' &&
      (url.pathname === '/blog' ||
        url.pathname.startsWith('/blog/') ||
        url.pathname === '/admin' ||
        url.pathname.startsWith('/admin/') ||
        url.pathname === '/login' ||
        url.hostname.startsWith('admin.'));

    if (isHtmlNavigation) {
      const indexUrl = new URL('/index.html', url.origin);
      const assetRes = await env.ASSETS.fetch(new Request(indexUrl.toString()));
      if (assetRes.ok) {
        const baseHtml = await assetRes.text();
        const seo = await resolveDynamicSeoHtml(url, baseHtml, env);
        if (seo) {
          const response = new Response(seo.html, {
            status: seo.status,
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              ...seo.headers,
            },
          });
          if (
            shouldCheckCache &&
            edgeCache &&
            seo.status === 200 &&
            !seo.headers['Cache-Control']?.includes('no-store')
          ) {
            await edgeCache.put(request, response.clone());
          }
          return response;
        }
      }
    }

    return env.ASSETS.fetch(request);
  },
};
