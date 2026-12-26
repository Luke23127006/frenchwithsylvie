const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "s",
  "del",
  "u",
  "ul",
  "ol",
  "li",
  "blockquote",
  "code",
  "pre",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "span",
]);

const VOID_TAGS = new Set(["br", "hr"]);

const STRIP_CONTENT_TAGS_REGEX =
  /<\s*(script|style|iframe|object|embed|svg|math|noscript|template)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;

const COMMENT_REGEX = /<!--[\s\S]*?-->/g;
const TAG_REGEX = /<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*(\/?)\s*>/g;

/**
 * Zero-dependency HTML sanitizer for TipTap StarterKit rich-text feedback.
 * Strips dangerous elements/content and strips all HTML attributes on
 * allowlisted formatting tags so it runs safely on Vercel Serverless without jsdom.
 */
export function sanitizeFeedbackHtml(html: string): string {
  if (!html) return "";

  let current = html;
  for (let pass = 0; pass < 10; pass++) {
    const next = current
      .replace(COMMENT_REGEX, "")
      .replace(STRIP_CONTENT_TAGS_REGEX, "")
      .replace(TAG_REGEX, (_match, closingSlash: string, rawTagName: string) => {
        const tag = rawTagName.toLowerCase();
        if (!ALLOWED_TAGS.has(tag)) {
          return "";
        }
        if (VOID_TAGS.has(tag)) {
          return closingSlash ? "" : `<${tag} />`;
        }
        return closingSlash ? `</${tag}>` : `<${tag}>`;
      });

    if (next === current) break;
    current = next;
  }

  return current;
}
