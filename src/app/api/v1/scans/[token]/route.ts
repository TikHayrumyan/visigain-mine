import { scanCard } from "@/lib/api/scan-status";

const TOKEN = /^[A-Za-z0-9_-]{8,512}$/;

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

  const site = request.headers.get("sec-fetch-site");

  return site === "same-origin" || site === "same-site";
}

/** The waiting page polls this. The grade itself is read on the server for the result page. */
export async function GET(request: Request, context: { params: Promise<{ token: string }> }): Promise<Response> {
  if (!sameSite(request)) {
    return Response.json({ error: "cross_site_refused" }, { status: 403 });
  }

  const { token } = await context.params;

  if (!TOKEN.test(token)) {
    return Response.json({ error: "unknown" }, { status: 404 });
  }

  const result = await scanCard(token);

  if (result.status === "error") {
    return Response.json(
      { error: { code: result.code, message_key: result.messageKey, detail: result.detail } },
      { status: result.httpStatus },
    );
  }

  return Response.json(result.card);
}
