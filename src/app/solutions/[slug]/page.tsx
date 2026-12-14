import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuidePageView } from "@/components/marketing/guide-page";
import { articleShareImage } from "@/lib/article-seo";
import { guideBy, guideSlugs } from "@/lib/guides/catalog";

/** Unknown addresses 404. The known slugs are generated below. */
export const dynamicParams = false;

export async function generateStaticParams() {
  return guideSlugs("solutions").map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/solutions/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = guideBy("solutions", slug);
  if (!page) return { title: "Visigain" };

  return {
    title: page.seoTitle,
    description: page.description,
    alternates: { canonical: page.path },
    openGraph: {
      title: page.seoTitle,
      description: page.description,
      url: page.path,
      images: [articleShareImage],
    },
  };
}

export default async function SolutionPage({ params }: PageProps<"/solutions/[slug]">) {
  const { slug } = await params;
  const page = guideBy("solutions", slug);
  if (!page) notFound();

  return <GuidePageView page={page} />;
}
