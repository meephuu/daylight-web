import { mixColor, type SunTimes } from "@/lib/sky";

/**
 * Daylight's Marketplace themes, as the app runs them: a scene page drawn full-window behind the glass,
 * with colours that follow the light over Bangkok. The scene files are copied from the daylight-themes repo
 * into public/themes/<id>/ (Koi pond and Jelly in website versions that follow the page's scroll); the
 * colours and glass below are from each theme.json.
 */
export type SceneId = "koi" | "tide" | "first-snow" | "reeded-glass" | "rose-gold-glass" | "komorebi" | "jelly";
export type SiteTheme = "sky" | SceneId;

/** The Marketplace's order (daylight-themes/catalog.json). */
export const SCENE_IDS: SceneId[] = ["koi", "tide", "first-snow", "reeded-glass", "rose-gold-glass", "komorebi", "jelly"];

interface Stops {
  top: string;
  mid: string;
  bottom: string;
  accent: string;
}

export interface SceneTheme {
  id: SceneId;
  name: string;
  note: string;
  /** The theme.json icon name (lucide), as the app's Marketplace card shows it. */
  icon: string;
  /** The theme's ink on its glass. */
  ink: string;
  colors: { day: Stops; night?: Partial<Stops>; golden?: { accent?: string } };
  /** The glass the site's panes use under this theme (CSS custom properties, without the --). */
  glass: Record<string, string>;
}

export const SCENES: Record<SceneId, SceneTheme> = {
  koi: {
    id: "koi",
    name: "Koi pond",
    note: "Koi that wander, and come to your cursor",
    icon: "fish",
    ink: "#eef7f0",
    colors: { day: { top: "#1a5039", mid: "#235f45", bottom: "#1d553c", accent: "#96d46c" }, night: { accent: "#86cdb0" }, golden: { accent: "#f3a35c" } },
    glass: {
      "glass-fill": "rgb(7 30 22 / 0.46)",
      "glass-fill-strong": "rgb(11 38 28 / 0.92)",
      "glass-edge": "rgb(255 255 255 / 0.24)",
      "glass-rim": "rgb(255 255 255 / 0.09)",
      "glass-shadow": "0 8px 24px -14px rgb(0 12 6 / 0.6)",
      "glass-well": "rgb(2 18 12 / 0.32)",
    },
  },
  tide: {
    id: "tide",
    name: "Tide",
    note: "Open water, rippling in the wind",
    icon: "waves",
    ink: "#eef7f6",
    colors: { day: { top: "#2c5f67", mid: "#26545b", bottom: "#1a3d43", accent: "#7fd4cf" }, night: { top: "#122a2f", mid: "#0f2428", bottom: "#0a191c", accent: "#8ccbc6" }, golden: { accent: "#e8b48e" } },
    glass: {
      "glass-fill": "rgb(6 26 29 / 0.46)",
      "glass-fill-strong": "rgb(10 34 38 / 0.92)",
      "glass-edge": "rgb(255 255 255 / 0.24)",
      "glass-rim": "rgb(255 255 255 / 0.09)",
      "glass-shadow": "0 8px 24px -14px rgb(0 10 12 / 0.6)",
      "glass-well": "rgb(2 14 16 / 0.32)",
    },
  },
  "first-snow": {
    id: "first-snow",
    name: "First Snow",
    note: "A lakeside village in first snow",
    icon: "snowflake",
    ink: "#f1f2fa",
    colors: { day: { top: "#3d5f92", mid: "#4e6fa2", bottom: "#4b5683", accent: "#f2b54f" }, night: { top: "#0a1129", mid: "#121d3f", bottom: "#161d36", accent: "#ffc977" }, golden: { accent: "#f6a07a" } },
    glass: {
      "glass-fill": "rgb(22 25 66 / 0.52)",
      "glass-fill-strong": "rgb(25 28 68 / 0.92)",
      "glass-edge": "rgb(255 255 255 / 0.26)",
      "glass-rim": "rgb(255 255 255 / 0.1)",
      "glass-shadow": "0 8px 24px -14px rgb(6 8 24 / 0.6)",
      "glass-well": "rgb(8 10 30 / 0.3)",
    },
  },
  "reeded-glass": {
    id: "reeded-glass",
    name: "Reeded Glass",
    note: "Green light through fluted glass",
    icon: "leaf",
    ink: "#f1f4e6",
    colors: { day: { top: "#2c3816", mid: "#36451b", bottom: "#1e2810", accent: "#c4d87c" }, night: { top: "#0e130a", mid: "#12190d", bottom: "#0b1008", accent: "#e2bf7c" }, golden: { accent: "#e8b45e" } },
    glass: {
      "glass-fill": "rgb(17 23 9 / 0.5)",
      "glass-fill-strong": "rgb(21 28 11 / 0.92)",
      "glass-edge": "rgb(255 255 255 / 0.22)",
      "glass-rim": "rgb(255 255 255 / 0.08)",
      "glass-shadow": "0 8px 24px -14px rgb(4 8 0 / 0.6)",
      "glass-well": "rgb(3 8 2 / 0.32)",
    },
  },
  "rose-gold-glass": {
    id: "rose-gold-glass",
    name: "Glass Block",
    note: "Glass blocks lit by your music",
    icon: "sparkles",
    ink: "#f4f2ee",
    colors: { day: { top: "#353535", mid: "#403f3c", bottom: "#272726", accent: "#e6d8c0" }, night: { top: "#0e0f12", mid: "#121317", bottom: "#0b0c0e", accent: "#c3cad8" }, golden: { accent: "#efb67c" } },
    glass: {
      "glass-fill": "rgb(26 26 25 / 0.5)",
      "glass-fill-strong": "rgb(30 30 29 / 0.92)",
      "glass-edge": "rgb(255 255 255 / 0.22)",
      "glass-rim": "rgb(255 255 255 / 0.08)",
      "glass-shadow": "0 8px 24px -14px rgb(4 4 4 / 0.6)",
      "glass-well": "rgb(6 6 6 / 0.32)",
    },
  },
  komorebi: {
    id: "komorebi",
    name: "Komorebi",
    note: "Palm shadows on a sunlit wall",
    icon: "trees",
    ink: "#f6f1ea",
    colors: { day: { top: "#36322d", mid: "#3e3933", bottom: "#2b2824", accent: "#f0c27a" }, night: { top: "#0d0f14", mid: "#111319", bottom: "#0b0c10", accent: "#b9c6e6" }, golden: { accent: "#f59f5b" } },
    glass: {
      "glass-fill": "rgb(28 25 21 / 0.5)",
      "glass-fill-strong": "rgb(32 29 25 / 0.92)",
      "glass-edge": "rgb(255 255 255 / 0.22)",
      "glass-rim": "rgb(255 255 255 / 0.08)",
      "glass-shadow": "0 8px 24px -14px rgb(6 4 2 / 0.6)",
      "glass-well": "rgb(8 6 4 / 0.32)",
    },
  },
  jelly: {
    id: "jelly",
    name: "Jelly",
    note: "Moon jellies, lit by your music",
    icon: "droplets",
    ink: "#eef2fc",
    colors: { day: { top: "#040917", mid: "#081230", bottom: "#060d24", accent: "#a9bdf6" }, night: { top: "#02040c", mid: "#040919", bottom: "#030714", accent: "#93a6e6" }, golden: { accent: "#c9b3f0" } },
    glass: {
      "glass-fill": "rgb(8 14 36 / 0.46)",
      "glass-fill-strong": "rgb(10 17 42 / 0.92)",
      "glass-edge": "rgb(200 215 255 / 0.2)",
      "glass-rim": "rgb(200 215 255 / 0.07)",
      "glass-shadow": "0 8px 24px -14px rgb(0 2 10 / 0.7)",
      "glass-well": "rgb(0 3 12 / 0.34)",
    },
  },
};

