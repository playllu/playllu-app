"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A short silent clip in the "Follow the games" grid.
 *
 * NOTHING IS FETCHED UNTIL IT IS NEARLY ON SCREEN, and nothing at all for
 * someone who asked for less motion or less data: they keep the still.
 */
export function Reel({ name, label }: { name: string; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState(false);

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || connection?.saveData) return;
    const seen = new IntersectionObserver(([entry]) => setPlay(entry?.isIntersecting ?? false), { rootMargin: "200px" });
    if (box.current) seen.observe(box.current);
    return () => seen.disconnect();
  }, []);

  return (
    <div ref={box} className="relative aspect-square overflow-hidden rounded-[12px] bg-cocoa">
      {/* eslint-disable-next-line @next/next/no-img-element -- a 16 KB still from our own folder */}
      <img src={`/playllu/${name}.webp`} alt={label} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      {play && (
        <video src={`/playllu/${name}.mp4`} autoPlay muted loop playsInline aria-hidden className="absolute inset-0 h-full w-full object-cover" />
      )}
      <svg aria-hidden viewBox="0 0 24 24" className="absolute right-2 top-2 h-4 w-4 fill-oat drop-shadow">
        <path d="M7 4l14 8-14 8z" />
      </svg>
    </div>
  );
}
