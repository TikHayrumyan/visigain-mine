import { backendFetch, backendResponse } from "@/lib/api/backend-fetch";

const SEARCH_TIMEOUT_MS = 8_000;

/** Address suggestions. A Server Action would queue each keystroke, so the field calls this route. */
export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => undefined);
  const upstream = await backendFetch("/api/v1/places/address-search", {
    method: "POST",
    body,
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
  });

  return backendResponse(upstream);
}
