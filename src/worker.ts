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
  const p = url.pathname;
  return p === '/robots.txt' || p.startsWith('/api/public/media/');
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
      `+91 93431 11115 · whpdotorg@gmail.com`,
    ].join('\n');

    return jsonOut(
      {
        booking,
        emailConfirmation: {
          messageId: `<${reference.toLowerCase()}.${Date.now()}@mail.whitehorseproductions.org>`,
          reference,
          to: email,
          from: 'White Horse Productions <whpdotorg@gmail.com>',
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
    const phone = cleanStr(body.phone, 40);
    const company = cleanStr(body.company, 160);
    const inquiryType = cleanStr(body.inquiryType, 100);
    const eventDate = cleanStr(body.eventDate, 80);
    const eventLocation = cleanStr(body.eventLocation, 140);
    const audienceSize = cleanStr(body.audienceSize, 80);
    const message = cleanStr(body.message, 2500);

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
      return jsonOut(
        {error: 'Please enter your name, a valid email address, and project requirements.'},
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
      phone: phone || 'Not provided',
      company: company || 'Independent / Private',
      inquiryType: inquiryType || 'Corporate Events',
      eventDate: eventDate || 'Flexible Timeline',
      eventLocation: eventLocation || 'Bengaluru / To Be Confirmed',
      audienceSize: audienceSize || 'To Be Confirmed',
      message,
      createdAt,
    };

    const textBody = [
      `Dear ${name},`,
      '',
      `Thank you for contacting White Horse Productions (${reference}).`,
      '',
      `ENQUIRY DETAILS`,
      `Organization: ${inquiry.company}`,
      `Phone: ${inquiry.phone}`,
      `Event Type: ${inquiry.inquiryType}`,
      `Target Date: ${inquiry.eventDate}`,
      `Event Location: ${inquiry.eventLocation}`,
      `Approximate Audience Size: ${inquiry.audienceSize}`,
      '',
      `Requirements:`,
      `"${message}"`,
      '',
      `Warm regards,`,
      `White Horse Productions`,
      `+91 93431 11115 · whpdotorg@gmail.com`,
    ].join('\n');

    return jsonOut(
      {
        inquiry,
        emailConfirmation: {
          messageId: `<${reference.toLowerCase()}.${Date.now()}@mail.whitehorseproductions.org>`,
          reference,
          to: email,
          from: 'White Horse Productions <whpdotorg@gmail.com>',
          subject: `Enquiry Confirmation — ${inquiry.inquiryType} (${reference})`,
          sentAt: createdAt,
          slaWindow: 'Enquiry logged · Bengaluru production desk reply within 1 business day',
          textBody,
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
        if (!cc.includes('no-store') && !cc.includes('s-maxage=0') && !cc.includes('max-age=0')) {
          await edgeCache.put(request, apiResponse.clone());
        }
      }
      return apiResponse;
    }

    // 3. Serve built SPA static assets from Cloudflare Workers ASSETS binding
    if (!env.ASSETS) {
      return new Response('Static ASSETS binding not configured.', {status: 500});
    }

    const p = url.pathname.replace(/\/+$/, '') || '/';

    // Permanent redirect from removed /about page to homepage
    if (method === 'GET' && p === '/about') {
      const target = new URL(`/${url.search}`, url.origin);
      return Response.redirect(target.toString(), 301);
    }

    // Permanent redirects from legacy /blog listing URLs to /works (preserving /blog/:slug articles)
    if (method === 'GET' && p === '/blog') {
      const target = new URL(`/works${url.search}`, url.origin);
      return Response.redirect(target.toString(), 301);
    }
    if (method === 'GET' && p.startsWith('/blog/category/')) {
      const rest = p.slice('/blog/category/'.length);
      const target = new URL(`/works/category/${rest}${url.search}`, url.origin);
      return Response.redirect(target.toString(), 301);
    }

    const isHtmlNavigation =
      method === 'GET' &&
      (p === '/' ||
        p === '/home' ||
        p === '/services' ||
        p.startsWith('/services/') ||
        p === '/portfolio' ||
        p.startsWith('/portfolio/') ||
        p === '/works' ||
        p.startsWith('/works/') ||
        p === '/blog' ||
        p.startsWith('/blog/') ||
        p === '/contact' ||
        p === '/gifting' ||
        p === '/downloads' ||
        p === '/booking' ||
        p === '/admin' ||
        p.startsWith('/admin/') ||
        p === '/login' ||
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
            !seo.headers['Cache-Control']?.includes('no-store') &&
            !seo.headers['Cache-Control']?.includes('s-maxage=0') &&
            !seo.headers['Cache-Control']?.includes('max-age=0')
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
