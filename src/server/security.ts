import type { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// ============================================================================
// 1. HTML, URL & HEADER SANITIZATION (XSS & HEADER INJECTION PROTECTION)
// ============================================================================

export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function stripControlChars(input: unknown, maxLen = 500): string {
  return String(input ?? '')
    .replace(/[\r\n\0\x0B\x0C\x1B]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function stripUnsafeHtmlTags(input: unknown, maxLen = 4000): string {
  return String(input ?? '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<(iframe|object|embed|form|base|meta|link|svg)\b[\s\S]*?(?:<\/\1>|\/?>)/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:javascript|vbscript|data:text\/html|data:image\/svg\+xml)\s*:/gi, '')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeSafeHttpUrl(rawUrl: unknown, allowRelative = true): string | null {
  const val = String(rawUrl ?? '').trim();
  if (!val || val.length > 2000) return null;
  if (/[\r\n\0]/.test(val)) return null;
  if (allowRelative && val.startsWith('/') && !val.startsWith('//')) {
    return val;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(val)) {
    return val;
  }
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

// ============================================================================
// 2. HTTP SECURITY HEADERS & ORIGIN / CSRF PROTECTION
// ============================================================================

export function isHttpsRequest(req: Request): boolean {
  const xfProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return req.secure || xfProto === 'https';
}

export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  if (isHttpsRequest(req)) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

export function getRequestClientIp(req: Request): string {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const raw = forwarded || req.ip || req.socket?.remoteAddress || '127.0.0.1';
  return raw.replace(/^::ffff:/, '') || '127.0.0.1';
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function originProtectionMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!req.path.startsWith('/api/')) {
    next();
    return;
  }
  if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const originHeader = req.headers.origin;
  if (!originHeader || originHeader === 'null') {
    // Allow same-origin server/fetch requests or non-browser API tests without an Origin header
    next();
    return;
  }

  try {
    const originHost = new URL(originHeader).host.toLowerCase();
    const requestHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase();

    if (requestHost && originHost === requestHost) {
      next();
      return;
    }

    // Allow localhost dev bindings during local preview
    if (
      (originHost.startsWith('localhost:') || originHost.startsWith('127.0.0.1:')) &&
      (requestHost.startsWith('localhost:') || requestHost.startsWith('127.0.0.1:'))
    ) {
      next();
      return;
    }

    res.status(403).json({
      error: 'Blocked cross-origin state-changing request.',
      code: 'ORIGIN_MISMATCH',
    });
    return;
  } catch {
    res.status(403).json({
      error: 'Invalid Origin header on mutating request.',
      code: 'INVALID_ORIGIN',
    });
    return;
  }
}

// ============================================================================
// 3. NOSQL / SQL INJECTION & PROTOTYPE POLLUTION GUARD
// ============================================================================

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const SQL_PROBE_PARAM_RE =
  /(?:\bunion\b\s+\bselect\b|\bdrop\b\s+\btable\b|;\s*(?:delete|drop|insert|update|alter)\b|'\s*or\s*'?\d+'?\s*=\s*'?\d+'?|--\s|\/\*[\s\S]*?\*\/)/i;

export function containsNoSqlOperatorKeys(value: unknown, depth = 0): string | null {
  if (depth > 16 || value === null || value === undefined) return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = containsNoSqlOperatorKeys(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  if (typeof value === 'object') {
    for (const key of Object.keys(value as Record<string, unknown>)) {
      if (DANGEROUS_KEYS.has(key) || key.startsWith('$')) {
        return key;
      }
      const hit = containsNoSqlOperatorKeys((value as Record<string, unknown>)[key], depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}

export function sanitizePlainObject<T>(value: T, depth = 0): T {
  if (depth > 16 || value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => sanitizePlainObject(item, depth + 1)) as unknown as T;
  }
  if (typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (DANGEROUS_KEYS.has(key) || key.startsWith('$')) continue;
      clean[key] = sanitizePlainObject(val, depth + 1);
    }
    return clean as T;
  }
  return value;
}

export function inputInjectionGuardMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!req.path.startsWith('/api/')) {
    next();
    return;
  }

  // Block NoSQL operator / prototype pollution keys in query and body
  const queryBadKey = containsNoSqlOperatorKeys(req.query);
  if (queryBadKey) {
    res.status(400).json({ error: 'Invalid query parameter structure rejected.' });
    return;
  }

  const bodyBadKey = containsNoSqlOperatorKeys(req.body);
  if (bodyBadKey) {
    res.status(400).json({ error: 'Unsafe operator keys are not permitted in request payloads.' });
    return;
  }

  // Sanitize prototype keys on body
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizePlainObject(req.body);
  }

  // Guard query lookup values & route segments against SQL injection probes / path traversal
  for (const [paramName, paramVal] of Object.entries(req.query || {})) {
    const strVal = Array.isArray(paramVal) ? paramVal.map(String).join(' ') : String(paramVal ?? '');
    if (strVal.includes('\0') || SQL_PROBE_PARAM_RE.test(strVal)) {
      res.status(400).json({ error: `Rejected unsafe parameter "${paramName}".` });
      return;
    }
  }

  // Reject null bytes / path traversal in URL path
  if (req.path.includes('\0') || req.path.includes('..')) {
    res.status(400).json({ error: 'Invalid request path.' });
    return;
  }

  next();
}

export function isValidIdentifierParam(value: unknown, maxLen = 128): boolean {
  const s = String(value ?? '').trim();
  return Boolean(s && s.length <= maxLen && /^[a-zA-Z0-9_.\-@]+$/.test(s) && !s.includes('..'));
}

// ============================================================================
// 4. DDOS & SLIDING-WINDOW RATE LIMITERS
// ============================================================================

interface RateLimitBucket {
  hits: number[];
  blockedUntil?: number;
}

export function createRateLimiter(options: {
  name: string;
  windowMs: number;
  maxRequests: number;
  blockDurationMs?: number;
  keyGenerator?: (req: Request) => string;
  skip?: (req: Request) => boolean;
  message?: string;
}) {
  const buckets = new Map<string, RateLimitBucket>();
  const maxTrackedBuckets = 10000;

  // Periodic pruning prevents memory exhaustion from IP spray DDoS
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [k, b] of buckets.entries()) {
      b.hits = b.hits.filter((ts) => now - ts < options.windowMs);
      if (b.hits.length === 0 && (!b.blockedUntil || b.blockedUntil <= now)) {
        buckets.delete(k);
      }
    }
  }, Math.max(30000, options.windowMs));
  cleanupTimer.unref?.();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (options.skip?.(req)) {
      next();
      return;
    }

    const now = Date.now();
    const key = options.keyGenerator ? options.keyGenerator(req) : `${options.name}:${getRequestClientIp(req)}`;

    if (buckets.size >= maxTrackedBuckets && !buckets.has(key)) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey) buckets.delete(oldestKey);
    }

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { hits: [] };
      buckets.set(key, bucket);
    }

    if (bucket.blockedUntil && bucket.blockedUntil > now) {
      const retrySec = Math.max(1, Math.ceil((bucket.blockedUntil - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      res.status(429).json({
        error: options.message || `Too many requests. Please wait ${retrySec}s before retrying.`,
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfterSeconds: retrySec,
      });
      return;
    }

    bucket.hits = bucket.hits.filter((ts) => now - ts < options.windowMs);
    if (bucket.hits.length >= options.maxRequests) {
      if (options.blockDurationMs) {
        bucket.blockedUntil = now + options.blockDurationMs;
      }
      const oldestHit = bucket.hits[0] || now;
      const retrySec = Math.max(
        1,
        Math.ceil(((bucket.blockedUntil || oldestHit + options.windowMs) - now) / 1000)
      );
      res.setHeader('Retry-After', String(retrySec));
      res.status(429).json({
        error: options.message || `Rate limit exceeded. Try again in ${retrySec} seconds.`,
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfterSeconds: retrySec,
      });
      return;
    }

    bucket.hits.push(now);
    next();
  };
}

export const globalApiLimiter = createRateLimiter({
  name: 'global_api',
  windowMs: 60 * 1000,
  maxRequests: 240,
  blockDurationMs: 60 * 1000,
  message: 'Traffic threshold exceeded from your connection. Please retry in 60 seconds.',
});

export const authBurstLimiter = createRateLimiter({
  name: 'auth_burst',
  windowMs: 5 * 60 * 1000,
  maxRequests: 35,
  blockDurationMs: 5 * 60 * 1000,
  message: 'Too many authentication requests from this IP. Please wait a few minutes.',
});

export const publicWriteLimiter = createRateLimiter({
  name: 'public_write',
  windowMs: 60 * 1000,
  maxRequests: 25,
  blockDurationMs: 60 * 1000,
  message: 'Too many submissions in a short window. Please wait a moment.',
});

export const aiEndpointLimiter = createRateLimiter({
  name: 'ai_endpoint',
  windowMs: 60 * 1000,
  maxRequests: 15,
  blockDurationMs: 60 * 1000,
  message: 'AI request rate limit reached. Please wait 60 seconds.',
});

export const uploadEndpointLimiter = createRateLimiter({
  name: 'media_upload',
  windowMs: 5 * 60 * 1000,
  maxRequests: 20,
  blockDurationMs: 5 * 60 * 1000,
  message: 'Too many media uploads in a short period. Please wait a few minutes.',
});

// ============================================================================
// 5. BINARY MAGIC-BYTE IMAGE & VIDEO UPLOAD VALIDATOR (ANTI-EXPLOIT / SHELL)
// ============================================================================

type DetectedMedia = {
  mime: string;
  ext: '.jpg' | '.png' | '.webp' | '.mp4' | '.webm';
  kind: 'image' | 'video';
};

function detectBinaryMediaSignature(buf: Buffer): DetectedMedia | null {
  if (!buf || buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg', kind: 'image' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png', kind: 'image' };
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: '.webp', kind: 'image' };
  }

  // MP4 / MOV: "ftyp" at offset 4..8
  if (buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    return { mime: 'video/mp4', ext: '.mp4', kind: 'video' };
  }

  // WEBM / Matroska EBML header: 1A 45 DF A3
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return { mime: 'video/webm', ext: '.webm', kind: 'video' };
  }

  return null;
}

