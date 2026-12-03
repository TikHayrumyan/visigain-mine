import { BlogHero } from "@/components/blog/blog-hero";
import { BlogNoticeBlock } from "@/components/blog/blog-notice";
import { Cta } from "@/components/home/cta/cta";

/** A missing piece stays inside the blog, with the same hero and closing scan as the list. */
export default function BlogNotFound() {
  return (
    <>
      <BlogHero />
      <BlogNoticeBlock
        title="We can’t find that piece."
        text="It may have moved, or it was never published."
        action={{ href: "/articles", label: "Back to the blog" }}
      />
      <Cta />
    </>
  );
}
