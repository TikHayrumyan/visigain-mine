import { backendApiOrigin, backendSiteOrigin } from "@/lib/api/backend";
import { addressSelectionSchema, placePickRequestSchema } from "@/lib/api/places";

const SELECT_TIMEOUT_MS = 8_000;

function sameSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  if (!origin || !host) return false;

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** One picked street address. The form keeps the city and state for the fallback body. */
export async function POST(request: Request): Promise<Response> {
  if (!sameSite(request)) {
    return Response.json({ error: "cross_site_refused" }, { status: 403 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_state" }, { status: 400 });
  }

  const parsed = placePickRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "invalid_state" }, { status: 400 });
  }

  try {
    const upstream = await fetch(`${backendApiOrigin()}/api/v1/places/address-select`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        origin: backendSiteOrigin(),
      },
      body: JSON.stringify(parsed.data),
      signal: AbortSignal.timeout(SELECT_TIMEOUT_MS),
      cache: "no-store",
    });

    if (!upstream.ok) {
      return Response.json({ error: "unavailable" }, { status: upstream.status });
    }

    const address = addressSelectionSchema.safeParse(await upstream.json());

    if (!address.success) {
      return Response.json({ error: "unreadable" }, { status: 502 });
    }

    return Response.json({
      formattedAddress: address.data.formattedAddress,
      city: address.data.city,
      state: address.data.state,
    });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
