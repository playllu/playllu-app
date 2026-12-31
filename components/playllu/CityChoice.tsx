"use client";

import { useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { Arrow } from "@/components/playllu/Arrow";
import { Slider } from "@/components/playllu/Slider";
import { playlluWords } from "@/lib/playllu/words";

/**
 * "Find a game" for a player whose city we know: their city and its next games,
 * and the other cities behind a button beside the title.
 */
export function CityChoice({
  title,
  own,
  games,
  others,
  startOpen,
}: {
  title: React.ReactNode;
  own: React.ReactNode;
  /** The next games there, beside it on a computer. */
  games: React.ReactNode;
  others: React.ReactNode[];
  /** They pressed "All cities" on a city page. */
  startOpen: boolean;
}) {
  const [open, setOpen] = useState(startOpen);
  const words = playlluWords(useLocale());
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        {title}
        <button
          type="button"
          data-testid="explore-cities"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="inline-flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-pill bg-cocoa px-7 text-body-lg font-extrabold text-oat hover:bg-terracotta md:w-auto"
        >
          {open ? words.onlyMyCity : words.exploreCities}
          {!open && <Arrow />}
        </button>
      </div>
      <Slider label={words.nav.find}>
        {own}
        {open ? others : games}
      </Slider>
    </>
  );
}
