"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { closeReviewAction, rateGameAction } from "@/app/reviews/actions";
import { useLocale, useStrings } from "@/components/LocaleProvider";
import { isPlayllu } from "@/lib/brand";
import { fillTemplate } from "@/lib/i18n/template";
import { playlluWords } from "@/lib/playllu/words";
import { policy } from "@/lib/policy";
import { progressWords } from "@/lib/progress/words";

export interface ReviewPromptGame {
  gameId: string;
  venue: string;
  /** The kick-off, already formatted in the reader's language by the layout. */
  when: string;
  /** The venue's picture, on Playllu's card. */
  photo?: string | null;
}

const STARS = Array.from({ length: policy.reviews.scale }, (_, index) => index + 1);
const SCALE = String(policy.reviews.scale);
/** How far down the sheet must be pulled before letting go closes it. */
const SWIPE_CLOSE_PX = 80;
/** Movement under this is a tap on a star, not the start of a swipe. */
const SWIPE_START_PX = 8;
/** How long the sheet takes to slide off once let go past the threshold. */
const SLIDE_OUT_MS = 180;
const THANKS_MS = 1600;

/** Routes where a sheet over the page would interrupt something mid-flow. */
const QUIET_PATHS = [/^\/admin/, /^\/payment/, /^\/login/, /^\/signup/, /^\/auth/, /\/book(\/|$)/];

const subscribeNothing = () => () => {};

/**
 * "HOW WAS THE GAME?" (2026-12-01, the owner: "a popup thing on top of the
 * site that they can easily select stars (1-10) and after they select the
 * stars they optionally can write feedback ... simple for the user to swipe
 * this popup away or click x to close it"; then, the same day: "change the
 * stars from 1-10 to 1-5", and — after trying it sideways — "let's actually
 * keep the swipe down instead of swipe left").
 *
 * The layout passes the game to ask about — the player's latest finished one,
 * unanswered — and this sheet owns everything after that in its own state, so
 * a re-render of the layout that no longer has a game to pass cannot pull the
 * sheet out from under someone typing.
 *
 * CLOSING IS AN ANSWER. Before a star: "not asked again" (`dismiss_game_review`).
 * After a star: the rating is kept without a comment — the tap was the answer
 * and the box under it is optional. Both are sent without waiting, because the
 * reader has already decided to leave.
 *
 * PORTALLED into the body, per CLAUDE.md: inside a page's `relative z-10` the
 * nav pill would sit on top of it.
 */