const POLYGLOT_MARKER_RE =
  /(?:<\s*script\b|<\s*html\b|<\s*svg\b|<\s*iframe\b|<\?\s*php\b|javascript:|onerror\s*=|onload\s*=)/i;

export function validateAndSaveSafeMedia(params: {
  uploadsDir: string;
  filename: string;
  dataUrl: string;
}):
  | {
      ok: true;
      outName: string;
      publicUrl: string;
      mimeType: string;
      sizeBytes: number;
    }
  | { ok: false; statusCode: number; error: string } {
  const { uploadsDir, filename, dataUrl } = params;

  const match = dataUrl.match(/^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Invalid base64 media payload format.',
    };
  }

  const declaredMime = match[1].toLowerCase().trim();
  const allowedDeclaredMimes = new Set([
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/webm',
    'video/quicktime',
  ]);

  if (!allowedDeclaredMimes.has(declaredMime)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Unsupported media format. Only verified JPG, PNG, WEBP images or MP4/WEBM videos are permitted.',
    };
  }

  const b64Clean = match[2].replace(/\s+/g, '');
  if (!b64Clean || b64Clean.length > 22 * 1024 * 1024) {
    return {
      ok: false,
      statusCode: 413,
      error: 'Uploaded media exceeds maximum allowed payload size.',
    };
  }

  const buffer = Buffer.from(b64Clean, 'base64');
  if (buffer.length < 16) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Corrupted or truncated media file rejected.',
    };
  }

  const detected = detectBinaryMediaSignature(buffer);
  if (!detected) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Invalid image or video binary signature. Spoofed, text, SVG, or script files are blocked.',
    };
  }

  // Enforce declared kind matches actual binary signature
  const declaredKind = declaredMime.startsWith('video/') ? 'video' : 'image';
  if (declaredKind !== detected.kind) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Uploaded file header does not match its declared media type.',
    };
  }

  const maxBytes = detected.kind === 'image' ? 5 * 1024 * 1024 : 15 * 1024 * 1024;
  if (buffer.length > maxBytes) {
    return {
      ok: false,
      statusCode: 413,
      error:
        detected.kind === 'image'
          ? 'Image exceeds maximum allowed size of 5 MB.'
          : 'Video exceeds maximum allowed size of 15 MB.',
    };
  }

  // Scan image buffers for embedded HTML/PHP/SVG polyglot exploit payloads
  if (detected.kind === 'image') {
    const sampleHead = buffer.subarray(0, Math.min(buffer.length, 4096)).toString('latin1');
    const sampleTail = buffer
      .subarray(Math.max(0, buffer.length - 4096), buffer.length)
      .toString('latin1');
    if (POLYGLOT_MARKER_RE.test(sampleHead) || POLYGLOT_MARKER_RE.test(sampleTail)) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Executable script or markup signature detected inside image file.',
      };
    }
  }

  // Enforce strict filename sanitization & path confinement inside uploadsDir
  const resolvedUploadsDir = path.resolve(uploadsDir);
  const rawBase = path.basename(String(filename || 'media'), path.extname(String(filename || '')));
  const cleanBase = rawBase.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/^_+/, '').slice(0, 40);
  const uniqueSuffix = `${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const outName = `${cleanBase || 'media'}_${uniqueSuffix}${detected.ext}`;
  const resolvedTarget = path.resolve(resolvedUploadsDir, outName);

  if (!resolvedTarget.startsWith(resolvedUploadsDir + path.sep)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Invalid upload destination path.',
    };
  }

  fs.writeFileSync(resolvedTarget, buffer);

  return {
    ok: true,
    outName,
    publicUrl: `/uploads/${outName}`,
    mimeType: detected.mime,
    sizeBytes: buffer.length,
  };
}

const ALLOWED_APP_EXTENSIONS = new Set([
  '.apk',
  '.ipa',
  '.exe',
  '.dmg',
  '.msi',
  '.zip',
  '.deb',
  '.appimage',
  '.mobileconfig',
]);

export function validateAndSaveAppBinary(params: {
  appsFilesDir: string;
  filename: string;
  dataBase64: string;
  maxBytes?: number;
}):
  | {
      ok: true;
      outName: string;
      downloadPath: string;
      extension: string;
      sizeBytes: number;
    }
  | { ok: false; statusCode: number; error: string } {
  const { appsFilesDir, filename, dataBase64, maxBytes = 50 * 1024 * 1024 } = params;
  const rawName = String(filename || '').trim();
  const ext = path.extname(rawName).toLowerCase();
  if (!ext || !ALLOWED_APP_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      statusCode: 400,
      error: `Unsupported app binary extension "${ext || 'none'}". Allowed: ${Array.from(ALLOWED_APP_EXTENSIONS).join(', ')}.`,
    };
  }

  let b64Clean = String(dataBase64 || '').trim();
  const dataUriMatch = b64Clean.match(/^data:[a-zA-Z0-9/+.-]+;base64,([A-Za-z0-9+/=\s]+)$/);
  if (dataUriMatch) {
    b64Clean = dataUriMatch[1];
  }
  b64Clean = b64Clean.replace(/\s+/g, '');

  if (!b64Clean || !/^[A-Za-z0-9+/=]+$/.test(b64Clean)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Invalid base64 binary payload for app file.',
    };
  }

  const buffer = Buffer.from(b64Clean, 'base64');
  if (buffer.length < 32) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Uploaded app package is empty or truncated.',
    };
  }
  if (buffer.length > maxBytes) {
    return {
      ok: false,
      statusCode: 413,
      error: `Uploaded app package exceeds ${Math.round(maxBytes / (1024 * 1024))} MB limit.`,
    };
  }

  // Block embedded HTML/PHP script shells inside binary uploads
  const headText = buffer.subarray(0, Math.min(512, buffer.length)).toString('utf8');
  if (/^\s*<(?:!doctype|html|script|svg|php|\?php)/i.test(headText)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Executable web script markup detected inside binary package upload.',
    };
  }

  const resolvedDir = path.resolve(appsFilesDir);
  if (!fs.existsSync(resolvedDir)) {
    fs.mkdirSync(resolvedDir, { recursive: true });
  }
  const rawBase = path.basename(rawName, ext);
  const cleanBase = rawBase.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/^_+/, '').slice(0, 48);
  const suffix = `${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
  const outName = `${cleanBase || 'apex_app'}_${suffix}${ext}`;
  const resolvedTarget = path.resolve(resolvedDir, outName);

  if (!resolvedTarget.startsWith(resolvedDir + path.sep)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Invalid upload destination path.',
    };
  }

  fs.writeFileSync(resolvedTarget, buffer);

  return {
    ok: true,
    outName,
    downloadPath: `/apps-files/${outName}`,
    extension: ext,
    sizeBytes: buffer.length,
  };
}

