import "server-only";

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseGuides, type GuidePage } from "./parse";

export type GuideLink = { label: string; href: string };
export type GuideGroup = { title: string; links: GuideLink[] };

let cached: readonly GuidePage[] | null = null;

function pages(): readonly GuidePage[] {
  if (cached) return cached;
  const file = join(dirname(fileURLToPath(import.meta.url)), "../../content/guides.md");
  cached = parseGuides(readFileSync(file, "utf8"));
  return cached;
}

export function guideSlugs(section: GuidePage["section"]): string[] {
  return pages()
    .filter((page) => page.section === section)
    .map((page) => page.slug);
}

export function guideBy(section: GuidePage["section"], slug: string): GuidePage | null {
  return pages().find((page) => page.section === section && page.slug === slug) ?? null;
}

export function guideMenus(): { solutions: GuideLink[]; features: GuideGroup[] } {
  const solutions: GuideLink[] = [];
  const features: GuideGroup[] = [];

  for (const page of pages()) {
    const link = { label: page.menu, href: page.path };
    if (page.section === "solutions") {
      solutions.push(link);
      continue;
    }
    const title = page.group ?? "";
    const group = features.find((item) => item.title === title);
    if (group) group.links.push(link);
    else features.push({ title, links: [link] });
  }

  return { solutions, features };
}
