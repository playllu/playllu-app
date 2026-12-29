"use client";

import { useRouter } from "next/navigation";
import { useLocale } from "@/components/LocaleProvider";
import { withQuery } from "@/lib/cities/links";
import { playlluWords } from "@/lib/playllu/words";

/** "All formats": narrows the list, and keeps the day that is already chosen. */
export function FormatFilter({
  formats,
  selected,
  day,
  path,
}: {
  formats: string[];
  selected: string | null;
  day: string | null;
  path: string;
}) {
  const router = useRouter();
  const words = playlluWords(useLocale());
  return (
    <span className="relative inline-flex">
      <select
        aria-label={words.formatLabel}
        data-testid="format-filter"
        value={selected ?? ""}
        onChange={(event) =>
          router.push(withQuery(path, { day: day ?? undefined, format: event.target.value || undefined }), { scroll: false })
        }
        className="h-[46px] cursor-pointer appearance-none rounded-control border border-bark bg-surface pl-4 pr-10 text-[16px] font-bold text-bone"
      >
        <option value="">{words.allFormats}</option>
        {formats.map((format) => (
          <option key={format} value={format}>
            {format}
          </option>
        ))}
      </select>
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.6}
        className="pointer-events-none absolute right-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-volt"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </span>
  );
}
