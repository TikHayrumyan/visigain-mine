import "server-only";

import { backendFetch } from "./backend-fetch";
import {
  categoryCatalogSchema,
  fillTemplate,
  siteStatsSchema,
  wordingEntriesSchema,
  type CategoryCatalog,
  type WhoItsForContent,
} from "./categories";

const TIMEOUT_MS = 2_500;

/** The designed sentences, used when the wording or the count did not load. */
const DESIGN = {
  heading: "Built for 180+ kinds of local businesses",
  sub: "From med spas and law firms to plumbers, cafes and dance studios. We cover 600+ Google business categories, so if you’re on Google Maps, we can grade you.",
  noMatch: "We don’t cover “{query}” yet",
  notify: "Notify me when it’s live",
  notifyDone: "We’ll email {email} when we cover “{query}”.",
  seeAll: "See all 180+ business types",
  supported: "Supported",
} as const;

async function readJson(path: string): Promise<unknown> {
  try {
    const response = await backendFetch(path, { signal: AbortSignal.timeout(TIMEOUT_MS) });

    if (!response.ok) return null;

    return await response.json();
  } catch {
    return null;
  }
}

function entry(entries: Record<string, string> | null, key: string): string | null {
  const value = entries?.[key]?.trim();
  return value ? value : null;
}

const CARD_ART: Record<string, { image: string; width: number; height: number }> = {
  home_services: { image: "/images/who/home-services.webp", width: 896, height: 1200 },
  health_beauty: { image: "/images/who/health-beauty.webp", width: 896, height: 1200 },
  legal_finance: { image: "/images/who/legal-finance.webp", width: 1264, height: 848 },
};

const REMAINING_ART = { image: "/images/who/food-drink.webp", width: 896, height: 1200 };

/** One card per cardId. The number is how many types share that card, never a typed total. */
function audienceCards(catalog: CategoryCatalog): WhoItsForContent["groups"] {
  const buckets = new Map<
    string,
    { name: string; order: number; labels: { label: string; featured: boolean; order: number }[] }
  >();

  for (const type of catalog.types) {
    if (!type.cardId || !type.cardLabel.trim()) continue;

    const row = { label: type.label, featured: type.featured, order: type.order };
    const current = buckets.get(type.cardId);

    if (!current) {
      buckets.set(type.cardId, { name: type.cardLabel, order: type.order, labels: [row] });
      continue;
    }

    current.order = Math.min(current.order, type.order);
    current.labels.push(row);
  }

  if (buckets.size === 0) return null;

  const cardOrder = ["Home services", "Health & beauty", "Legal & finance", "Local shops & services"];

  return [...buckets.entries()]
    .sort((left, right) => {
      const leftAt = cardOrder.indexOf(left[1].name);
      const rightAt = cardOrder.indexOf(right[1].name);
      return (leftAt === -1 ? cardOrder.length : leftAt) - (rightAt === -1 ? cardOrder.length : rightAt);
    })
    .map(([id, card]) => {
      const art = CARD_ART[id] ?? REMAINING_ART;
      const examples = card.labels
        .sort((left, right) => Number(right.featured) - Number(left.featured) || left.order - right.order)
        .slice(0, 3)
        .map((item) => item.label);

      return {
        id,
        name: card.name,
        count: card.labels.length,
        examples: examples.join(" · "),
        image: art.image,
        width: art.width,
        height: art.height,
      };
    });
}

/** Featured names run on the first row, in admin order. The rest fill the other two rows. */
function marqueeRows(catalog: CategoryCatalog): WhoItsForContent["rows"] {
  const featured = catalog.types
    .filter((type) => type.featured)
    .sort((left, right) => left.order - right.order)
    .map((type) => type.label);
  const rest = catalog.types.filter((type) => !type.featured).map((type) => type.label);

  if (featured.length > 0 && rest.length >= 2) {
    const mid = Math.ceil(rest.length / 2);
    return [featured, rest.slice(0, mid), rest.slice(mid)];
  }

  const all = featured.length > 0 ? featured : rest;
  const size = Math.ceil(all.length / 3);
  return [all.slice(0, size), all.slice(size, size * 2), all.slice(size * 2)];
}

/** Heading, search copy and the three chip rows. A missing catalog leaves the rows empty for skeletons. */
export async function whoItsForContent(): Promise<WhoItsForContent> {
  const [siteBody, wordingsBody, catalogBody] = await Promise.all([
    readJson("/api/v1/site"),
    readJson("/api/v1/wordings?locale=en&ns=site"),
    readJson("/api/v1/categories/types?locale=en"),
  ]);

  const stats = siteStatsSchema.safeParse(siteBody).data?.stats ?? null;
  const entries = wordingEntriesSchema.safeParse(wordingsBody).data?.entries ?? null;
  const catalog = categoryCatalogSchema.safeParse(catalogBody).data ?? null;

  const headingTemplate = stats ? entry(entries, "site.web.who.heading") : null;
  const subTemplate = stats ? entry(entries, "site.web.who.sub") : null;
  const seeAllTemplate = stats ? entry(entries, "site.web.who.see_all") : null;

  return {
    groups: catalog ? audienceCards(catalog) : null,
    heading: headingTemplate
      ? fillTemplate(headingTemplate, { types: String(stats?.rounded.businessTypes) })
      : DESIGN.heading,
    sub: subTemplate
      ? fillTemplate(subTemplate, { googleCategories: String(stats?.rounded.googleCategories) })
      : DESIGN.sub,
    noMatch: entry(entries, "site.web.who.no_match") ?? DESIGN.noMatch,
    notify: entry(entries, "site.web.who.notify") ?? DESIGN.notify,
    notifyDone: entry(entries, "site.web.who.notify_done") ?? DESIGN.notifyDone,
    seeAll: seeAllTemplate ? fillTemplate(seeAllTemplate, { types: String(stats?.businessTypes) }) : DESIGN.seeAll,
    supported: entry(entries, "site.web.who.supported") ?? DESIGN.supported,
    idleCount: catalog ? `${catalog.googleCategoryTotal} categories` : null,
    rows: catalog ? marqueeRows(catalog) : null,
    bot: catalog?.bot ?? null,
  };
}
