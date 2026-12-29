import { describe, expect, it } from "vitest";
import { timeAgo } from "@/lib/playllu/timeAgo";

const NOW = Date.parse("2026-12-29T12:00:00Z");
const ago = (iso: string) => timeAgo(iso, "en", NOW);

describe("timeAgo", () => {
  it("uses the largest unit that fits", () => {
    expect(ago("2026-12-29T11:59:30Z")).toBe("now");
    expect(ago("2026-12-29T11:55:00Z")).toBe("5 min. ago");
    expect(ago("2026-12-29T10:00:00Z")).toBe("2 hr. ago");
    expect(ago("2026-12-28T11:00:00Z")).toBe("yesterday");
    expect(ago("2026-12-26T11:00:00Z")).toBe("3 days ago");
  });

  it("reads a clock that runs ahead as now", () => {
    expect(ago("2026-12-29T12:05:00Z")).toBe("now");
  });
});
