import { Headline } from "@/components/playllu/Headline";
import { getPlaylluWords } from "@/lib/playllu/server";

/** Sign-up on Playllu: why on the left, the same working form on the right. */
export async function SignupScreen({ title, lede, form }: { title: string; lede: string; form: React.ReactNode }) {
  const { signupPoints } = await getPlaylluWords();
  return (
    <main
      data-full-bleed
      className="relative z-10 mx-auto grid w-full max-w-shell grid-cols-[minmax(0,1fr)] items-start gap-8 px-gutter pb-16 pt-28 md:grid-cols-[minmax(0,1fr)_minmax(0,520px)] md:gap-16 md:pt-32"
    >
      <div className="md:pt-6">
        <Headline text={title} />
        <p className="mb-0 mt-5 max-w-[440px] text-body-lg leading-relaxed text-oat">{lede}</p>
        <ul className="m-0 mt-5 hidden list-none flex-col gap-3 p-0 text-body-lg font-bold text-oat md:flex">
          {signupPoints.map((point) => (
            <li key={point}>
              <span aria-hidden className="text-terracotta-light">
                ✓
              </span>{" "}
              {point}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-[24px] border border-bark bg-surface px-5 pb-7 pt-1 md:px-7">{form}</div>
    </main>
  );
}
