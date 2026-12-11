import { useLayoutEffect } from "react";
import { create } from "zustand";
import { isSiteTheme, type SiteTheme } from "@/lib/themes";

/** 09:00 in Bangkok: the morning the page opens on. */
export const OPENING_MINUTES = 9 * 60;

/**
 * Each page keeps its own theme: the one picked on the home page stays there, and the marketplace page
 * starts on the sky with a choice of its own.
 */
export type ThemePage = "home" | "marketplace";
const THEME_KEYS: Record<ThemePage, string> = { home: "daylight-site-theme", marketplace: "daylight-site-theme-marketplace" };
const pageAt = (path: string): ThemePage => (path.startsWith("/marketplace") ? "marketplace" : "home");
/** The page whose theme the store holds (read from the address at start, so the first paint is right). */
let themePage: ThemePage = typeof location === "undefined" ? "home" : pageAt(location.pathname);

function savedTheme(): SiteTheme {
  try {
    const saved = localStorage.getItem(THEME_KEYS[themePage]);
    return isSiteTheme(saved) ? saved : "sky";
  } catch {
    return "sky";
  }
}

interface SkyTimeState {
  /** The hour the page's sky shows, in minutes after midnight; null follows Bangkok's real clock. */
  override: number | null;
  setOverride: (minutes: number | null) => void;
  /**
   * The playing song's colour. While a song plays on the page it becomes the accent and the sun's glow,
   * as the app's "Album colour in the sky" does.
   */
  songColor: string | null;
  setSongColor: (color: string | null) => void;
  /** The page's theme: the Sky, or one of the app's scene themes behind everything. Kept for the next visit. */
  theme: SiteTheme;
  setTheme: (theme: SiteTheme) => void;
}

export const useSkyTime = create<SkyTimeState>((set) => ({
  override: OPENING_MINUTES,
  setOverride: (override) => set({ override }),
  songColor: null,
  setSongColor: (songColor) => set({ songColor }),
  theme: savedTheme(),
  setTheme: (theme) => {
    try {
      const key = THEME_KEYS[themePage];
      if (theme === "sky") localStorage.removeItem(key);
      else localStorage.setItem(key, theme);
    } catch {
      // Storage refused (private mode): the choice lasts for this visit.
    }
    set({ theme });
  },
}));

/** A page's own theme: on arriving at the page (also by an in-app link), the store takes that page's saved choice. */
export function usePageTheme(page: ThemePage) {
  useLayoutEffect(() => {
    if (themePage === page) return;
    themePage = page;
    useSkyTime.setState({ theme: savedTheme() });
  }, [page]);
}