/**
 * How much black sits over a scene on the site (not in the app), so the page's white text reads on it:
 * the bright scenes get more. Koi pond's 8% is the owner's choice.
 */
export const SITE_SHADE: Partial<Record<SceneId, number>> = { koi: 0.08, "rose-gold-glass": 0.18, "first-snow": 0.4 };

export const isSiteTheme = (value: unknown): value is SiteTheme => value === "sky" || SCENE_IDS.includes(value as SceneId);

/** How much daylight falls on a scene: 0 at night to 1 by day, and the golden hour's warmth (as in the app). */
export interface SceneLight {
  day: number;
  warm: number;
}

const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};
const bell = (x: number, centre: number, width: number) => Math.exp(-(((x - centre) / width) ** 2));

export function sceneLight(minutes: number, sun: SunTimes): SceneLight {
  const day = smooth((minutes - (sun.sunrise - 35)) / 70) * (1 - smooth((minutes - (sun.sunset - 20)) / 70));
  const warm = Math.max(bell(minutes, sun.sunset - 25, 55), 0.6 * bell(minutes, sun.sunrise + 15, 40));
  return { day, warm: Math.min(1, warm) };
}

/** The night's colour for a day colour the theme gave no night for: much darker and a little blue. */
const nightOf = (hex: string) => mixColor(hex, "#04121a", 0.62);

/** A theme's colours under some light: its sky stops and accent. */
export function themeColors(theme: SceneTheme, light: SceneLight): Stops {
  const { day, night = {}, golden } = theme.colors;
  const stop = (key: "top" | "mid" | "bottom") => mixColor(night[key] ?? nightOf(day[key]), day[key], light.day);
  let accent = mixColor(night.accent ?? day.accent, day.accent, light.day);
  if (golden?.accent) accent = mixColor(accent, golden.accent, light.warm * 0.85);
  return { top: stop("top"), mid: stop("mid"), bottom: stop("bottom"), accent };
}
