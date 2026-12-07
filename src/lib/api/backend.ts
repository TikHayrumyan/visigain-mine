import "server-only";

const DEFAULT_API_ORIGIN = "https://origin.visigain.com";

export function backendApiOrigin(): string {
  return (process.env.VISIGAIN_API_ORIGIN ?? DEFAULT_API_ORIGIN).replace(/\/$/, "");
}
