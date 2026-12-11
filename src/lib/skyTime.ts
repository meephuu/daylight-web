import { useLayoutEffect } from "react";
import { create } from "zustand";
import { isSiteTheme, type SiteTheme } from "@/lib/themes";

/** 09:00 in Bangkok: the morning the page opens on. */
export const OPENING_MINUTES = 9 * 60;

/**
 * Each page has its own theme. The home page keeps the one picked there for the next visit; the theme page
 * always opens on Jelly, and a theme tried on it lasts until the page is left.
 */
export type ThemePage = "home" | "marketplace";
const HOME_THEME_KEY = "daylight-site-theme";
/** What the theme page shows on arrival. */
const MARKETPLACE_THEME: SiteTheme = "jelly";
const pageAt = (path: string): ThemePage => (path.startsWith("/marketplace") ? "marketplace" : "home");
/** The page whose theme the store holds (read from the address at start, so the first paint is right). */
let themePage: ThemePage = typeof location === "undefined" ? "home" : pageAt(location.pathname);

function arrivalTheme(): SiteTheme {
  if (themePage === "marketplace") return MARKETPLACE_THEME;
  try {
    const saved = localStorage.getItem(HOME_THEME_KEY);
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
  /** The page's theme: the Sky, or one of the app's scene themes behind everything. */
  theme: SiteTheme;
  setTheme: (theme: SiteTheme) => void;
}

export const useSkyTime = create<SkyTimeState>((set) => ({
  override: OPENING_MINUTES,
  setOverride: (override) => set({ override }),
  songColor: null,
  setSongColor: (songColor) => set({ songColor }),
  theme: arrivalTheme(),
  setTheme: (theme) => {
    try {
      if (themePage !== "home") {
        // The theme page starts on Jelly every time: nothing to keep.
      } else if (theme === "sky") localStorage.removeItem(HOME_THEME_KEY);
      else localStorage.setItem(HOME_THEME_KEY, theme);
    } catch {
      // Storage refused (private mode): the choice lasts for this visit.
    }
    set({ theme });
  },
}));

/** A page's own theme: on arriving at the page (also by an in-app link), the store takes that page's starting theme. */
export function usePageTheme(page: ThemePage) {
  useLayoutEffect(() => {
    if (themePage === page) return;
    themePage = page;
    useSkyTime.setState({ theme: arrivalTheme() });
  }, [page]);
}
