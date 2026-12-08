import { backendFetch, backendResponse } from "@/lib/api/backend-fetch";

const SELECT_TIMEOUT_MS = 8_000;

/** The pick. The same session as the search, called once. The signed selection comes back. */
export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => undefined);
  const upstream = await backendFetch("/api/v1/places/select", {
    method: "POST",
    body,
    signal: AbortSignal.timeout(SELECT_TIMEOUT_MS),
  });

  return backendResponse(upstream);
}
