import Link from "next/link";
import { FREE_SCAN } from "@/config/navigation";
import { trackProps, type TrackClick } from "@/lib/track";
import { PRIMARY_BUTTON } from "./button-styles";

/** The green "Get Your Free Scan" button. `className` sets its size. */
export function FreeScanLink({ className = "", track }: { className?: string; track?: TrackClick }) {
  return (
    <Link href={FREE_SCAN.href} className={`${PRIMARY_BUTTON} px-5 ${className}`} {...(track ? trackProps(track) : {})}>
      {FREE_SCAN.label}
    </Link>
  );
}
