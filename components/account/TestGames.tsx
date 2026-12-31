/** On the founders' preview only: games to rate, compliment and collect XP for, without waiting for one to end. */
export function TestGames() {
  return (
    <form action="/test-account/games" method="post" className="mt-4 rounded-[18px] border border-dashed border-hairline-strong p-4 text-small text-sand">
      <b className="text-bone">Testing the preview?</b> Add 5 finished games to this account, to try ratings, compliments, XP and
      rewards.
      <button type="submit" data-testid="add-test-games" className="mt-3 block min-h-11 cursor-pointer rounded-pill border border-hairline-strong bg-transparent px-5 text-small font-bold text-bone hover:border-volt">
        Add 5 finished games
      </button>
    </form>
  );
}
