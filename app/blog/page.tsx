import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Arrow } from "@/components/playllu/Arrow";
import { BlogCard, postMeta, TopicPill } from "@/components/playllu/BlogCard";
import { ReadyToPlay } from "@/components/playllu/ReadyToPlay";
import { BLOG_TOPICS, isBlogTopic, postsAbout } from "@/lib/blog/posts";
import { isPlayllu } from "@/lib/brand";
import { getLocale } from "@/lib/i18n/server";
import { getPlaylluWords } from "@/lib/playllu/server";
import { playlluListing } from "@/lib/seo/site";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata(): Promise<Metadata> {
  if (!isPlayllu()) notFound();
  const { blog } = await getPlaylluWords();
  return {
    title: blog.eyebrow,
    description: blog.intro,
    ...playlluListing("/blog"),
  };
}

/** Every article, newest first, with a filter by topic that lives in the address. */
export default async function BlogPage({ searchParams }: Props) {
  if (!isPlayllu()) notFound();
  const [query, words, locale] = await Promise.all([searchParams, getPlaylluWords(), getLocale()]);
  const topic = isBlogTopic(query.topic) ? query.topic : null;
  const [lead, ...rest] = postsAbout(topic);
  const { blog } = words;
  const chips = [
    { key: null, label: blog.all, href: "/blog" },
    ...BLOG_TOPICS.map((key) => ({ key, label: blog.topics[key], href: `/blog?topic=${key}` })),
  ];

  return (
    <main data-full-bleed className="relative z-10 mx-auto w-full max-w-shell px-gutter pb-16 pt-24 md:pt-32">
      <p className="m-0 text-small font-extrabold uppercase tracking-[0.16em] text-terracotta-light">{blog.eyebrow}</p>
      <h1 className="m-0 mt-4 font-display text-[clamp(50px,9vw,104px)] leading-[0.9] text-oat">
        {blog.title1}
        <br />
        {blog.title2}
      </h1>
      <p className="mb-0 mt-5 max-w-[620px] text-body-lg text-sand">
        {blog.intro} {blog.language}
      </p>

      <nav
        aria-label={blog.eyebrow}
        className="-mx-gutter mt-8 flex gap-2 overflow-x-auto px-gutter pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {chips.map((chip) => (
          <Link
            key={chip.href}
            href={chip.href}
            scroll={false}
            data-testid={`topic-${chip.key ?? "all"}`}
            aria-current={chip.key === topic ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center rounded-pill border px-[18px] text-body font-bold text-oat no-underline ${
              chip.key === topic ? "border-terracotta bg-terracotta" : "border-bark hover:border-terracotta"
            }`}
          >
            {chip.label}
          </Link>
        ))}
      </nav>

      {lead && (
        <Link
          href={`/blog/${lead.slug}`}
          data-testid="blog-lead"
          className="mt-7 grid overflow-hidden rounded-[24px] border border-bark bg-surface text-oat no-underline transition-colors hover:border-terracotta md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
        >
          <span className="relative block min-h-[210px] md:min-h-[360px]">
            <Image
              src={lead.image}
              alt=""
              fill
              priority
              sizes="(min-width: 768px) 55vw, 100vw"
              className="object-cover"
              style={{ objectPosition: lead.imagePosition }}
            />
          </span>
          <span className="flex flex-col justify-center gap-4 p-5 md:p-9">
            <span className="flex flex-wrap items-center gap-2.5">
              <TopicPill>{blog.topics[lead.topic]}</TopicPill>
              <span className="text-[14px] text-sand">{postMeta(lead, words, locale)}</span>
            </span>
            <span lang="en" role="heading" aria-level={2} className="font-display text-[clamp(28px,3.4vw,40px)] leading-[0.98]">
              {lead.title}
            </span>
            <span lang="en" className="text-[16px] leading-relaxed text-sand">
              {lead.excerpt}
            </span>
            <span className="inline-flex items-center gap-2 text-[16px] font-extrabold text-terracotta-light">
              {blog.readArticle}
              <Arrow className="h-4 w-4" />
            </span>
          </span>
        </Link>
      )}

      <ul className="m-0 mt-5 grid list-none gap-4 p-0 md:grid-cols-3 md:gap-5">
        {rest.map((post) => (
          <li key={post.slug}>
            <BlogCard post={post} words={words} locale={locale} excerpt />
          </li>
        ))}
      </ul>

      <ReadyToPlay words={words} />
    </main>
  );
}
