import { useEffect, useRef, useState } from "react";
import type { SceneId } from "@/lib/themes";

interface SceneState {
  day: number;
  warm: number;
  reduce: boolean;
  songColor: string | null;
}

/** Clicks on these are the page's own; a click anywhere else lands on the scene (the pond's water). */
const PAGE_SURFACES =
  "a, button, summary, input, label, img, picture, .glass, .app-shot, .on-white, header, h1, h2, h3, p, li, details, [role=radiogroup], .page-scrollbar";

/** The sky's fade between hours, in ms, read from --sky-fade (index.css). */
function skyFadeMs(): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--sky-fade").trim();
  const n = parseFloat(value);
  if (!Number.isFinite(n)) return 2000;
  return value.endsWith("ms") ? n : n * 1000;
}

/**
 * A theme's scene, as Daylight draws it: the theme's own page full-window behind everything, in a sandboxed
 * frame (scripts only). It never takes the pointer; the page passes it the cursor, clicks on bare background,
 * the light of the hour on show, whether to animate, and the song colour while the music section plays.
 * The messages are the ones the daylight-themes README lists. It fades in once the scene has drawn.
 */
export function SceneFrame({ id, state }: { id: SceneId; state: SceneState }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const [ready, setReady] = useState(false);

  const post = (message: Record<string, unknown>) => frameRef.current?.contentWindow?.postMessage(message, "*");
  const sendAll = () => {
    const current = stateRef.current;
    post({ type: "light", ...shownLight.current });
    post({ type: "motion", reduce: current.reduce });
    post({ type: "music", color: current.songColor });
    postScroll();
  };
  /**
   * A scene that started before its frame was laid out measured itself at 0 x 0 (a 1 x 1 canvas) and gets
   * no resize event after, so only the theme's colours showed. A one-pixel nudge to the frame's width makes
   * it measure again. Done on "ready" and on load, as the "ready" can come before this page listens.
   */
  const nudge = () => {
    const frame = frameRef.current;
    if (!frame) return;
    frame.style.width = "calc(100% + 1px)";
    requestAnimationFrame(() => requestAnimationFrame(() => frame.style.removeProperty("width")));
  };
  /** Where the page has scrolled to and how tall it is: the scene's pond (or dive) is as tall as the page. */
  const postScroll = () => post({ type: "scroll", y: window.scrollY, height: document.documentElement.scrollHeight });

  // The light the scene was last given. A new hour's light is eased in over the sky's own fade
  // (--sky-fade), so the water darkens with the sky instead of switching.
  const shownLight = useRef({ day: state.day, warm: state.warm });
  useEffect(() => {
    const from = { ...shownLight.current };
    const to = { day: state.day, warm: state.warm };
    const give = (light: { day: number; warm: number }) => {
      shownLight.current = light;
      post({ type: "light", ...light });
    };
    const root = document.documentElement;
    const instant = state.reduce || root.hasAttribute("data-scrub") || !root.hasAttribute("data-sky-live");
    if (instant || (from.day === to.day && from.warm === to.warm)) {
      give(to);
      return;
    }
    const duration = skyFadeMs();
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const k = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      give({ day: from.day + (to.day - from.day) * k, warm: from.warm + (to.warm - from.warm) * k });
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.day, state.warm]);
  useEffect(() => {
    post({ type: "motion", reduce: state.reduce });
  }, [state.reduce]);
  useEffect(() => {
    post({ type: "music", color: state.songColor });
  }, [state.songColor]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow) return;
      if ((event.data as { type?: unknown } | null)?.type !== "ready") return;
      sendAll();
      nudge();
      // One frame for the scene to draw what it was just told, then show it.
      requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    };
    let frame = 0;
    let at: { x: number; y: number } | null = null;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      at = { x: event.clientX, y: event.clientY };
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (at) post({ type: "pointer", ...at });
      });
    };
    const onLeave = () => post({ type: "leave" });
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (event.button !== 0 || target?.closest(PAGE_SURFACES)) return;
      post({ type: "tap", x: event.clientX, y: event.clientY });
    };
    // Straight away, not on the next frame: the browser already sends scroll once a frame, and every
    // frame of delay shows as the scene trailing the page.
    const onScroll = () => postScroll();
    const resize = new ResizeObserver(onScroll);
    resize.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("message", onMessage);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
    // The listeners read the latest state through stateRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <iframe
      ref={frameRef}
      src={`/themes/${id}/index.html`}
      title=""
      aria-hidden="true"
      tabIndex={-1}
      sandbox="allow-scripts"
      onLoad={() => {
        sendAll();
        // The scene's "ready" can come before this page listens for it; its load shows it all the same.
        window.setTimeout(() => {
          nudge();
          setReady(true);
        }, 250);
      }}
      className={`pointer-events-none absolute inset-0 size-full border-0 transition-opacity duration-700 motion-reduce:transition-none ${ready ? "opacity-100" : "opacity-0"}`}
    />
  );
}
