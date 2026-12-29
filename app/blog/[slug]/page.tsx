import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { postMeta, TopicPill } from "@/components/playllu/BlogCard";
import { ReadyToPlay } from "@/components/playllu/ReadyToPlay";
import { findPost, readNext, type BlogBlock, type BlogPost } from "@/lib/blog/posts";
import { isPlayllu, SITE_NAME } from "@/lib/brand";
import { getLocale } from "@/lib/i18n/server";
import { getPlaylluWords } from "@/lib/playllu/server";
import { playlluListing } from "@/lib/seo/site";
import { siteUrl } from "@/lib/site";

interface Props {
  params: Promise<{ slug: string }>;
}

async function postFrom(params: Props["params"]): Promise<BlogPost> {
  const post = isPlayllu() ? findPost((await params).slug) : null;
  if (!post) notFound();
  return post;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await postFrom(params);
  const picture = { title: post.title, description: post.excerpt, images: [`${await siteUrl()}${post.image}`] };
  return {
    title: post.title,
    description: post.excerpt,
    ...playlluListing(`/blog/${post.slug}`),
    openGraph: { ...picture, type: "article", publishedTime: post.date },
    twitter: { ...picture, card: "summary_large_image" },
  };
}

export default async function ArticlePage({ params }: Props) {
  const post = await postFrom(params);
  const [words, locale, site] = await Promise.all([getPlaylluWords(), getLocale(), siteUrl()]);
  const { blog } = words;
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    image: `${site}${post.image}`,
    inLanguage: "en",
    author: { "@type": "Organization", name: SITE_NAME, url: site },
  };

  return (
    <main data-full-bleed className="relative z-10 mx-auto w-full max-w-[820px] px-gutter pb-16 pt-24 md:pt-28">
      <script
        type="application/ld+json"
        // Our own text, and `<` is escaped so nothing in it can close the tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
      <Link
        href="/blog"
        data-testid="all-articles"
        className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-bark px-4 text-body font-bold text-oat no-underline hover:border-terracotta"
      >
        ← {blog.allArticles}
      </Link>

      <article>
        <p className="m-0 mt-6 flex flex-wrap items-center gap-2.5">
          <TopicPill>{blog.topics[post.topic]}</TopicPill>
          <span className="text-[14px] text-sand">{postMeta(post, words, locale)}</span>
        </p>
        <div lang="en">
          <h1 className="m-0 mt-5 font-display text-[clamp(38px,6vw,68px)] leading-[0.95] text-oat">{post.title}</h1>
          <p className="mb-0 mt-5 text-[19px] leading-relaxed text-sand">{post.excerpt}</p>
          <div className="relative mt-6 h-[230px] overflow-hidden rounded-[22px] md:h-[420px]">
            <Image
              src={post.image}
              alt=""
              fill
              priority
              sizes="(min-width: 820px) 776px, 100vw"
              className="object-cover"
              style={{ objectPosition: post.imagePosition }}
            />
          </div>
          {post.body.map((block, index) => (
            <Block key={index} block={block} />
          ))}
        </div>
      </article>

      <nav aria-label={blog.more} className="mt-12 border-t border-bark pt-6">
        <p className="m-0 text-small font-extrabold uppercase tracking-[0.14em] text-sand">{blog.more}</p>
        <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
          {readNext(post).map((next) => (
            <li key={next.slug}>
              <Link
                href={`/blog/${next.slug}`}
                className="flex items-center gap-3.5 rounded-card border border-bark bg-surface p-2.5 text-oat no-underline hover:border-terracotta"
              >
                <Image
                  src={next.image}
                  alt=""
                  width={168}
                  height={128}
                  className="h-16 w-[84px] shrink-0 rounded-[12px] object-cover"
                  style={{ objectPosition: next.imagePosition }}
                />
                <span className="min-w-0">
                  <span className="block text-[12px] font-extrabold uppercase tracking-[0.08em] text-terracotta-light">
                    {blog.topics[next.topic]}
                  </span>
                  <span lang="en" className="mt-1 block text-[17px] font-extrabold leading-tight">
                    {next.title}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <ReadyToPlay words={words} />
    </main>
  );
}

function Block({ block }: { block: BlogBlock }) {
  if (block.kind === "heading") {
    return <h2 className="mb-0 mt-9 text-[25px] font-extrabold leading-tight text-oat">{block.text}</h2>;
  }
  if (block.kind === "list") {
    return (
      <ol className="mb-0 mt-5 flex flex-col gap-2 pl-6 text-[18px] leading-relaxed text-oat marker:font-extrabold marker:text-terracotta-light">
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
    );
  }
  return <p className="mb-0 mt-5 text-[18px] leading-[1.65] text-oat">{block.text}</p>;
}
