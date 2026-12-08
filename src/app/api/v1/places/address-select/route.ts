import { backendFetch, backendResponse } from "@/lib/api/backend-fetch";

const SELECT_TIMEOUT_MS = 8_000;

/** One picked street address. The form keeps the city and state for the fallback body. */
export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => undefined);
  const upstream = await backendFetch("/api/v1/places/address-select", {
    method: "POST",
    body,
    signal: AbortSignal.timeout(SELECT_TIMEOUT_MS),
  });

  return backendResponse(upstream);
}
