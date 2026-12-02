import { backendApiOrigin, backendSiteOrigin } from "@/lib/api/backend";
import { categorySearchQuerySchema, categorySearchResponseSchema } from "@/lib/api/categories";

const SEARCH_TIMEOUT_MS = 8_000;

const EMPTY = { query: "", total: 0, types: [], googleCategories: [] };

function sameSite(request: Request): boolean {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  if (!host) return false;

  const origin = request.headers.get("origin");

  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  // A same-origin GET often carries no Origin. Sec-Fetch-Site still says where it came from.
  const site = request.headers.get("sec-fetch-site");

  return site === "same-origin" || site === "same-site";
}

/**
 * Business-type suggestions. A Server Action would queue each keystroke behind the previous one,
 * so the field calls this route on the site's own host.
 */
export async function GET(request: Request): Promise<Response> {
  if (!sameSite(request)) {
    return Response.json(EMPTY, { status: 403 });
  }

  const url = new URL(request.url);
  const parsed = categorySearchQuerySchema.safeParse({
    q: url.searchParams.get("q") ?? "",
    limit: url.searchParams.get("limit") ?? "",
    locale: url.searchParams.get("locale") ?? "",
  });

  if (!parsed.success) {
    return Response.json(EMPTY, { status: 400 });
  }

  const params = new URLSearchParams({
    q: parsed.data.q,
    limit: String(parsed.data.limit),
    locale: parsed.data.locale,
  });

  try {
    const upstream = await fetch(`${backendApiOrigin()}/api/v1/categories/search?${params}`, {
      headers: { accept: "application/json", origin: backendSiteOrigin() },
      signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
      cache: "no-store",
    });

    if (!upstream.ok) {
      return Response.json(EMPTY, { status: upstream.status });
    }

    const body = categorySearchResponseSchema.safeParse(await upstream.json());

    if (!body.success) {
      return Response.json(EMPTY, { status: 502 });
    }

    return Response.json({
      query: body.data.query,
      total: body.data.total,
      types: body.data.types,
      googleCategories: body.data.googleCategories,
    });
  } catch {
    return Response.json(EMPTY, { status: 503 });
  }
}
