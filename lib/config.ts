type HeaderBag = { get(name: string): string | null };

/** Public origin from env or proxy headers (works behind tunnels/proxies). */
export function getAppUrl(req?: Request): string {
  const fromEnv = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL)?.trim().replace(/\/+$/, "");
  if (fromEnv) return fromEnv;
  if (!req) return "http://localhost:3000";
  const headers = req.headers as HeaderBag;
  const first = (value: string | null) => value?.split(",")[0]?.trim() || "";
  const host = first(headers.get("x-forwarded-host")) || first(headers.get("host"));
  let fallbackProto = "https";
  try {
    fallbackProto = new URL(req.url).protocol.replace(":", "") || "https";
  } catch {
    // keep default
  }
  const isLocalHost = /^(localhost|127\.|\[::1\])/i.test(host);
  const proto = first(headers.get("x-forwarded-proto")) || (isLocalHost ? "http" : fallbackProto);
  if (host) return `${proto}://${host}`;
  return "http://localhost:3000";
}
