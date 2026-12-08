import { backendFetch, backendResponse } from "@/lib/api/backend-fetch";

const SEARCH_TIMEOUT_MS = 8_000;

/**
 * The dropdown. A Server Action would queue each keystroke behind the previous one,
 * so this is a route the browser calls on the site's own host.
 */
export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => undefined);
  const upstream = await backendFetch("/api/v1/places/search", {
    method: "POST",
    body,
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
  });

  return backendResponse(upstream);
}
