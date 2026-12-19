import type {AdminSessionInfo, CmsEnv, TipTapDoc, TipTapMark, TipTapNode} from './types.ts';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function isAccessConfigured(env: CmsEnv): boolean {
  const domain = (env.CF_ACCESS_TEAM_DOMAIN ?? '').trim();
  const aud = (env.CF_ACCESS_AUD ?? '').trim();
  return (
    domain.length > 0 &&
    aud.length > 0 &&
    !domain.includes('REPLACE_WITH_') &&
    !aud.includes('REPLACE_WITH_')
  );
}

export function normalizeMediaUrl(storageKey: string): string {
  if (!storageKey) return '';
  if (storageKey.startsWith('assets/')) {
    return `/${storageKey}`;
  }
  if (storageKey.startsWith('/assets/')) {
    return storageKey;
  }
  return `/api/public/media/${storageKey.replace(/^\/+/, '')}`;
}

export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function generateId(prefix = ''): string {
  const uuid =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix ? `${prefix}-${uuid}` : uuid;
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateRandomToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/* ---------- Password Hashing & HMAC Session for Local Preview Mode ---------- */

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return `pbkdf2$100000$${toBase64Url(salt)}$${toBase64Url(new Uint8Array(derived))}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10000) return false;
  const salt = fromBase64Url(parts[2]);
  const expected = parts[3];
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  const actual = toBase64Url(new Uint8Array(derived));
  return constantTimeEqual(actual, expected);
}

async function getLocalSessionSecret(env: CmsEnv): Promise<string> {
  const envSecret = (env.ADMIN_SESSION_SECRET ?? '').trim();
  if (envSecret.length >= 16) {
    return envSecret;
  }
  const existing = await env.DB.prepare('SELECT value FROM settings WHERE key = ?')
    .bind('local_session_secret')
    .first<{value: string}>();
  if (existing?.value && existing.value.length >= 32) {
    return existing.value;
  }
  const fresh = generateRandomToken(32);
  const now = new Date().toISOString();
  await env.DB.prepare(
    'INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO NOTHING',
  )
    .bind('local_session_secret', fresh, now)
    .run();
  const reread = await env.DB.prepare('SELECT value FROM settings WHERE key = ?')
    .bind('local_session_secret')
    .first<{value: string}>();
  return reread?.value || fresh;
}

export async function signLocalSessionToken(env: CmsEnv, email: string): Promise<string> {
  const secret = await getLocalSessionSecret(env);
  const payload = {
    sub: email,
    email,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12,
  };
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    {name: 'HMAC', hash: 'SHA-256'},
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64));
  return `${payloadB64}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifyLocalSessionToken(
  env: CmsEnv,
  token: string,
): Promise<{email: string} | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const secret = await getLocalSessionSecret(env);
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      {name: 'HMAC', hash: 'SHA-256'},
      false,
      ['verify'],
    );
    const sigBytes = fromBase64Url(sigB64);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes as unknown as BufferSource,
      encoder.encode(payloadB64),
    );
    if (!valid) return null;

    const payload = JSON.parse(decoder.decode(fromBase64Url(payloadB64))) as {
      email?: string;
      exp?: number;
    };
    if (!payload.email || typeof payload.exp !== 'number') return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return {email: payload.email};
  } catch {
    return null;
  }
}

/* ---------- Cloudflare Access JWKS JWT Verification ---------- */

interface JwkKey {
  kid: string;
  kty: string;
  alg?: string;
  use?: string;
  n: string;
  e: string;
}

const jwksCache = new Map<string, {keys: JwkKey[]; fetchedAt: number}>();

async function getAccessJwks(teamDomain: string, forceRefresh = false): Promise<JwkKey[]> {
  const cleanDomain = teamDomain.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const cached = jwksCache.get(cleanDomain);
  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < 5 * 60 * 1000) {
    return cached.keys;
  }
  const resp = await fetch(`https://${cleanDomain}/cdn-cgi/access/certs`);
  if (!resp.ok) {
    throw new Error(`Failed to fetch Cloudflare Access JWKS (${resp.status})`);
  }
  const data = (await resp.json()) as {keys?: JwkKey[]};
  const keys = Array.isArray(data.keys) ? data.keys : [];
  jwksCache.set(cleanDomain, {keys, fetchedAt: Date.now()});
  return keys;
}

function getCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(';');
  for (const part of cookies) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      const raw = part.slice(idx + 1).trim();
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    }
  }
  return null;
}

export async function verifyCloudflareAccessJwt(
  request: Request,
  env: CmsEnv,
): Promise<{ok: true; email: string} | {ok: false; status: 401 | 403; error: string}> {
  const teamDomain = (env.CF_ACCESS_TEAM_DOMAIN ?? '')
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '');
  const expectedAud = (env.CF_ACCESS_AUD ?? '').trim();

  if (!teamDomain || !expectedAud) {
    return {
      ok: false,
      status: 401,
      error: 'Cloudflare Access is not fully configured.',
    };
  }

  const assertion =
    request.headers.get('Cf-Access-Jwt-Assertion') ||
    getCookieValue(request.headers.get('Cookie'), 'CF_Authorization');

  if (!assertion) {
    return {
      ok: false,
      status: 401,
      error: 'Cloudflare Access authentication required.',
    };
  }

  const segments = assertion.split('.');
  if (segments.length !== 3) {
    return {ok: false, status: 401, error: 'Malformed Cloudflare Access token.'};
  }

  try {
    const header = JSON.parse(decoder.decode(fromBase64Url(segments[0]))) as {
      kid?: string;
      alg?: string;
    };
    const payload = JSON.parse(decoder.decode(fromBase64Url(segments[1]))) as {
      aud?: string | string[];
      iss?: string;
      exp?: number;
      nbf?: number;
      email?: string;
      common_name?: string;
    };

    if (header.alg !== 'RS256' || !header.kid) {
      return {ok: false, status: 401, error: 'Unsupported Access token algorithm.'};
    }

    let keys = await getAccessJwks(teamDomain);
    let jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) {
      keys = await getAccessJwks(teamDomain, true);
      jwk = keys.find((k) => k.kid === header.kid);
    }
    if (!jwk) {
      return {ok: false, status: 401, error: 'Unknown Cloudflare Access signing key.'};
    }

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      jwk as JsonWebKey,
      {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'},
      false,
      ['verify'],
    );

    const signedData = encoder.encode(`${segments[0]}.${segments[1]}`);
    const signature = fromBase64Url(segments[2]);
    const verified = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      signature as unknown as BufferSource,
      signedData,
    );
    if (!verified) {
      return {ok: false, status: 401, error: 'Invalid Cloudflare Access signature.'};
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || payload.exp < nowSec) {
      return {ok: false, status: 401, error: 'Cloudflare Access session expired.'};
    }
    if (typeof payload.nbf === 'number' && payload.nbf > nowSec + 60) {
      return {ok: false, status: 401, error: 'Cloudflare Access token not yet valid.'};
    }

    const audList = Array.isArray(payload.aud)
      ? payload.aud
      : typeof payload.aud === 'string'
        ? [payload.aud]
        : [];
    const audMatched = audList.some(
      (aud) => typeof aud === 'string' && constantTimeEqual(aud.trim(), expectedAud),
    );
    if (!audMatched) {
      if (!/^[0-9a-f]{64}$/.test(expectedAud)) {
        console.error(
          `[AccessAuth] CF_ACCESS_AUD format mismatch (length=${expectedAud.length}, expected 64 lowercase hex characters).`,
        );
      }
      return {ok: false, status: 403, error: 'Access token audience mismatch.'};
    }

    const expectedIssuer = `https://${teamDomain}`;
    if (!payload.iss || payload.iss.replace(/\/+$/, '') !== expectedIssuer) {
      return {ok: false, status: 403, error: 'Access token issuer mismatch.'};
    }

    const email = (payload.email ?? '').trim().toLowerCase();
    const allowlist = (env.ADMIN_ALLOWED_EMAILS ?? 'whpdotorg@gmail.com')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (!email || (allowlist.length > 0 && !allowlist.includes(email))) {
      return {
        ok: false,
        status: 403,
        error: 'This account is not authorized to access White Horse Productions CMS.',
      };
    }

    return {ok: true, email};
  } catch {
    return {ok: false, status: 401, error: 'Unable to validate Cloudflare Access session.'};
  }
}

