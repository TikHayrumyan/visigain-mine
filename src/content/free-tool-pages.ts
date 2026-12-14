import type { GuideQuestion } from "@/lib/guides/parse";

export type FreeToolPage = {
  seoTitle: string;
  description: string;
  body: string;
  questions: readonly GuideQuestion[];
};

/** The explanation under the AI crawler check. The heading, the short line and the form stay as they are. */
export const CRAWLER_PAGE: FreeToolPage = {
  seoTitle: "Free AI Crawler Check: Can ChatGPT Read Your Website? | Visigain",
  description:
    "Check your website's robots.txt for AI crawler restrictions, including crawlers for ChatGPT and Google's AI. Identify what may need to change.",
  body: `AI assistants such as ChatGPT, Claude, Perplexity and Google's AI tools use automated programs known as crawlers to read websites. Your robots.txt file tells these programs which parts of your website they're allowed to access. Our free tool reads this file, shows which AI crawlers are allowed or blocked and identifies what to change if a crawler is blocked unintentionally.

AI crawlers can be blocked by security plugins, website templates or older configuration settings without a business owner realizing it. This may limit the information AI assistants can access from your own website. You can check your settings in seconds.

## How to check if your website blocks AI crawlers

Enter your website address. We'll read your public robots.txt file and check its rules for the main AI crawlers. Results show whether each crawler is allowed or blocked, along with the exact line responsible for any block. We don't make any changes to your website.

## What robots.txt is, in plain words

robots.txt is a text file located at the root of a website, for example yoursite.com/robots.txt. It contains instructions that tell crawlers which parts of your website they may access. Search engines and most AI crawlers follow these instructions. A single rule can allow or block a crawler from accessing the entire site.

## How to fix a blocked AI crawler

If a crawler is unintentionally blocked, your web developer can update the relevant rule in robots.txt. Our tool identifies the exact line to review. If a plugin or website builder controls your settings, the change may be as simple as adjusting an option. Some businesses choose to restrict certain crawlers intentionally. The check helps you understand whether your settings reflect your preferences.

## Allowed isn't the whole story

Allowing AI crawlers to access your website is only one part of improving AI visibility. Clear service pages, easily understood business information and consistent names, addresses and phone numbers across the web also matter. The [Free Scan](/scan) checks your website's essentials, and [Website health](/features/website-health) explains the more detailed assessment.

## An example

An accounting firm in Encino discovers that two AI crawlers are blocked by a rule added by its security plugin. Its web developer disables the rule and runs the check again, confirming that both crawlers are now allowed.`,
  questions: [
    {
      question: "Why does it matter if AI can read my site?",
      answer:
        "When an AI crawler is blocked, the assistant may not be able to use information directly from your website. This can limit the information it has about your business.",
    },
    {
      question: "How do I fix a block?",
      answer:
        "Your web developer can update the relevant rule in robots.txt or adjust the setting in your website plugin. The tool identifies the line responsible for the block.",
    },
    {
      question: "Is this tool free?",
      answer: "Yes. No sign-up is required.",
    },
    {
      question: "Does allowing AI crawlers slow my site down?",
      answer:
        "For a typical local business website, crawler traffic is light. If you're concerned, ask your web developer to monitor hosting activity after adjusting your settings.",
    },
    {
      question: "Will allowing crawlers make AI recommend me?",
      answer:
        "No. Allowing crawlers helps make your website accessible, but recommendations also depend on other information, including your business listing and reviews.",
    },
  ],
};

/** The explanation under the Google listing check. The heading, the short line and the form stay as they are. */
export const PROFILE_PAGE: FreeToolPage = {
  seoTitle: "Free Google Business Profile Checker | Visigain",
  description:
    "Check your Google Business Profile for free. Check your main category, hours, photos, website link, phone number and reviews.",
  body: `Our free Google Business Profile checker evaluates the publicly available information on your Google listing. Select your business to see a checklist of important details, including categories, hours, photos, website, phone number and reviews. Each item is marked as present or missing.

Your Google Business Profile is the listing that appears on Google Maps and may also appear prominently in relevant search results. It's often one of the first places potential customers learn about your business. A complete profile can help improve your visibility for relevant searches and help customers make informed decisions.

## How to check your Google Business Profile for free

Enter your business name and city, then select your listing. We'll check your public Google Business Profile and display your results on the page. No login is required, and we won't change anything on Google.

## What the checklist covers

We check whether your profile has a main category, regular opening hours, a website link, photos, a phone number and reviews.

## What to do with the result

Most missing details can be added directly to your Google Business Profile in a few minutes, without a web developer. Start with your opening hours and website link. For a more detailed assessment, including possible duplicate listings, your Google Maps visibility and AI mentions, see the [Free Scan](/scan) and the [Full Report](/solutions/full-report). Learn more about our checks on the [Google listing](/features/google-listing) page.

## An example

A nail salon in Alhambra has business hours, photos and 90 reviews, but its profile has no website link and its main category is "Beauty salon". Based on the results, the owner adds her website link and changes her main category to "Nail salon" in about ten minutes.`,
  questions: [
    {
      question: "Do you need my Google login?",
      answer: "No. We check the publicly available information on your Google Business Profile.",
    },
    {
      question: "What's checked?",
      answer:
        "The checker covers essential profile details that customers and Google look for. The Full Report provides a more comprehensive assessment.",
    },
    {
      question: "Is the Google Business Profile checker free?",
      answer: "Yes. No sign-up is required.",
    },
    {
      question: "My business isn't showing up. What should I do?",
      answer:
        "First, confirm that you've entered the correct business name and city. If your business still doesn't appear, you may not have a Google listing, or your profile may be configured as a service-area business. The Free Scan can help in both situations.",
    },
    {
      question: "How often should I check my profile?",
      answer:
        "Check your profile after any changes and every few months, since other users can suggest edits. With [Monitoring](/solutions/monitoring), we check your profile daily for changes, include it in your comprehensive weekly assessment and alert you when it changes.",
    },
  ],
};
