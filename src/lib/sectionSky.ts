import { useEffect, useState } from "react";
import { useSkyTime } from "@/lib/skyTime";

/**
 * Each section has an hour. Whichever section crosses the middle of the window is the current one, and
 * the page's sky turns to its hour (the sky's own 2 s fade, --sky-fade, makes the turn). Returns whether it is current.
 * `minutes` may change while current (the hero's tracklist); the sky follows. Null leaves the sky as it is.
 */
export function useSectionSky(ref: React.RefObject<HTMLElement | null>, minutes: number | null, songColor: string | null = null): boolean {
  const [current, setCurrent] = useState(false);
  const setOverride = useSkyTime((state) => state.setOverride);
  const setSongColor = useSkyTime((state) => state.setSongColor);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setCurrent(!!entry?.isIntersecting), { rootMargin: "-50% 0px -50% 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  useEffect(() => {
    if (current && minutes !== null) setOverride(minutes);
  }, [current, minutes, setOverride]);

  useEffect(() => {
    if (!current) return;
    setSongColor(songColor);
    return () => setSongColor(null);
  }, [current, songColor, setSongColor]);

  return current;
}
