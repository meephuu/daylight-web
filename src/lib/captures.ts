import { sunTimes, type SunTimes } from "@/lib/sky";

/**
 * The screenshots in public/app were captured on one day (tools/capture-app.mjs), when Bangkok's sun
 * rose at 06:31 and set at 17:51. The page's sky follows today's sun, so a capture's clock time is
 * carried over to the same moment of today's day (as far past sunrise, noon or sunset), and the sky
 * behind a screenshot always shows the hour the window in it shows.
 */
export const CAPTURE_SUN: SunTimes = sunTimes(new Date(2026, 11, 11, 12));

export function toToday(captured: number, today: SunTimes): number {
  const c = CAPTURE_SUN;
  if (captured <= c.sunrise) return today.sunrise - (c.sunrise - captured);
  if (captured <= c.noon) return today.sunrise + ((captured - c.sunrise) / (c.noon - c.sunrise)) * (today.noon - today.sunrise);
  if (captured <= c.sunset) return today.noon + ((captured - c.noon) / (c.sunset - c.noon)) * (today.sunset - today.noon);
  return Math.min(24 * 60 - 1, today.sunset + (captured - c.sunset));
}

/** The minutes of a capture's clock, e.g. "17:10". */
export const hm = (h: number, m: number) => h * 60 + m;
