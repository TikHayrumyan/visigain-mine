import { backendFetch } from "@/lib/api/backend-fetch";
import { consentBodySchema, noticeCookie } from "@/lib/consent";

const TIMEOUT_MS = 8_000;

function visitorBid(request: Request): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) return undefined;

  return header
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("vg_bid="));
}

function secureRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.replace(":", "");

  return proto === "https";
}

/** Localhost is http, and a Secure cookie from the API would never be stored there. */
function forwardCookie(cookie: string, secure: boolean): string {
  return secure ? cookie : cookie.replace(/;\s*Secure/gi, "");
}

/**
 * Records that the privacy notice was shown, agreed to, or opted out of.
 * The browser id cookie comes back from the API; the choice itself stays on our host.
 */
export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  const parsed = consentBodySchema.safeParse(body);
  const event = parsed.success
    ? parsed.data.event
    : body && typeof body === "object" && "event" in body && typeof body.event === "string"
      ? body.event
      : "";
  const upstream = await backendFetch(`/api/v1/consent?event=${encodeURIComponent(event)}`, {
    method: "POST",
    cookie: visitorBid(request),
    secGpc: request.headers.get("sec-gpc") === "1",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const headers = new Headers();
  const type = upstream.headers.get("content-type");
  const secure = secureRequest(request);

  if (type) headers.set("content-type", type);

  for (const cookie of upstream.headers.getSetCookie()) {
    headers.append("set-cookie", forwardCookie(cookie, secure));
  }

  if (upstream.ok && parsed.success && parsed.data.event !== "shown") {
    headers.append("set-cookie", noticeCookie(parsed.data.version, parsed.data.event, secure));
  }

  if (!upstream.ok) {
    return new Response(upstream.body, { status: upstream.status, headers });
  }

  return new Response(null, { status: upstream.status, headers });
}
