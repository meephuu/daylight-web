import { useEffect, useMemo, useState } from "react";
import { SceneFrame } from "@/components/SceneFrame";
import { StarField } from "@/components/StarField";
import { isReducedMotion } from "@/lib/motion";
import { bangkokMinutes, skyAt, sunTimes } from "@/lib/sky";
import { useSkyTime } from "@/lib/skyTime";
import { SCENES, SITE_SHADE, sceneLight, themeColors } from "@/lib/themes";

/** Today's sun over Bangkok. */
export function useSun() {
  return useMemo(() => sunTimes(), []);
}

/** The hour the page shows: the chosen one, or Bangkok's real clock (re-read every 30 seconds). */
export function useSkyMinutes(): number {
  const override = useSkyTime((state) => state.override);
  const [now, setNow] = useState(() => bangkokMinutes());
  useEffect(() => {
    if (override !== null) return;
    const id = window.setInterval(() => setNow(bangkokMinutes()), 30_000);
    return () => window.clearInterval(id);
  }, [override]);
  return override ?? now;
}

/**
 * The window's sky, the app's Sky theme: a full-bleed three-stop gradient and a soft sun that follow the
 * hour, stars after dusk. It publishes the hour's colours as custom properties (--sky-*) so the glass and
 * the lit details pick up the same light. While a song plays its colour becomes the accent and the sun;
 * with `wash`, it is also poured over the left of the window, as on the app's Music page.
 *
 * Under a scene theme (Koi pond, Jelly) the theme's scene runs behind everything instead, its colours
 * and glass take the sky's place, and both follow the same hour's light.
 */
export function SkyBackground({ wash = false }: { wash?: boolean }) {
  const minutes = useSkyMinutes();
  const sun = useSun();
  const sky = skyAt(minutes, true, sun, "classic");
  const song = useSkyTime((state) => state.songColor);
  const theme = useSkyTime((state) => state.theme);
  const scene = theme === "sky" ? null : SCENES[theme];
  const light = sceneLight(minutes, sun);
  const colors = scene ? themeColors(scene, light) : sky;
  const accent = song ?? colors.accent;
  const glow = song ?? (scene ? colors.accent : sky.glow);
  const [reduce, setReduce] = useState(isReducedMotion);

  useEffect(() => {
    const style = document.documentElement.style;
    style.setProperty("--sky-top", colors.top);
    style.setProperty("--sky-mid", colors.mid);
    style.setProperty("--sky-bottom", colors.bottom);
    style.setProperty("--sky-glow", glow);
    style.setProperty("--sky-accent", accent);
  }, [colors.top, colors.mid, colors.bottom, glow, accent]);

  // The theme's glass on every pane, and its name on <html> for the CSS (no sun or stars under a scene).
  useEffect(() => {
    const root = document.documentElement;
    if (!scene) return;
    root.dataset.theme = scene.id;
    for (const [name, value] of Object.entries(scene.glass)) root.style.setProperty(`--${name}`, value);
    return () => {
      delete root.dataset.theme;
      for (const name of Object.keys(scene.glass)) root.style.removeProperty(`--${name}`);
    };
  }, [scene]);

  useEffect(() => {
    const observer = new MutationObserver(() => setReduce(isReducedMotion()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    return () => observer.disconnect();
  }, []);

  // Fades only once the first colours are in, so the page never opens on a fade.
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(() => document.documentElement.setAttribute("data-sky-live", "")),
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  // As tall as the window with the browser's toolbars hidden (100lvh), so a phone or tablet hiding them
  // while scrolling doesn't resize the scene under the page (inset-0 is the fallback without lvh).
  return (
    <div aria-hidden="true" className="sky pointer-events-none fixed inset-0 -z-10 h-lvh overflow-hidden">
      <div
        className="sky-sun absolute rounded-full"
        style={{ left: `${sky.glowX}%`, top: `${sky.glowY}%`, opacity: sky.glowOpacity }}
      />
      <StarField visibility={sky.stars} />
      {scene && <SceneFrame key={scene.id} id={scene.id} state={{ day: light.day, warm: light.warm, reduce, songColor: song }} />}
      {/* A bright scene sits under a little black on the site, so the page's text reads on it. */}
      {scene && SITE_SHADE[scene.id] && <div className="absolute inset-0 bg-black" style={{ opacity: SITE_SHADE[scene.id] }} />}
      {wash && (
        <div
          className="album-wash absolute inset-y-0 left-0"
          style={{ opacity: song ? 0.62 : 0, "--wash": song ?? "transparent" } as React.CSSProperties}
        />
      )}
    </div>
  );
}
