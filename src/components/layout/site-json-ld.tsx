import { APP_HOST } from "@/config/navigation";
import { siteIdentity } from "@/lib/api/site";

/** Organization and WebSite details. sameAs is whatever GET /site sends, in that order. */
export async function SiteJsonLd() {
  const site = await siteIdentity();
  if (!site) return null;

  const organization: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${APP_HOST}/#organization`,
    name: site.name,
    url: APP_HOST,
  };

  if (site.email) organization.email = site.email;
  if (site.social.length > 0) organization.sameAs = site.social;

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${APP_HOST}/#website`,
    name: site.name,
    url: APP_HOST,
    publisher: { "@id": `${APP_HOST}/#organization` },
  };

  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([organization, website]) }} />
  );
}
