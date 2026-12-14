import { Suspense } from "react";
import type { Metadata } from "next";
import { BlogHero } from "@/components/blog/blog-hero";
import { BlogIndexFallback } from "@/components/blog/blog-index-fallback";
import { BlogList } from "@/components/blog/blog-list";
import { Cta } from "@/components/home/cta/cta";

export const metadata: Metadata = {
  title: "Blog · Visigain",
  alternates: { canonical: "/blog" },
};

/** The hero and the closing scan render first. The list streams in when the articles have been read. */
export default function BlogPage({ searchParams }: PageProps<"/blog">) {
  return (
    <>
      <BlogHero />
      <Suspense fallback={<BlogIndexFallback />}>
        <BlogList searchParams={searchParams} />
      </Suspense>
      <Cta />
    </>
  );
}