// ============================================================================
// 6. HTTP-ONLY COOKIE SESSION HELPERS (REPLACES LOCALSTORAGE TOKENS)
// ============================================================================

export const SESSION_COOKIE_NAME = 'apex_sid';

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  const pairs = cookieHeader.split(';');
  for (const part of pairs) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export function extractSessionTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const tok = authHeader.slice(7).trim();
    if (tok && tok !== 'null' && tok !== 'undefined') return tok;
  }
  const headerTok = req.headers['x-session-token'];
  if (typeof headerTok === 'string' && headerTok.trim()) {
    return headerTok.trim();
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  const cookieTok = cookies[SESSION_COOKIE_NAME];
  if (cookieTok && cookieTok.trim()) {
    return cookieTok.trim();
  }
  return null;
}

export function isCrossSitePreviewRequest(req: Request): boolean {
  if (String(process.env.COOKIE_CROSS_SITE || '').toLowerCase() === 'true') {
    return true;
  }
  const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  const secFetchDest = String(req.headers['sec-fetch-dest'] || '').toLowerCase();
  if (secFetchSite === 'cross-site' || secFetchDest === 'iframe') {
    return true;
  }
  const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase();
  const host = (forwardedHost || String(req.headers.host || '')).toLowerCase();
  if (/^ais-(dev|pre)-/.test(host) && host.endsWith('.run.app')) {
    return true;
  }
  const origin = String(req.headers.origin || '').toLowerCase();
  if (origin && host) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost && originHost !== host) {
        return true;
      }
    } catch {
      // ignore malformed origin header
    }
  }
  return false;
}

