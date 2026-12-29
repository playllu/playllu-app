import Link from "next/link";
import { Arrow } from "@/components/playllu/Arrow";
import type { PlaylluWords } from "@/lib/playllu/words";

/** The band under the blog that leads back to the games. */
export function ReadyToPlay({ words }: { words: PlaylluWords }) {
  const { blog } = words;
  return (
    <section className="mt-14 flex flex-wrap items-center justify-between gap-5 rounded-[24px] bg-terracotta px-6 py-7 text-oat md:px-11 md:py-10">
      <div>
        <p className="m-0 font-display text-[clamp(34px,5vw,48px)] leading-[0.95]">{blog.readyTitle}</p>
        <p className="mb-0 mt-2 text-body-lg">{blog.readyBody}</p>
      </div>
      <Link
        href="/games"
        data-testid="blog-find-game"
        className="inline-flex min-h-[54px] items-center gap-2.5 rounded-pill bg-cocoa px-7 text-body-lg font-extrabold text-oat no-underline hover:bg-ground"
      >
        {blog.findGame}
        <Arrow />
      </Link>
    </section>
  );
}
