import { backendFetch, backendResponse } from "@/lib/api/backend-fetch";

const SEARCH_TIMEOUT_MS = 8_000;

/**
 * Business-type suggestions. A Server Action would queue each keystroke behind the previous one,
 * so the field calls this route on the site's own host.
 */
export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).search;
  const upstream = await backendFetch(`/api/v1/categories/search${query}`, {
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
  });

  return backendResponse(upstream);
}