export function shouldUseSecureCookie(req: Request): boolean {
  if (isHttpsRequest(req)) return true;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isLocalHost =
    host.startsWith('localhost') || host.startsWith('127.0.0.1') || host.startsWith('[::1]');
  if (!isLocalHost && (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production')) {
    return true;
  }
  return false;
}

export function getCookieSecuritySummary(req: Request): {
  httpOnly: true;
  secure: boolean;
  sameSite: 'Lax' | 'None';
  partitioned: boolean;
  isHttps: boolean;
} {
  const secure = shouldUseSecureCookie(req);
  const crossSite = secure && isCrossSitePreviewRequest(req);
  return {
    httpOnly: true,
    secure,
    sameSite: crossSite ? 'None' : 'Lax',
    partitioned: crossSite,
    isHttps: isHttpsRequest(req),
  };
}

export function setSessionCookie(req: Request, res: Response, token: string, maxAgeSec = 24 * 60 * 60): void {
  const boundedMaxAge = Math.max(300, Math.min(30 * 24 * 60 * 60, Math.round(maxAgeSec || 24 * 60 * 60)));
  const policy = getCookieSecuritySummary(req);
  const baseParts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${boundedMaxAge}`,
    'HttpOnly',
    `SameSite=${policy.sameSite}`,
  ];
  if (policy.secure) {
    baseParts.push('Secure');
  }
  if (policy.partitioned) {
    baseParts.push('Partitioned');
  }
  res.append('Set-Cookie', baseParts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const policy = getCookieSecuritySummary(req);
  const baseParts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    `SameSite=${policy.sameSite}`,
  ];
  if (policy.secure) {
    baseParts.push('Secure');
  }
  if (policy.partitioned) {
    baseParts.push('Partitioned');
  }
  res.append('Set-Cookie', baseParts.join('; '));
}
