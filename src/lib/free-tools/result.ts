import { z } from "zod";

const ACCESS = ["allowed", "partly_blocked", "blocked", "unknown"] as const;
const ROBOTS = ["ok", "missing", "error", "unreachable"] as const;

export type CrawlerAccess = (typeof ACCESS)[number];

export type CheckFailure = "website" | "form" | "person" | "unreachable" | "rate" | "unavailable" | "failed";

const FAILURES: readonly CheckFailure[] = ["website", "form", "person", "unreachable", "rate", "unavailable", "failed"];

export function isCheckFailure(status: string): status is CheckFailure {
  return (FAILURES as readonly string[]).includes(status);
}
export type RobotsState = (typeof ROBOTS)[number];

const accessSchema = z.enum(ACCESS);
const robotsStateSchema = z.enum(ROBOTS);

const crawlerSchema = z
  .object({
    token: z.string().trim().min(1),
    access: accessSchema,
    operator: z.string().trim().min(1).nullish(),
    userInitiated: z.boolean().nullish(),
  })
  .passthrough();

const profileItemSchema = z
  .object({
    id: z.string().trim().min(1),
    state: z.enum(["present", "missing", "unknown"]),
    value: z.union([z.string(), z.number(), z.array(z.string()), z.null()]).optional(),
  })
  .passthrough();

export type CrawlerRow = {
  token: string;
  access: CrawlerAccess;
  operator: string;
  userInitiated: boolean;
};

export type CrawlerResult = {
  robots: RobotsState | null;
  directives: readonly string[];
  crawlers: readonly CrawlerRow[];
  summary: string | null;
  domain: string | null;
};

export type ProfileItem = {
  id: string;
  state: "present" | "missing" | "unknown";
  value: string;
};

export type ProfileResult = {
  items: readonly ProfileItem[];
  present: number | null;
  checked: number | null;
  placeId: string | null;
  selection: string | null;
};

export type KnownCrawler = {
  token: string;
  operator: string;
  userInitiated: boolean;
};

function record(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  return value as Record<string, unknown>;
}

function robotsState(value: unknown): RobotsState | null {
  const direct = robotsStateSchema.safeParse(value);

  if (direct.success) return direct.data;

  const body = record(value);

  if (!body) return null;

  for (const key of ["status", "state", "outcome"]) {
    const parsed = robotsStateSchema.safeParse(body[key]);

    if (parsed.success) return parsed.data;
  }

  return null;
}

function directives(value: unknown): string[] {
  const body = record(value);
  const list = Array.isArray(value) ? value : (body?.directives ?? body?.lines);

  if (!Array.isArray(list)) return [];

  return list.flatMap((item) => (typeof item === "string" && item.trim() ? [item.trim()] : []));
}

function summaryText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function domainOf(value: unknown): string | null {
  const body = record(value);
  const domain = body?.domain;

  return typeof domain === "string" && domain.trim() ? domain.trim() : null;
}

/** The crawler check. Rows without a known access value are left out. */
export function readCrawlerResult(body: unknown, known: readonly KnownCrawler[] = []): CrawlerResult | null {
  const recordBody = record(body);

  if (!recordBody || !Array.isArray(recordBody.crawlers)) return null;

  const catalogue = new Map(known.map((item) => [item.token, item]));
  const crawlers = recordBody.crawlers.flatMap((item) => {
    const parsed = crawlerSchema.safeParse(item);

    if (!parsed.success) return [];

    const match = catalogue.get(parsed.data.token);

    return [
      {
        token: parsed.data.token,
        access: parsed.data.access,
        operator: parsed.data.operator ?? match?.operator ?? "",
        userInitiated: parsed.data.userInitiated ?? match?.userInitiated ?? false,
      },
    ];
  });

  if (recordBody.crawlers.length > 0 && crawlers.length === 0) return null;

  return {
    robots: robotsState(recordBody.robots),
    directives: directives(recordBody.page),
    crawlers,
    summary: summaryText(recordBody.summary),
    domain: domainOf(recordBody.freeGrade),
  };
}

function itemValue(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (Array.isArray(value)) return value.filter((item) => typeof item === "string" && item.trim()).join(", ");

  return "";
}

/** The listing check. An item without a known state is left out. */
export function readProfileResult(body: unknown): ProfileResult | null {
  const recordBody = record(body);

  if (!recordBody || !Array.isArray(recordBody.items)) return null;

  const items = recordBody.items.flatMap((item) => {
    const parsed = profileItemSchema.safeParse(item);

    if (!parsed.success) return [];

    return [{ id: parsed.data.id, state: parsed.data.state, value: itemValue(parsed.data.value) }];
  });

  if (recordBody.items.length > 0 && items.length === 0) return null;

  const completeness = record(recordBody.completeness);
  const present = completeness?.present;
  const checked = completeness?.checked;
  const freeGrade = record(recordBody.freeGrade);
  const placeId = freeGrade?.placeId;
  const selection = freeGrade?.selection;

  return {
    items,
    present: typeof present === "number" && Number.isFinite(present) ? present : null,
    checked: typeof checked === "number" && Number.isFinite(checked) ? checked : null,
    placeId: typeof placeId === "string" && placeId.trim() ? placeId.trim() : null,
    selection: typeof selection === "string" && selection.trim() ? selection.trim() : null,
  };
}

export function itemLabel(id: string, items: Record<string, string>): string {
  return items[id] ?? id;
}

/** `[present] of [checked] items present` */
export function completenessLine(template: string, present: number, checked: number): string {
  return template.replaceAll("[present]", String(present)).replaceAll("[checked]", String(checked));
}

export function gradeHref(input: {
  domain?: string | null;
  placeId?: string | null;
  selection?: string | null;
  name?: string;
  website?: string;
  address?: string;
}): string | null {
  if (input.placeId && input.selection) {
    const params = new URLSearchParams({ place: input.placeId, selection: input.selection });

    if (input.name) params.set("name", input.name);
    if (input.website) params.set("website", input.website);
    if (input.address) params.set("address", input.address);

    return `/scan?${params.toString()}`;
  }

  if (input.domain) {
    return `/scan?${new URLSearchParams({ website: input.domain }).toString()}`;
  }

  return null;
}
