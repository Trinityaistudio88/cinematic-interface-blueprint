import { type Env, get } from "./http";

/**
 * Headers for application pages. Framing and content rules apply only once owner access is on,
 * because the editor preview has to frame and instrument the page.
 */
export function securityHeaders(env: Env): Record<string, string> {
  const base = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
  if (get(env, "OMNI_OWNER_ACCESS_ENABLED") !== "1") return base;
  return {
    ...base,
    "Strict-Transport-Security": "max-age=31536000",
    "X-Frame-Options": "DENY",
    // Inline scripts are required by server rendering; everything else is first party or listed.
    "Content-Security-Policy": [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data:",
      "connect-src 'self' https://raw.githubusercontent.com",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  };
}
