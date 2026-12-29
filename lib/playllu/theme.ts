import type { Config } from "tailwindcss";

/**
 * The Playllu palette, from the founders' design file and the brand guide:
 * cocoa ground, oat text, terracotta accent.
 */
export const PALETTE = {
  ground: "#140D09",
  surface: "#221812",
  cocoa: "#2A1D16",
  bark: "#4A3A30",
  oat: "#EFE6D6",
  sand: "#CFC2AD",
  stone: "#A8998A",
  terracotta: "#C0532B",
  /** Terracotta as TEXT on a dark ground. The accent itself is 4.1:1 there, under the 4.5 small text needs. */
  "terracotta-light": "#D98A68",
} as const;

const HAIRLINE = "rgba(239,230,214,.12)";
const HAIRLINE_STRONG = "rgba(239,230,214,.22)";
const HAIRLINE_ACCENT = "rgba(192,83,43,.55)";

/** Every colour token the app uses, by the job it does, in Playllu's values. */
const COLORS: Record<string, string> = {
  volt: PALETTE.terracotta,
  "volt-dim": PALETTE["terracotta-light"],
  "focus-ring": PALETTE["terracotta-light"],

  ink: PALETTE.ground,
  surface: PALETTE.surface,
  "surface-raised": PALETTE.cocoa,
  "surface-card": PALETTE.surface,
  "surface-card-strong": PALETTE.surface,
  "surface-panel": PALETTE.surface,
  "surface-avatar": PALETTE.bark,
  "surface-seg": PALETTE.bark,
  "surface-overlay": "rgba(20,13,9,.94)",

  bone: PALETTE.oat,
  chalk: PALETTE.oat,
  muted: PALETTE.sand,
  "muted-dim": PALETTE.sand,
  subtle: PALETTE.sand,
  "footer-dim": PALETTE.sand,
  faint: PALETTE.stone,
  dim: PALETTE.stone,

  hairline: HAIRLINE,
  "hairline-soft": HAIRLINE,
  "hairline-chrome": HAIRLINE,
  "hairline-strong": HAIRLINE_STRONG,
  "hairline-link": HAIRLINE_STRONG,
  "hairline-volt": HAIRLINE_ACCENT,
  "hairline-volt-soft": HAIRLINE_ACCENT,
  "hairline-volt-strong": HAIRLINE_ACCENT,

  // The accent is orange now, so "filling up" and "nearly gone" move away from
  // it: gold and a clear red, or the three would read as one colour.
  warn: "#F2B94B",
  danger: "#FF6F61",
  /** Behind "Live". Oat on it is 4.6:1; `danger` is for text on the dark. */
  live: "#CC352C",
};

const DISPLAY = ["var(--font-archivo)", "var(--font-archivo-ext)", "var(--font-onest)", "sans-serif"];
const BODY = ["var(--font-archivo)", "var(--font-archivo-ext)", "var(--font-onest)", "system-ui", "sans-serif"];

export function playlluTheme(base: Config): Config {
  const extend = base.theme?.extend ?? {};
  return {
    ...base,
    theme: {
      ...base.theme,
      extend: {
        ...extend,
        colors: { ...(extend.colors as Record<string, string>), ...PALETTE, ...COLORS },
        /*
         * TWO JOBS, ONE NAME. `volt` fills buttons and also colours words. Lime
         * could do both on black; terracotta cannot, so as text it is the light
         * one. And `ink` and `surface` as text only ever sit ON the accent, where
         * Playllu's is oat.
         */
        textColor: { volt: PALETTE["terracotta-light"], ink: PALETTE.oat, surface: PALETTE.oat },
        // Archivo has no Cyrillic: Russian and Ukrainian letters come from Onest, per character.
        fontFamily: { ...extend.fontFamily, display: DISPLAY, sans: BODY },
        // The design's header, footer and wide pages share one width.
        maxWidth: { ...extend.maxWidth, shell: "1248px" },
        // Page titles are headlines in the design: 54px on a phone, 84 on a computer.
        fontSize: { ...extend.fontSize, "page-title": ["clamp(44px,8vw,80px)", { lineHeight: "0.92" }] },
      },
    },
  };
}
