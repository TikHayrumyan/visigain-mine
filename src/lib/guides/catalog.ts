import "server-only";

import { GUIDE_PAGES } from "@/content/guides";
import type { GuidePage } from "./parse";

export type GuideLink = { label: string; href: string };
export type GuideGroup = { title: string; links: GuideLink[] };

export function guideSlugs(section: GuidePage["section"]): string[] {
  return GUIDE_PAGES.filter((page) => page.section === section).map((page) => page.slug);
}

export function guideBy(section: GuidePage["section"], slug: string): GuidePage | null {
  return GUIDE_PAGES.find((page) => page.section === section && page.slug === slug) ?? null;
}

export function guideMenus(): { solutions: GuideLink[]; features: GuideGroup[] } {
  const solutions: GuideLink[] = [];
  const features: GuideGroup[] = [];

  for (const page of GUIDE_PAGES) {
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
