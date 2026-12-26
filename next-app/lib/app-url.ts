export function getAppBaseUrl(defaultUrl = "https://frenchwithsylvie.online"): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_VERCEL_URL || defaultUrl;
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return defaultUrl;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}
