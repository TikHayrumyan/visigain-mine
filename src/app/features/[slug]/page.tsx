import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuidePageView } from "@/components/marketing/guide-page";
import { articleShareImage } from "@/lib/article-seo";
import { guideBy, guideSlugs } from "@/lib/guides/catalog";

export const dynamicParams = false;

export async function generateStaticParams() {
  return guideSlugs("features").map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/features/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = guideBy("features", slug);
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

export default async function FeaturePage({ params }: PageProps<"/features/[slug]">) {
  const { slug } = await params;
  const page = guideBy("features", slug);
  if (!page) notFound();

  return <GuidePageView page={page} />;
}
