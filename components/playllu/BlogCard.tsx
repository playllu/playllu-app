import Image from "next/image";
import Link from "next/link";
import type { BlogPost } from "@/lib/blog/posts";
import { formatDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n/locales";
import { fillTemplate } from "@/lib/i18n/template";
import type { PlaylluWords } from "@/lib/playllu/words";

/** `18 Dec 2026 · 5 min read`. The date is pinned to noon so no time zone moves it. */
export function postMeta(post: BlogPost, words: PlaylluWords, locale: Locale): string {
  return `${formatDate(`${post.date}T12:00:00Z`, locale)} · ${fillTemplate(words.blog.minutes, { n: String(post.minutes) })}`;
}

export function TopicPill({ children, quiet = false }: { children: React.ReactNode; quiet?: boolean }) {
  return (
    <span
      className={`inline-block rounded-pill px-2.5 py-1 text-[12px] font-extrabold uppercase tracking-[0.1em] text-oat ${
        quiet ? "border border-bark bg-ground/80" : "bg-terracotta"
      }`}
    >
      {children}
    </span>
  );
}

/** One article: on the landing page without its excerpt, on the blog with it. */
export function BlogCard({
  post,
  words,
  locale,
  excerpt = false,
}: {
  post: BlogPost;
  words: PlaylluWords;
  locale: Locale;
  excerpt?: boolean;
}) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      data-testid="blog-card"
      className={`group flex h-full flex-col overflow-hidden rounded-[22px] text-oat no-underline transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transform-none ${
        excerpt ? "border border-bark bg-surface hover:border-terracotta" : "bg-cocoa"
      }`}
    >
      <span className="relative block h-[170px] shrink-0 md:h-[205px]">
        <Image
          src={post.image}
          alt=""
          fill
          sizes="(min-width: 768px) 33vw, 80vw"
          className="object-cover"
          style={{ objectPosition: post.imagePosition }}
        />
        <span className="absolute left-3.5 top-3.5">
          <TopicPill quiet={excerpt}>{words.blog.topics[post.topic]}</TopicPill>
        </span>
      </span>
      <span className="flex flex-col gap-2.5 px-5 pb-6 pt-5">
        <span className="text-[14px] text-sand">
          {excerpt ? postMeta(post, words, locale) : fillTemplate(words.blog.minutes, { n: String(post.minutes) })}
        </span>
        <h3 lang="en" className="m-0 text-[20px] font-extrabold leading-tight transition-colors group-hover:text-terracotta-light">
          {post.title}
        </h3>
        {excerpt && (
          <span lang="en" className="text-body text-sand">
            {post.excerpt}
          </span>
        )}
      </span>
    </Link>
  );
}
