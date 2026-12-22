"use client";

import { useEffect, useState } from "react";

/**
 * The hero film, over its still. The still is the page's first paint; the film
 * (1.5 MB) is fetched after it, and not at all for someone who asked their
 * device for less motion or less data.
 */
export function HeroVideo() {
  const [play, setPlay] = useState(false);

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || connection?.saveData) return;
    const timer = window.setTimeout(() => setPlay(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (!play) return null;
  return (
    <video
      src="/playllu/hero.mp4"
      autoPlay
      muted
      loop
      playsInline
      aria-hidden
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}
