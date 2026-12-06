const DANGEROUS_BLOCK_TAGS_RE =
  /<\s*(script|style|iframe|object|embed|noscript|template)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;

const DANGEROUS_VOID_OR_OPEN_TAGS_RE =
  /<\s*\/?\s*(script|style|iframe|object|embed|link|meta|base|form|noscript|template)\b[^>]*>/gi;

const INLINE_EVENT_ATTR_RE =
  /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;

const SRCSET_ATTR_RE =
  /\s+srcset\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;

const DANGEROUS_URI_ATTR_RE =
  /(\s+(?:href|src|xlink:href|formaction|action)\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;

const HTML_COMMENT_RE = /<!--[\s\S]*?-->/g;

/**
 * Determine whether a URI scheme is unsafe for embedded IDE chat HTML.
 * @param {string} rawUrl
 * @returns {boolean}
 */
function isUnsafeUrl(rawUrl) {
  const normalized = String(rawUrl || '')
    .replace(/[\u0000-\u0020]+/g, '')
    .toLowerCase();

  if (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:text/html') ||
    normalized.startsWith('data:application/xhtml')
  ) {
    return true;
  }
  return false;
}

/**
 * Sanitize HTML fragments extracted from the IDE DOM before rendering in mobile UI.
 * @param {string} html
 * @returns {string}
 */
export function sanitizeHtml(html) {
  if (typeof html !== 'string' || html.length === 0) {
    return '';
  }

  let clean = html;
  clean = clean.replace(HTML_COMMENT_RE, '');
  clean = clean.replace(DANGEROUS_BLOCK_TAGS_RE, '');
  clean = clean.replace(DANGEROUS_VOID_OR_OPEN_TAGS_RE, '');
  clean = clean.replace(INLINE_EVENT_ATTR_RE, '');
  clean = clean.replace(SRCSET_ATTR_RE, '');

  clean = clean.replace(DANGEROUS_URI_ATTR_RE, (full, prefix, dq, sq, bare) => {
    const value = dq ?? sq ?? bare ?? '';
    if (isUnsafeUrl(value)) {
      return `${prefix}"#"`;
    }
    return full;
  });

  return clean;
}
