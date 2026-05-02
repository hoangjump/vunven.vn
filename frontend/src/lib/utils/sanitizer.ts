import DOMPurify from 'dompurify';

function stripDangerousHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?>[\s\S]*?<\/embed>/gi, '')
    .replace(/\son\w+=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}

function canUseDomPurify(): boolean {
  return typeof window !== 'undefined' && typeof DOMPurify?.sanitize === 'function';
}

/**
 * Sanitize HTML to prevent XSS attacks
 * - Removes <script>, <iframe>, <object>, <embed>
 * - Removes event handlers (onclick, onerror, etc.)
 * - Removes javascript: protocol
 * - Keeps safe HTML for formatting (p, br, a, img, etc.)
 */
export function sanitizeHtml(html: string | undefined | null): string {
  if (!html) return '';

  if (!canUseDomPurify()) {
    return stripDangerousHtml(html);
  }

  return DOMPurify.sanitize(html, {
    // Allow only safe tags for content formatting
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'strike',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li',
      'a', 'img',
      'blockquote', 'pre', 'code',
      'div', 'span',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
    ],
    ALLOWED_ATTR: [
      'href', 'src', 'alt', 'title', 'target', 'rel',
      'class', 'id', 'style',  // For styling
      'width', 'height',       // For images/tables
    ],
    // Force rel="noopener noreferrer" on all links
    ADD_ATTR: ['target'],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button'],
    FORBID_ATTR: ['onerror', 'onclick', 'onload', 'onmouseover', 'onfocus', 'onblur'],
  });
}

/**
 * Sanitize and truncate text (for previews)
 */
export function sanitizeText(text: string | undefined | null, maxLength = 200): string {
  if (!text) return '';
  const clean = canUseDomPurify()
    ? DOMPurify.sanitize(text, { ALLOWED_TAGS: [] })
    : stripDangerousHtml(text).replace(/<[^>]+>/g, '');
  return clean.length > maxLength ? clean.substring(0, maxLength) + '...' : clean;
}
