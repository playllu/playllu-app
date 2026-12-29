/**
 * Where three player reviews will stand, beside the crew's photograph.
 *
 * NEVER ON THE LIVE SITE, AND NOT DEPENDENT ON ANYONE REMEMBERING: a review in
 * an invented player's name is a false statement to a customer, so what a
 * preview shows here is visibly empty. The landing page leaves this out in
 * production until a real quote, with that player's permission, replaces it.
 */
export function ReviewPlaceholders() {
  return (
    <ul data-testid="review-placeholders" className="m-0 flex list-none flex-col gap-4 p-0">
      {[1, 2, 3].map((slot) => (
        <li key={slot} className="flex flex-1 flex-col justify-center rounded-[22px] border border-dashed border-stone bg-surface px-6 py-5">
          <span className="self-start rounded-pill bg-oat px-3 py-1 text-small font-extrabold text-cocoa">Sample {slot}</span>
          <p className="mb-0 mt-4 text-body-lg text-sand">A real player&apos;s review goes here: two or three lines.</p>
          <p className="mb-0 mt-3 text-small text-stone">Player name · City · link to the review</p>
        </li>
      ))}
    </ul>
  );
}