export async function authenticateAdminRequest(
  request: Request,
  env: CmsEnv,
): Promise<
  | {ok: true; administrator: string; email: string; mode: 'cloudflare-access' | 'local-session'}
  | {ok: false; status: 401 | 403; error: string; session: AdminSessionInfo}
> {
  if (isAccessConfigured(env)) {
    const cf = await verifyCloudflareAccessJwt(request, env);
    if (cf.ok) {
      return {
        ok: true,
        administrator: cf.email,
        email: cf.email,
        mode: 'cloudflare-access',
      };
    }
    return {
      ok: false,
      status: cf.status,
      error: cf.error,
      session: {
        authenticated: false,
        mode: 'cloudflare-access',
        administrator: null,
        email: null,
      },
    };
  }

  // Local / preview session mode when Cloudflare Access is not active
  const storedHash = await env.DB.prepare('SELECT value FROM settings WHERE key = ?')
    .bind('admin_password_hash')
    .first<{value: string}>();
  const hasPasscodeEnv = Boolean((env.ADMIN_PASSCODE ?? '').trim());
  const needsSetup = !hasPasscodeEnv && !storedHash?.value;

  const authHeader = request.headers.get('Authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!bearer) {
    return {
      ok: false,
      status: 401,
      error: needsSetup
        ? 'Initial CMS administrator setup required.'
        : 'Administrator sign-in required.',
      session: {
        authenticated: false,
        mode: 'local-session',
        needsSetup,
        administrator: null,
        email: null,
      },
    };
  }

  const verified = await verifyLocalSessionToken(env, bearer);
  if (!verified) {
    return {
      ok: false,
      status: 401,
      error: 'Your CMS session has expired. Please sign in again.',
      session: {
        authenticated: false,
        mode: 'local-session',
        needsSetup,
        administrator: null,
        email: null,
      },
    };
  }

  return {
    ok: true,
    administrator: verified.email,
    email: verified.email,
    mode: 'local-session',
  };
}

/* ---------- TipTap Rich Text Sanitization & Serialization ---------- */

const ALLOWED_TEXT_ALIGNS = new Set(['left', 'center', 'right', 'justify']);

export function sanitizeLinkUrl(raw: unknown, allowRelative = true): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[\u0000-\u0020]/.test(trimmed)) return null;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:')
  ) {
    return null;
  }
  if (allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeCanonicalUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const safe = sanitizeLinkUrl(trimmed, false);
  return safe ?? '';
}

function sanitizeMarks(marks: unknown): TipTapMark[] | undefined {
  if (!Array.isArray(marks)) return undefined;
  const result: TipTapMark[] = [];
  for (const m of marks) {
    if (!m || typeof m !== 'object') continue;
    const mark = m as TipTapMark;
    if (mark.type === 'bold' || mark.type === 'italic') {
      result.push({type: mark.type});
    } else if (mark.type === 'link') {
      const href = sanitizeLinkUrl(mark.attrs?.href, true);
      if (href) {
        const isExternal = href.startsWith('http://') || href.startsWith('https://');
        result.push({
          type: 'link',
          attrs: {
            href,
            target: isExternal ? '_blank' : null,
            rel: isExternal ? 'noopener noreferrer' : null,
          },
        });
      }
    }
  }
  return result.length > 0 ? result : undefined;
}

function sanitizeAlignAttr(attrs: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
  const align = typeof attrs?.textAlign === 'string' ? attrs.textAlign : undefined;
  if (align && ALLOWED_TEXT_ALIGNS.has(align)) {
    return {textAlign: align};
  }
  return undefined;
}

