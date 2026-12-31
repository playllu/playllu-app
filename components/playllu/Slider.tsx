"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { Arrow } from "@/components/playllu/Arrow";
import { playlluWords } from "@/lib/playllu/words";

/**
 * On a computer, a row that slides sideways, with two arrows while there is
 * more of it than fits. On a phone the same children stand under each other.
 */
export function Slider({ children, label, className = "" }: { children: React.ReactNode; label: string; className?: string }) {
  const words = playlluWords(useLocale());
  const row = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ back: false, on: false });

  useEffect(() => {
    const element = row.current;
    if (!element) return;
    const measure = () =>
      setRoom({
        back: element.scrollLeft > 4,
        on: element.scrollLeft + element.clientWidth < element.scrollWidth - 4,
      });
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(element);
    element.addEventListener("scroll", measure, { passive: true });
    return () => {
      resized.disconnect();
      element.removeEventListener("scroll", measure);
    };
  }, [children]);

  const slide = (direction: 1 | -1) =>
    row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <div className="relative">
      <div
        ref={row}
        role="group"
        aria-label={label}
        data-testid="slider"
        className={`grid gap-4 md:flex md:snap-x md:gap-5 md:overflow-x-auto md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden ${className}`}
      >
        {children}
      </div>
      {(room.back || room.on) && (
        <div className="mt-5 hidden justify-end gap-2.5 md:flex">
          <SlideButton label={words.slideBack} back disabled={!room.back} onClick={() => slide(-1)} />
          <SlideButton label={words.slideOn} disabled={!room.on} onClick={() => slide(1)} />
        </div>
      )}
    </div>
  );
}

function SlideButton({ label, back = false, disabled, onClick }: { label: string; back?: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-pill bg-cocoa text-oat hover:bg-terracotta disabled:cursor-default disabled:opacity-30 disabled:hover:bg-cocoa"
    >
      <Arrow className={`h-5 w-5 ${back ? "rotate-180" : ""}`} />
    </button>
  );
}
