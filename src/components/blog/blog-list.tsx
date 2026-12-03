import { articleList, articleQuery, type ArticleQuery } from "@/lib/api/articles";
import { wordingSentence } from "@/lib/api/wording";
import { BlogIndex } from "./blog-index";
import { ARTICLE_LOAD_FAILED } from "./format";
import { blogNotice, buildBlogCards, buildBlogChips, newestHref, olderHref } from "./index-model";

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * The list. A failed read stays in this section: the hero and the closing scan are already on the page.
 * Timeout, a non-OK response, and a body we cannot read are the same expected failure.
 */
export async function BlogList({ searchParams }: { searchParams: PageProps<"/articles">["searchParams"] }) {
  const params = await searchParams;
  const query: ArticleQuery = articleQuery({
    cursor: one(params.cursor),
    category: one(params.category),
    tag: one(params.tag),
  });
  const result = await articleList(query);

  if (result.status === "unavailable") {
    return (
      <BlogIndex
        chips={[]}
        cards={[]}
        notice={{
          title: "The writing didn’t load.",
          text: await wordingSentence("errors.global_error.something_went_wrong_on_our_side", ARTICLE_LOAD_FAILED),
        }}
        olderHref={null}
        newestHref={null}
      />
    );
  }

  const list = result.list;

  return (
    <BlogIndex
      chips={buildBlogChips(list, query)}
      cards={buildBlogCards(list, query)}
      notice={blogNotice(list, query)}
      olderHref={olderHref(list, query)}
      newestHref={newestHref(list, query)}
    />
  );
}