function sanitizeNode(raw: unknown, depth = 0): TipTapNode | null {
  if (depth > 25 || !raw || typeof raw !== 'object') return null;
  const node = raw as TipTapNode;
  const type = node.type;

  if (type === 'text') {
    const text = typeof node.text === 'string' ? node.text : '';
    if (!text) return null;
    const marks = sanitizeMarks(node.marks);
    return marks ? {type: 'text', text, marks} : {type: 'text', text};
  }

  if (type === 'hardBreak') {
    return {type: 'hardBreak'};
  }

  if (type === 'horizontalRule') {
    return {type: 'horizontalRule'};
  }

  if (type === 'image') {
    const src = sanitizeLinkUrl(node.attrs?.src, true);
    if (!src) return null;
    const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt.trim().slice(0, 300) : '';
    const caption =
      typeof node.attrs?.caption === 'string' ? node.attrs.caption.trim().slice(0, 400) : '';
    const title = typeof node.attrs?.title === 'string' ? node.attrs.title.trim().slice(0, 300) : undefined;
    return {
      type: 'image',
      attrs: {
        src,
        alt,
        caption,
        ...(title ? {title} : {}),
      },
    };
  }

  const children = Array.isArray(node.content)
    ? (node.content.map((c) => sanitizeNode(c, depth + 1)).filter(Boolean) as TipTapNode[])
    : [];

  if (type === 'paragraph') {
    const attrs = sanitizeAlignAttr(node.attrs);
    return {
      type: 'paragraph',
      ...(attrs ? {attrs} : {}),
      ...(children.length > 0 ? {content: children} : {}),
    };
  }

  if (type === 'heading') {
    const rawLevel = Number(node.attrs?.level);
    const level = rawLevel === 1 || rawLevel === 2 || rawLevel === 3 ? rawLevel : 2;
    const align = sanitizeAlignAttr(node.attrs);
    return {
      type: 'heading',
      attrs: {level, ...(align ?? {})},
      ...(children.length > 0 ? {content: children} : {}),
    };
  }

  if (type === 'bulletList' || type === 'orderedList' || type === 'listItem' || type === 'blockquote') {
    return {
      type,
      ...(children.length > 0 ? {content: children} : {}),
    };
  }

  return null;
}

export function sanitizeTipTapDoc(input: unknown): TipTapDoc {
  let candidate: unknown = input;
  if (typeof candidate === 'string') {
    try {
      candidate = JSON.parse(candidate);
    } catch {
      candidate = null;
    }
  }
  if (!candidate || typeof candidate !== 'object') {
    return {type: 'doc', content: [{type: 'paragraph'}]};
  }
  const rawContent = Array.isArray((candidate as TipTapDoc).content)
    ? (candidate as TipTapDoc).content
    : [];
  const sanitized = rawContent
    .map((n) => sanitizeNode(n, 0))
    .filter(Boolean) as TipTapNode[];

  return {
    type: 'doc',
    content: sanitized.length > 0 ? sanitized : [{type: 'paragraph'}],
  };
}

export function extractPlainTextFromTipTap(doc: TipTapDoc): string {
  const parts: string[] = [];
  const walk = (node: TipTapNode) => {
    if (node.type === 'text' && node.text) {
      parts.push(node.text);
    } else if (Array.isArray(node.content)) {
      for (const child of node.content) {
        walk(child);
      }
      if (node.type === 'paragraph' || node.type === 'heading' || node.type === 'blockquote') {
        parts.push(' ');
      }
    }
  };
  for (const node of doc.content) {
    walk(node);
  }
  return parts.join('').replace(/\s+/g, ' ').trim();
}

/* ---------- Binary Image Upload Validation & Dimension Parsing ---------- */

export interface ValidatedImageInfo {
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif';
  extension: 'jpg' | 'png' | 'webp' | 'avif';
  width: number | null;
  height: number | null;
}

function readUint16BE(buf: Uint8Array, offset: number): number {
  return (buf[offset] << 8) | buf[offset + 1];
}

function readUint32BE(buf: Uint8Array, offset: number): number {
  return (
    ((buf[offset] << 24) >>> 0) +
    (buf[offset + 1] << 16) +
    (buf[offset + 2] << 8) +
    buf[offset + 3]
  );
}

function readUint24LE(buf: Uint8Array, offset: number): number {
  return buf[offset] | (buf[offset + 1] << 8) | (buf[offset + 2] << 16);
}

