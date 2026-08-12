/**
 * XSS & HTML Input Sanitizer Utility
 * Prevents Reflected, Stored, and DOM-based XSS attacks.
 */

/**
 * Escapes special HTML characters in plain text to prevent injection.
 */
export function escapeHtml(text: string): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Validates and sanitizes URLs to prevent javascript: or data:text/html scheme execution.
 */
export function sanitizeUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();

  // Allow standard web protocols, blob URLs, and safe image data URLs
  const isSafeProtocol =
    /^(https?:\/\/|blob:|data:image\/(png|jpeg|webp|gif|svg\+xml);base64,)/i.test(trimmed);

  if (isSafeProtocol || trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return trimmed;
  }

  // Block javascript:, vbscript:, data:text/html, etc.
  return '#unsafe-url';
}

/**
 * Sanitizes Markdown / formatted AI text by removing executable tags and handlers
 * while preserving legitimate markdown structure (headings, bold, lists, tables).
 */
export function sanitizeFormattedText(input: string): string {
  if (!input) return '';

  return input
    // Remove inline <script> tags and contents
    .replace(/<script\b[^<]*>([\s\S]*?)<\/script>/gi, '')
    // Remove <iframe>, <embed>, <object> tags and contents
    .replace(/<(iframe|embed|object|base|form|meta|style)\b[^<]*>([\s\S]*?)<\/\1>/gi, '')
    .replace(/<(iframe|embed|object|base|form|meta|style)\b[^>]*\/?>/gi, '')
    // Strip inline event handlers like onload=, onerror=, onclick=
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    // Neutralize javascript: href/src
    .replace(/\b(href|src)\s*=\s*["']?\s*javascript:[^"'>\s]+/gi, '$1="#"');
}
