import Link from "next/link";
import { FreeScanLink } from "@/components/ui/free-scan-link";
import { PRIMARY_NAV } from "@/config/navigation";
import type { GuideGroup, GuideLink } from "@/lib/guides/catalog";
import { trackProps, type TrackClick } from "@/lib/track";
import { MenuLink, NavMenu } from "./nav-menu";

const NAV_TRACK: Record<string, TrackClick> = {
  "/#how-it-works": { id: "nav_how_it_works", location: "nav" },
  "/pricing": { id: "nav_pricing", location: "nav" },
};

/** The wide screen's main links and the free scan button, in the header and in the compact header. */
export function MainNav({ menus }: { menus: { solutions: GuideLink[]; features: GuideGroup[] } }) {
  return (
    <nav aria-label="Main" className="hidden items-center gap-6 self-stretch lg:flex">
      <NavMenu label="Solutions">
        <ul className="min-w-52">
          {menus.solutions.map((link) => (
            <li key={link.href}>
              <MenuLink href={link.href} label={link.label} />
            </li>
          ))}
        </ul>
      </NavMenu>
      <NavMenu label="Features" align="end">
        <div className="grid w-180 grid-cols-3 gap-2 p-2">
          {menus.features.map((group) => (
            <div key={group.title} className="min-w-0">
              <p className="px-3 pt-1 pb-1 text-label-s text-muted">{group.title}</p>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <MenuLink href={link.href} label={link.label} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </NavMenu>
      {PRIMARY_NAV.map((link) => {
        const track = NAV_TRACK[link.href];

        return (
          <Link
            key={link.href}
            href={link.href}
            className="text-label-m text-fg no-underline hover:underline"
            {...(track ? trackProps(track) : {})}
          >
            {link.label}
          </Link>
        );
      })}
      <FreeScanLink className="h-11" track={{ id: "nav_get_grade", location: "nav" }} />
    </nav>
  );
}
