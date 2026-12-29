"use client";

import { useRef, useState } from "react";
import { Arrow } from "@/components/playllu/Arrow";
import { useLocale } from "@/components/LocaleProvider";
import { playlluWords } from "@/lib/playllu/words";

const SWIPE_PX = 40;

/**
 * What a match report will look like, under the words "Coming soon".
 *
 * DRAWINGS, NOT SCREENSHOTS, AND NO NUMBERS IN THEM. The design's five app
 * pictures did not come with its file; these three stand in and show the idea
 * without claiming anybody's figures.
 */
export function StatsPreview() {
  const words = playlluWords(useLocale());
  const [slide, setSlide] = useState(0);
  const start = useRef<number | null>(null);
  const slides = [<Heatmap key="heat" />, <PassNetwork key="pass" />, <PitchControl key="control" />];
  const go = (step: number) => setSlide((now) => (now + step + slides.length) % slides.length);

  return (
    <div className="flex items-center justify-center gap-6">
      <figure className="m-0 flex flex-col items-center gap-4">
        <div
          data-testid="stats-preview"
          onTouchStart={(event) => (start.current = event.touches[0]?.clientX ?? null)}
          onTouchEnd={(event) => {
            const moved = (event.changedTouches[0]?.clientX ?? 0) - (start.current ?? 0);
            if (start.current !== null && Math.abs(moved) > SWIPE_PX) go(moved < 0 ? 1 : -1);
            start.current = null;
          }}
          className="relative h-[431px] w-[216px] touch-pan-y overflow-hidden rounded-[36px] bg-cocoa shadow-2xl md:h-[539px] md:w-[270px] md:rounded-[42px]"
        >
          {slides.map((picture, index) => (
            <div
              key={index}
              aria-hidden
              className={`absolute inset-0 flex flex-col gap-4 p-5 pt-8 transition-opacity duration-500 motion-reduce:transition-none ${
                index === slide ? "opacity-100" : "opacity-0"
              }`}
            >
              <span className="font-display text-[26px] leading-none text-oat">{words.statsSlides[index]}</span>
              <svg viewBox="0 0 200 330" className="min-h-0 w-full flex-1">
                {picture}
                <PitchLines />
              </svg>
            </div>
          ))}
        </div>
        <figcaption className="flex flex-col items-center gap-2.5">
          <span aria-live="polite" className="text-[16px] font-extrabold text-cocoa">
            {words.statsSlides[slide]}
          </span>
          <span aria-hidden className="flex gap-1.5">
            {slides.map((_, index) => (
              <span
                key={index}
                className={`h-2 rounded-pill transition-all ${index === slide ? "w-[22px] bg-terracotta" : "w-2 bg-sand"}`}
              />
            ))}
          </span>
        </figcaption>
      </figure>
      <button
        type="button"
        aria-label={words.nextSlide}
        data-testid="stats-next"
        onClick={() => go(1)}
        className="hidden h-[60px] w-[60px] shrink-0 items-center justify-center rounded-pill bg-cocoa text-oat hover:bg-ground md:inline-flex"
      >
        <Arrow className="h-[22px] w-[22px]" />
      </button>
    </div>
  );
}

function PitchLines() {
  return (
    <g fill="none" className="stroke-oat" strokeOpacity={0.55} strokeWidth={1.6}>
      <rect x={4} y={4} width={192} height={322} rx={4} />
      <path d="M4 165h192" />
      <circle cx={100} cy={165} r={28} />
      <path d="M50 4v42h100V4M50 326v-42h100v42M78 4v16h44V4M78 326v-16h44v16" />
    </g>
  );
}

function Heatmap() {
  const spots = [
    [62, 96, 46, 0.55],
    [92, 132, 52, 0.75],
    [132, 104, 38, 0.5],
    [74, 206, 34, 0.35],
    [150, 188, 26, 0.25],
  ] as const;
  return (
    <>
      <defs>
        <radialGradient id="stats-heat">
          <stop offset="0" className="[stop-color:theme(colors.warn)]" />
          <stop offset="0.45" className="[stop-color:theme(colors.terracotta)]" stopOpacity={0.85} />
          <stop offset="1" className="[stop-color:theme(colors.terracotta)]" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={4} y={4} width={192} height={322} rx={4} className="fill-ground" />
      {spots.map(([cx, cy, r, opacity]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="url(#stats-heat)" opacity={opacity} />
      ))}
    </>
  );
}

const PLAYERS = [
  [100, 296],
  [58, 222],
  [142, 226],
  [98, 160],
  [56, 92],
  [146, 84],
] as const;

function PassNetwork() {
  const passes = [
    [0, 1, 3],
    [0, 2, 2],
    [1, 3, 6],
    [2, 3, 4],
    [3, 4, 5],
    [3, 5, 7],
    [1, 4, 2],
    [2, 5, 3],
  ] as const;
  return (
    <>
      <rect x={4} y={4} width={192} height={322} rx={4} className="fill-ground" />
      {passes.map(([from, to, width]) => (
        <line
          key={`${from}-${to}`}
          x1={PLAYERS[from][0]}
          y1={PLAYERS[from][1]}
          x2={PLAYERS[to][0]}
          y2={PLAYERS[to][1]}
          className="stroke-terracotta"
          strokeWidth={width}
          strokeOpacity={0.8}
          strokeLinecap="round"
        />
      ))}
      {PLAYERS.map(([cx, cy], index) => (
        <circle key={cy} cx={cx} cy={cy} r={index === 3 ? 13 : 9} className="fill-oat stroke-terracotta" strokeWidth={3} />
      ))}
    </>
  );
}

function PitchControl() {
  const rivals = [
    [100, 34],
    [52, 118],
    [150, 124],
    [104, 208],
    [40, 170],
  ] as const;
  return (
    <>
      <rect x={4} y={4} width={192} height={322} rx={4} className="fill-bark" />
      <path
        d="M4 326V150c30 6 40-22 62-20s26 34 48 34 26-40 46-40 24 22 36 20v182z"
        className="fill-terracotta"
        fillOpacity={0.75}
      />
      {PLAYERS.map(([cx, cy]) => (
        <circle key={cy} cx={cx} cy={Math.min(316, cy + 34)} r={7} className="fill-oat" />
      ))}
      {rivals.map(([cx, cy]) => (
        <circle key={cy} cx={cx} cy={cy} r={7} className="fill-ground stroke-oat" strokeWidth={1.6} />
      ))}
    </>
  );
}
