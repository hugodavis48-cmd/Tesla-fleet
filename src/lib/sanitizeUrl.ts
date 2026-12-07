const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

/**
 * Sanitizes URLs rendered in href/src attributes to block javascript:, vbscript:,
 * data:text/html, and SVG data URL script execution.
 */
export function sanitizeDisplayUrl(rawUrl?: string | null, fallback = '#'): string {
  const val = String(rawUrl || '').trim();
  if (!val) return fallback;
  if (val.startsWith('/') && !val.startsWith('//')) {
    return val;
  }
  if (SAFE_DATA_IMAGE_RE.test(val)) {
    return val;
  }
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return val;
    }
    if (parsed.protocol === 'mailto:' && !/[\r\n<>]/.test(val)) {
      return val;
    }
  } catch {
    // Allow clean relative asset paths without colons (e.g., "promo-plaid.jpg")
    if (!val.includes(':') && !val.startsWith('//') && /^[a-zA-Z0-9._/\-?=&%#]+$/.test(val)) {
      return val;
    }
  }
  return fallback;
}
