import { ArticleBody } from "@/components/blog/article-body";
import { Faq } from "@/components/home/faq/faq";
import { guideFaqLd, type GuideQuestion } from "@/lib/guides/parse";

/** The approved explanation and questions under a free-tool form. */
export function FreeToolStory({ body, questions }: { body: string; questions: readonly GuideQuestion[] }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(guideFaqLd(questions)).replaceAll("<", "\\u003c") }}
      />
      <section className="bg-bg pt-12 lg:pt-16">
        <div className="mx-auto w-full max-w-360 px-5 lg:px-30">
          <ArticleBody markdown={body} variant="page" />
        </div>
      </section>
      <Faq
        heading="Questions owners ask"
        questions={questions.map((item) => ({
          question: item.question,
          answer: (
            <div className="pt-2.5">
              <ArticleBody markdown={item.answer} variant="answer" />
            </div>
          ),
        }))}
      />
    </>
  );
}
