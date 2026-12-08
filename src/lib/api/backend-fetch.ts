import "server-only";

import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { headers } from "next/headers";

const API = (process.env.VISIGAIN_API_ORIGIN ?? "https://origin.visigain.com").replace(/\/$/, "");

function sign(key: string, method: string, path: string, ip: string): string {
  const ts = Math.floor(Date.now() / 1000);
  const sig = createHmac("sha256", key).update(`v1\n${method}\n${path}\n${ip}\n${ts}`).digest("base64url");
  return `v=1;ip=${ip};ts=${ts};sig=${sig}`;
}

/** The only way to call the Visigain API. `path` starts with /api/v1 and may carry a query string. */
export async function backendFetch(
  path: string,
  init: {
    method?: "GET" | "POST" | "DELETE";
    body?: unknown;
    cookie?: string;
    /** Set when the visitor's browser sent `Sec-GPC: 1`. */
    secGpc?: boolean;
    signal?: AbortSignal;
  } = {},
): Promise<Response> {
  const key = process.env.FRONTEND_FORWARD_KEY;
  if (!key) throw new Error("FRONTEND_FORWARD_KEY is not set");
  const method = init.method ?? "GET";
  const url = new URL(API + path);
  // Vercel overwrites x-forwarded-for, so its first value is the visitor's real IP. Locally there is none.
  const first = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0]?.trim() ?? "";
  const ip = isIP(first) ? first : "127.0.0.1";
  const h: Record<string, string> = {
    accept: "application/json",
    "x-visigain-visitor": sign(key, method, url.pathname, ip),
  };
  if (init.body !== undefined) h["content-type"] = "application/json";
  if (init.cookie) h.cookie = init.cookie;
  if (init.secGpc) h["sec-gpc"] = "1";
  return fetch(url, {
    method,
    headers: h,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
    signal: init.signal,
  });
}

/** The API status and body, with nothing of ours added. */
export function backendResponse(upstream: Response): Response {
  const headers = new Headers();
  const type = upstream.headers.get("content-type");

  if (type) headers.set("content-type", type);

  return new Response(upstream.body, { status: upstream.status, headers });
}
