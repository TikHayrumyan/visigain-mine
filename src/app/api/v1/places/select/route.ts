import { backendFetch, backendResponse } from "@/lib/api/backend-fetch";

const SELECT_TIMEOUT_MS = 8_000;

/** One picked business. The scan form fills name, address, website and category from the answer. */
export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => undefined);
  const upstream = await backendFetch("/api/v1/places/select", {
    method: "POST",
    body,
    signal: AbortSignal.timeout(SELECT_TIMEOUT_MS),
  });

  return backendResponse(upstream);
}
