export function sanitizeRedirectUrl(url: string | undefined | null, fallback: string): string {
  if (!url) return fallback;
  const trimmed = url.trim();
  // Allow only relative internal paths starting with a single "/" (reject "//...", "/\...", protocols, control chars)
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    /[\r\n\t\0]/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}
