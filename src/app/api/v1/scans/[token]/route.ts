import { scanCard } from "@/lib/api/scan-status";

/** The waiting page polls this. The grade itself is read on the server for the result page. */
export async function GET(_request: Request, context: { params: Promise<{ token: string }> }): Promise<Response> {
  const { token } = await context.params;
  const result = await scanCard(token);

  if ("httpStatus" in result) {
    return Response.json(result.body, { status: result.httpStatus });
  }

  return Response.json(result);
}
