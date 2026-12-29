import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BLOG_POSTS, BLOG_TOPICS, featuredPosts, findPost, isBlogTopic, postsAbout, readNext } from "@/lib/blog/posts";

describe("the blog's articles", () => {
  it("each have their own address and a picture that exists", () => {
    // Act
    const slugs = BLOG_POSTS.map((post) => post.slug);
    const missing = BLOG_POSTS.filter((post) => !existsSync(path.join(process.cwd(), "public", post.image)));

    // Assert
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(missing).toEqual([]);
  });

  it("are listed newest first", () => {
    const dates = postsAbout(null).map((post) => post.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("narrow to one topic, and every topic has an article", () => {
    for (const topic of BLOG_TOPICS) {
      const found = postsAbout(topic);
      expect(found.length).toBeGreaterThan(0);
      expect(found.every((post) => post.topic === topic)).toBe(true);
    }
  });

  it("refuses a topic or an address nobody wrote", () => {
    expect(isBlogTopic("nope")).toBe(false);
    expect(isBlogTopic(undefined)).toBe(false);
    expect(findPost("nope")).toBeNull();
  });

  it("offers something else to read, never the article itself", () => {
    for (const post of BLOG_POSTS) {
      const next = readNext(post);
      expect(next.length).toBeGreaterThan(0);
      expect(next).not.toContain(post);
    }
  });

  it("shows three on the landing page", () => {
    expect(featuredPosts()).toHaveLength(3);
  });
});
