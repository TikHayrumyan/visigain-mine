import Link from "next/link";
import { FreeScanLink } from "@/components/ui/free-scan-link";
import { PRIMARY_NAV } from "@/config/navigation";
import { trackProps, type TrackClick } from "@/lib/track";

const NAV_TRACK: Record<string, TrackClick> = {
  "/#how-it-works": { id: "nav_how_it_works", location: "nav" },
  "/pricing": { id: "nav_pricing", location: "nav" },
};

/** The wide screen's main links and the free scan button, in the header and in the compact header. */
export function MainNav() {
  return (
    <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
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
