import Link from "next/link";
import { FREE_SCAN } from "@/config/navigation";
import { PRIMARY_BUTTON } from "@/components/ui/button-styles";

export function ExpiredLinkView({ message, label }: { message: string; label: string }) {
  return (
    <section className="bg-bg px-5 pt-32 pb-20 lg:px-30 lg:pt-40 lg:pb-35">
      <div className="mx-auto flex w-full max-w-200 flex-col items-start gap-6">
        <p className="text-body-l text-fg">{message}</p>
        <Link href={FREE_SCAN.href} className={`${PRIMARY_BUTTON} h-12 px-6`}>
          {label}
        </Link>
      </div>
    </section>
  );
}
