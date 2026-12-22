/**
 * Where three player reviews will stand.
 *
 * NEVER ON THE LIVE SITE, AND NOT DEPENDENT ON ANYONE REMEMBERING: a review in
 * an invented player's name is a false statement to a customer, so what a
 * preview shows here is visibly empty, and production renders nothing until a
 * real quote, with that player's permission, replaces this file.
 */
export function ReviewPlaceholders({ title }: { title: string }) {
  if (process.env.VERCEL_ENV === "production") return null;
  return (
    <section data-testid="review-placeholders" className="py-16 md:py-24">
      <div className="mx-auto w-full max-w-[1240px] px-gutter">
        <h2 className="m-0 font-display text-[clamp(44px,6vw,84px)] leading-[0.92]">{title}</h2>
        <ul className="m-0 mt-10 grid list-none gap-4 p-0 md:grid-cols-3">
          {[1, 2, 3].map((slot) => (
            <li key={slot} className="rounded-card border border-dashed border-stone p-6">
              <span className="rounded-pill bg-oat px-3 py-1 text-small font-extrabold text-cocoa">Sample {slot}</span>
              <p className="mb-0 mt-5 text-body-lg text-sand">A real player&apos;s review goes here: two or three lines.</p>
              <p className="mb-0 mt-5 text-small text-stone">Player name · City · link to the review</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