function readUint16LE(buf: Uint8Array, offset: number): number {
  return buf[offset] | (buf[offset + 1] << 8);
}

function parseJpegDimensions(buf: Uint8Array): {width: number; height: number} | null {
  let offset = 2;
  while (offset + 4 < buf.length) {
    if (buf[offset] !== 0xff) break;
    const marker = buf[offset + 1];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker >= 0xc0 && marker <= 0xc3 && offset + 8 < buf.length) {
      const height = readUint16BE(buf, offset + 5);
      const width = readUint16BE(buf, offset + 7);
      return {width, height};
    }
    const len = readUint16BE(buf, offset + 2);
    if (len < 2) break;
    offset += 2 + len;
  }
  return null;
}

function parseWebpDimensions(buf: Uint8Array): {width: number; height: number} | null {
  if (buf.length < 30) return null;
  const chunk = String.fromCharCode(buf[12], buf[13], buf[14], buf[15]);
  if (chunk === 'VP8X' && buf.length >= 30) {
    return {
      width: readUint24LE(buf, 24) + 1,
      height: readUint24LE(buf, 27) + 1,
    };
  }
  if (chunk === 'VP8 ' && buf.length >= 30 && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
    return {
      width: readUint16LE(buf, 26) & 0x3fff,
      height: readUint16LE(buf, 28) & 0x3fff,
    };
  }
  if (chunk === 'VP8L' && buf.length >= 25 && buf[20] === 0x2f) {
    const b0 = buf[21];
    const b1 = buf[22];
    const b2 = buf[23];
    const b3 = buf[24];
    return {
      width: 1 + (((b1 & 0x3f) << 8) | b0),
      height: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)),
    };
  }
  return null;
}

export function validateImageBinary(
  bytes: Uint8Array,
  declaredMimeType: string,
): ValidatedImageInfo | null {
  if (bytes.length < 16) return null;

  // Reject SVG, XML, HTML, or executable signatures immediately
  const headStr = decoder.decode(bytes.slice(0, Math.min(256, bytes.length))).trimStart().toLowerCase();
  if (
    headStr.startsWith('<svg') ||
    headStr.startsWith('<?xml') ||
    headStr.startsWith('<!doctype') ||
    headStr.startsWith('<html') ||
    headStr.startsWith('<script') ||
    (bytes[0] === 0x4d && bytes[1] === 0x5a) || // MZ
    (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) || // ELF
    (bytes[0] === 0x23 && bytes[1] === 0x21) // #!
  ) {
    return null;
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    if (declaredMimeType && !['image/jpeg', 'image/jpg', 'image/pjpeg'].includes(declaredMimeType.toLowerCase())) {
      return null;
    }
    const dims = parseJpegDimensions(bytes);
    return {
      mimeType: 'image/jpeg',
      extension: 'jpg',
      width: dims?.width ?? null,
      height: dims?.height ?? null,
    };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    if (declaredMimeType && declaredMimeType.toLowerCase() !== 'image/png') {
      return null;
    }
    const width = bytes.length >= 24 ? readUint32BE(bytes, 16) : null;
    const height = bytes.length >= 24 ? readUint32BE(bytes, 20) : null;
    return {
      mimeType: 'image/png',
      extension: 'png',
      width,
      height,
    };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    if (declaredMimeType && declaredMimeType.toLowerCase() !== 'image/webp') {
      return null;
    }
    const dims = parseWebpDimensions(bytes);
    return {
      mimeType: 'image/webp',
      extension: 'webp',
      width: dims?.width ?? null,
      height: dims?.height ?? null,
    };
  }

  // AVIF: ISO Base Media File Format ftypavif / ftypavis
  if (
    bytes.length >= 16 &&
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70 &&
    bytes[8] === 0x61 &&
    bytes[9] === 0x76 &&
    bytes[10] === 0x69 &&
    (bytes[11] === 0x66 || bytes[11] === 0x73)
  ) {
    if (declaredMimeType && declaredMimeType.toLowerCase() !== 'image/avif') {
      return null;
    }
    return {
      mimeType: 'image/avif',
      extension: 'avif',
      width: null,
      height: null,
    };
  }

  return null;
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}