export function ReviewPrompt({ game }: { game: ReviewPromptGame | null }) {
  const t = useStrings();
  const locale = useLocale();
  const pathname = usePathname();
  const inBrowser = useSyncExternalStore(subscribeNothing, () => true, () => false);

  const [asked] = useState(game);
  const [open, setOpen] = useState(game !== null);
  const [rating, setRating] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [phase, setPhase] = useState<"asking" | "sending" | "thanks">("asking");
  const [failed, setFailed] = useState(false);
  const [drag, setDrag] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const dragStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    // Playllu's thanks leads on to the compliments, so it waits for an answer.
    if (phase !== "thanks" || isPlayllu()) return;
    const timer = setTimeout(() => setOpen(false), THANKS_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  if (!asked || !open || !inBrowser) return null;
  if (QUIET_PATHS.some((path) => path.test(pathname ?? ""))) return null;
  // Playllu's card would lie over the button that books the game.
  if (isPlayllu() && pathname?.startsWith("/game/")) return null;

  function close() {
    setOpen(false);
    if (phase === "thanks" || !asked) return;
    if (rating !== null) void rateGameAction(asked.gameId, rating, null);
    else void closeReviewAction(asked.gameId);
  }

  async function send() {
    if (!asked || rating === null) return;
    setPhase("sending");
    setFailed(false);
    const outcome = await rateGameAction(asked.gameId, rating, comment);
    if (outcome === "saved") return setPhase("thanks");
    if (outcome === "gone") return setOpen(false);
    setPhase("asking");
    setFailed(true);
  }

  /*
   * SWIPE DOWN TO CLOSE (the owner tried it sideways and kept it down). The
   * sheet follows the finger downward only; past `SWIPE_CLOSE_PX` letting go
   * slides it off and closes it, short of that it springs back. A movement
   * under `SWIPE_START_PX`, or one more sideways than downward, is left alone
   * — so a tap still lands on its star — and the comment box keeps its own
   * touches for typing and scrolling.
   */
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (leaving || (event.target as HTMLElement).closest("textarea")) return;
    dragStart.current = { x: event.clientX, y: event.clientY };
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragStart.current) return;
    const down = event.clientY - dragStart.current.y;
    const sideways = Math.abs(event.clientX - dragStart.current.x);
    if (drag === 0 && (down < SWIPE_START_PX || sideways > down)) return;
    if (drag === 0) event.currentTarget.setPointerCapture(event.pointerId);
    setDrag(Math.max(0, down));
  }
  function onPointerUp() {
    if (!dragStart.current) return;
    dragStart.current = null;
    if (drag <= SWIPE_CLOSE_PX) return setDrag(0);
    setLeaving(true);
    setTimeout(close, SLIDE_OUT_MS);
  }

  const lit = hover ?? rating ?? 0;
  // Playllu asks from a card in the corner, so the page behind it stays usable.
  const words = isPlayllu() ? playlluWords(locale) : null;

  return createPortal(
    <div
      role="dialog"
      aria-modal={words ? undefined : true}
      aria-labelledby="review-title"
      data-testid="review-prompt"
      className={
        words
          ? "fixed inset-x-3 bottom-[calc(var(--tabbar-h)+12px)] z-50 md:inset-x-auto md:bottom-6 md:right-6 md:w-[418px]"
          : "fixed inset-0 z-50 flex items-end justify-center bg-ink/80 md:items-center md:p-4"
      }
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
    >
      {!words && (
        <button
          type="button"
          aria-label={t.reviews.close}
          tabIndex={-1}
          onClick={close}
          className="absolute inset-0 cursor-default"
        />
      )}

      <div
        data-testid="review-sheet"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={`relative w-full touch-none bg-surface ${
          words
            ? "rounded-[22px] border border-volt p-[18px] shadow-lift"
            : "max-w-[480px] rounded-t-card px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-3 md:rounded-card md:pb-5"
        } ${
          drag === 0 || leaving ? "transition-[transform,opacity] duration-200" : ""
        }`}
        // The finger's distance, frame by frame — a transient value, not a style.
        // Solid while it follows the finger: a see-through sheet over the cards
        // behind it reads as a glitch. It fades only as it slides away.
        style={{
          transform: leaving ? "translateY(110%)" : `translateY(${drag}px)`,
          opacity: leaving ? 0 : 1,
        }}
      >
        {/* The grab handle: says "pull me down" on a phone, where the swipe is. */}
        {!words && <div aria-hidden className="mx-auto mb-3 h-1 w-10 rounded-pill bg-hairline-strong md:hidden" />}

        <button
          type="button"
          aria-label={t.reviews.close}
          data-testid="review-close"
          onClick={close}
          className="pressable absolute right-1 top-1 flex h-11 w-11 items-center justify-center text-muted hover:text-bone active:text-bone"
        >
          <CloseGlyph />
        </button>

        {phase === "thanks" && words ? (
          <AfterRating gameId={asked.gameId} onClose={close} />
        ) : phase === "thanks" ? (
          <p data-testid="review-thanks" role="status" className="m-0 py-6 pr-10 text-body-lg font-semibold text-bone">
            {t.reviews.thanks}
          </p>
        ) : (
          <>
            {words ? (
              <div className="flex items-center gap-3 pr-10">
                {asked.photo && (
                  <Image src={asked.photo} alt="" width={104} height={104} className="h-[52px] w-[52px] shrink-0 rounded-[12px] object-cover" />
                )}
                <div className="min-w-0">
                  <p className="m-0 text-[11px] font-extrabold uppercase tracking-[0.14em] text-volt">{words.gameFinished}</p>
                  <h2 id="review-title" className="m-0 mt-0.5 text-body-lg font-extrabold leading-tight text-bone">
                    {words.howWasGame}
                  </h2>
                  <p className="m-0 truncate text-small text-muted">
                    {asked.venue} · {asked.when}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <p className="m-0 pr-10 text-eyebrow font-semibold uppercase tracking-eyebrow text-volt">
                  {t.reviews.eyebrow}
                </p>
                <h2 id="review-title" className="m-0 mt-2 pr-10 text-body-lg font-semibold text-bone">
                  {asked.venue}
                </h2>
                <p className="m-0 mt-1 text-small text-muted">{asked.when}</p>
              </>
            )}

            <div className={words ? "mt-3 flex items-center justify-between gap-2" : undefined}>
            <fieldset className={`m-0 border-0 p-0 ${words ? "" : "mt-4"}`}>
              <legend className="sr-only">{fillTemplate(t.reviews.ratingLegend, { max: SCALE })}</legend>
              <div className={words ? "-ml-1.5 flex" : "flex justify-center gap-1"} onPointerLeave={() => setHover(null)}>
                {STARS.map((n) => (
                  <label
                    key={n}
                    data-testid={`review-star-${n}`}
                    onPointerEnter={(event) => event.pointerType === "mouse" && setHover(n)}
                    className={`flex cursor-pointer items-center justify-center ${words ? "h-12 w-11" : "h-14 w-14"}`}
                  >
                    <input
                      type="radio"
                      name="review-rating"
                      value={n}
                      checked={rating === n}
                      onChange={() => setRating(n)}
                      className="peer sr-only"
                    />
                    <StarGlyph lit={n <= lit} gold={words !== null} />
                    <span className="sr-only">{fillTemplate(t.reviews.star, { n: String(n), max: SCALE })}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <p
              aria-live="polite"
              data-testid="review-score"
              className={words ? "m-0 text-body font-extrabold text-muted" : "m-0 mt-1 text-center text-small text-muted"}
            >
              {words
                ? words.ratingWords[rating ?? 0]
                : rating === null
                  ? t.reviews.tapToRate
                  : fillTemplate(t.reviews.outOf, { rating: String(rating), max: SCALE })}
            </p>
            </div>

            {(words || rating !== null) && (
              <div className="mt-4 flex flex-col gap-3">
                <label htmlFor="review-comment" className={words ? "sr-only" : "text-small text-muted"}>
                  {t.reviews.commentLabel}
                </label>
                <textarea
                  id="review-comment"
                  data-testid="review-comment"
                  value={comment}
                  maxLength={policy.reviews.commentMaxLength}
                  rows={3}
                  placeholder={words ? words.ratingComment : t.reviews.commentPlaceholder}
                  onChange={(event) => setComment(event.target.value)}
                  className="w-full touch-auto resize-none rounded-control border border-hairline-strong bg-ink p-3 text-body text-bone placeholder:text-faint focus:border-hairline-volt focus:outline-none"
                />
                {failed && (
                  <p role="alert" className="m-0 text-small text-warn">
                    {t.reviews.sendFailed}
                  </p>
                )}
                <button
                  type="button"
                  data-testid="review-send"
                  onClick={send}
                  disabled={phase === "sending" || rating === null}
                  aria-busy={phase === "sending" || undefined}
                  className={`pressable inline-flex min-h-[52px] w-full items-center justify-center bg-volt px-6 text-body-lg font-bold text-ink ${
                    words
                      ? "rounded-pill disabled:bg-bark"
                      : "rounded-control hover:bg-volt-dim active:bg-volt-dim disabled:opacity-60"
                  }`}
                >
                  {words ? words.sendRating : t.reviews.send}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** The game is rated; the people in it are next. */
function AfterRating({ gameId, onClose }: { gameId: string; onClose: () => void }) {
  const words = progressWords(useLocale()).give;
  return (
    <div data-testid="review-thanks" role="status">
      <p className="m-0 pr-10 text-body-lg font-extrabold leading-snug text-bone">{words.after}</p>
      <div className="mt-4 flex gap-2.5">
        <Link
          href={`/game/${gameId}#kudos`}
          onClick={onClose}
          data-testid="give-kudos"
          className="flex min-h-12 flex-1 items-center justify-center rounded-pill bg-terracotta px-5 text-body font-extrabold text-oat no-underline"
        >
          {words.button}
        </Link>
        <button type="button" onClick={onClose} className="min-h-12 cursor-pointer rounded-pill border border-hairline-strong bg-transparent px-5 text-body font-bold text-bone">
          {words.notNow}
        </button>
      </div>
    </div>
  );
}

/**
 * Drawn, not typed: a star is the message, and CLAUDE.md's dropdown-cue lesson
 * is that a glyph left to font fallback can render as a blob.
 */
function StarGlyph({ lit, gold = false }: { lit: boolean; gold?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={`rounded peer-focus-visible:ring-2 peer-focus-visible:ring-volt ${gold ? "h-9 w-9" : "h-10 w-10"} ${
        lit ? (gold ? "text-warn" : "text-volt") : "text-faint"
      }`}
    >
      <path
        d="M12 2.6l2.85 5.9 6.45.85-4.72 4.48 1.2 6.42L12 17.17l-5.78 3.08 1.2-6.42L2.7 9.35l6.45-.85z"
        fill={lit ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseGlyph() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}
