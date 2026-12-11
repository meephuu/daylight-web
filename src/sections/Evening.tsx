import { useEffect, useMemo, useRef, useState } from "react";
import { useSkyTime } from "@/lib/skyTime";
import { SCENES, sceneLight, themeColors } from "@/lib/themes";
import { AppShot } from "@/components/AppShot";
import { useSun } from "@/components/SkyBackground";
import { hm, toToday } from "@/lib/captures";
import { formatClock, skyAt } from "@/lib/sky";
import { isReducedMotion } from "@/lib/motion";
import { useSectionSky } from "@/lib/sectionSky";

interface Stop {
  /** The capture's clock time; also the screenshot's name. */
  at: number;
  shot: string;
  line: string;
  alt: string;
}

/** The evening as Daylight showed it, from golden hour to night: five real captures of one evening. */
const STOPS: Stop[] = [
  {
    at: hm(17, 10),
    shot: "home-1710",
    line: "The sun dial on Home sits low over the city.",
    alt: "Daylight's Home at 17:10, golden hour: today's agenda, the next meeting at 18:30, the song playing, tasks and spending, over an amber sky.",
  },
  {
    at: hm(17, 51),
    shot: "home-1751",
    line: "The sun sets in the window as it sets outside.",
    alt: "Daylight's Home at 17:51, sunset: the sun on the dial reaches the horizon and Next up counts down to the 18:30 meeting.",
  },
  {
    at: hm(18, 31),
    shot: "home-1831",
    line: "The meeting is on, and Home says so until it ends.",
    alt: "Daylight's Home at 18:31: the card reads Happening now, UX group meeting until 19:30, under a dimming sky.",
  },
  {
    at: hm(19, 41),
    shot: "home-1941",
    line: "Stars come out, on Bangkok's own clock.",
    alt: "Daylight's Home at 19:41, dusk: a dark violet sky with stars behind the glass panes, and the moon on the dial.",
  },
  {
    at: hm(22, 40),
    shot: "idle-2240",
    line: "Idle mode turns the window into a quiet clock.",
    alt: "Daylight's idle mode at 22:40: a large clock on a starry night sky, with the next task and the song playing along the bottom.",
  },
];

/** Where the evening is at a point 0..1 through the section, as a fractional stop index: each stop holds a moment. */
function placeAt(progress: number): number {
  const span = STOPS.length - 1;
  const x = Math.min(span, Math.max(0, progress * span));
  const i = Math.min(span - 1, Math.floor(x));
  // Hold the first and last 18% of each stretch on its stop, so every line can be read.
  const t = Math.min(1, Math.max(0, (x - i - 0.18) / 0.64));
  return i + t * t * (3 - 2 * t);
}

const between = (values: number[], place: number) => {
  const i = Math.min(values.length - 2, Math.floor(place));
  return values[i]! + (values[i + 1]! - values[i]!) * (place - i);
};

/** 0..1 through a tall section while its sticky stage is pinned; a passive scroll read, once a frame. */
function useScrollProgress(ref: React.RefObject<HTMLElement | null>) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const element = ref.current;
      if (!element) return;
      const box = element.getBoundingClientRect();
      const travel = box.height - window.innerHeight;
      setProgress(travel > 0 ? Math.min(1, Math.max(0, -box.top / travel)) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
  return progress;
}

/** Where the scroll rests in the section: one point per hour, then the start of the next section. */
function restPoints(element: HTMLElement): number[] {
  const top = element.getBoundingClientRect().top + window.scrollY;
  const travel = element.offsetHeight - window.innerHeight;
  return [...STOPS.map((_, index) => top + (travel * index) / (STOPS.length - 1)), top + element.offsetHeight];
}

/** The section fills most of the window: its hours take over the scroll. */
function engaged(element: HTMLElement): boolean {
  const box = element.getBoundingClientRect();
  return box.top < window.innerHeight * 0.6 && box.bottom > window.innerHeight * 0.4;
}

/**
 * Each hour pulls the scroll in, gently. Scrolling itself is never held or slowed: the wheel, trackpad,
 * touch and keys all move the page as usual. Only once the scroll comes to rest between two hours does it
 * glide on to the hour it was heading for (or back, after a small nudge). A glide gives way the moment
 * the reader scrolls again. Past the last hour, or above the first, nothing pulls.
 */
function useStopSnap(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const reduced = isReducedMotion();
    let anchor = window.scrollY; // where the scroll last rested
    let lastY = window.scrollY;
    let direction = 0;
    let gliding = false;
    let frame = 0;
    let idle = 0;
    let pressed = false; // a pointer is down (dragging the scrollbar, selecting text): never pull then

    const stop = () => {
      if (!gliding) return;
      cancelAnimationFrame(frame);
      gliding = false;
    };

    const glide = (target: number) => {
      const from = window.scrollY;
      const distance = target - from;
      if (reduced || Math.abs(distance) < 2) {
        window.scrollTo(0, target);
        anchor = lastY = target;
        return;
      }
      const duration = Math.min(900, Math.max(480, 380 + Math.abs(distance) * 0.55));
      const began = performance.now();
      gliding = true;
      const step = (now: number) => {
        const t = Math.min(1, (now - began) / duration);
        const eased = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
        window.scrollTo(0, from + distance * eased);
        if (t < 1) frame = requestAnimationFrame(step);
        else {
          gliding = false;
          anchor = lastY = target;
        }
      };
      frame = requestAnimationFrame(step);
    };

    const settle = () => {
      const element = ref.current;
      const y = window.scrollY;
      if (gliding || pressed) return;
      if (!element || !engaged(element)) {
        anchor = y;
        return;
      }
      const points = restPoints(element);
      if (points.some((point) => Math.abs(point - y) < 3)) {
        anchor = y;
        return;
      }
      const above = points.find((point) => point > y);
      const below = [...points].reverse().find((point) => point < y);
      if (above === undefined || below === undefined) {
        anchor = y;
        return;
      }
      const fraction = (y - below) / (above - below);
      let target: number;
      if (direction > 0) {
        // Heading down: on to the next hour after a short way, unless an hour was passed on the way in.
        target = fraction > 0.12 && anchor >= below - 2 ? above : fraction > 0.5 ? above : below;
      } else if (direction < 0) {
        target = fraction < 0.88 && anchor <= above + 2 ? below : fraction < 0.5 ? below : above;
      } else {
        target = fraction < 0.5 ? below : above;
      }
      glide(target);
    };

    const onScroll = () => {
      const y = window.scrollY;
      if (!gliding && y !== lastY) direction = Math.sign(y - lastY);
      lastY = y;
      if (!hasScrollEnd) {
        window.clearTimeout(idle);
        idle = window.setTimeout(settle, 140);
      }
    };
    const hasScrollEnd = "onscrollend" in window;
    const inputs = ["wheel", "touchstart", "keydown", "mousedown"] as const;
    const onPress = (event: PointerEvent) => {
      // Touch hands scrolling to the browser (and cancels the pointer) mid-swipe; only a held mouse or pen counts.
      if (event.pointerType === "touch") return;
      pressed = true;
      stop();
    };
    const onRelease = () => {
      if (!pressed) return;
      pressed = false;
      settle();
    };

    inputs.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    window.addEventListener("pointerdown", onPress, { passive: true });
    window.addEventListener("pointerup", onRelease, { passive: true });
    window.addEventListener("pointercancel", onRelease, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    if (hasScrollEnd) window.addEventListener("scrollend", settle);
    return () => {
      inputs.forEach((name) => window.removeEventListener(name, stop));
      window.removeEventListener("pointerdown", onPress);
      window.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointercancel", onRelease);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scrollend", settle);
      window.clearTimeout(idle);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}

/** The desktop axis: the five hours down the left, spaced by time, the marker where the evening is. */
function Axis({ clock, active, onJump, className = "" }: { clock: number; active: number; onJump: (index: number) => void; className?: string }) {
  const first = STOPS[0]!.at;
  const last = STOPS[STOPS.length - 1]!.at;
  const pos = (m: number) => ((m - first) / (last - first)) * 100;
  return (
    <ol className={`relative ${className}`} aria-label="The evening, hour by hour">
      <span className="absolute top-0 bottom-0 left-[4.5rem] w-px bg-gradient-to-b from-black/25 to-black/10" aria-hidden="true" />
      <span
        className="absolute left-[4.5rem] size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--sky-accent)] shadow-[0_0_14px_var(--sky-accent)]"
        style={{ top: `${pos(clock)}%` }}
        aria-hidden="true"
      />
      {STOPS.map((stop, index) => (
        <li
          key={stop.at}
          className="absolute left-0 flex -translate-y-1/2 items-center text-[13px] tabular-nums"
          style={{ top: `${pos(stop.at)}%` }}
          aria-current={index === active ? "step" : undefined}
        >
          <button
            type="button"
            onClick={() => onJump(index)}
            aria-label={`Go to ${formatClock(stop.at)}`}
            className={`w-[3.6rem] cursor-pointer py-1.5 text-right transition-colors duration-300 ${index === active ? "font-semibold text-[var(--white-accent)]" : "text-[#14161f]/55 hover:text-[#14161f]"}`}
          >
            {formatClock(stop.at)}
          </button>
          <span className={`ml-[0.9rem] size-2 -translate-x-1/2 rounded-full border-[1.5px] ${index === active ? "border-transparent" : "border-black/30"}`} aria-hidden="true" />
        </li>
      ))}
    </ol>
  );
}

/** The phone's axis: the same stops in a row, evenly spaced, the marker sliding between them. */
function AxisRow({ place, active, onJump, className = "" }: { place: number; active: number; onJump: (index: number) => void; className?: string }) {
  const pos = (index: number) => (index / (STOPS.length - 1)) * 100;
  return (
    <div className={`px-5 ${className}`}>
      <div className="relative h-3" aria-hidden="true">
        <span className="absolute inset-x-0 top-1/2 h-px bg-black/15" />
        <span className="absolute top-1/2 left-0 h-px bg-[var(--sky-accent)]" style={{ width: `${pos(place)}%` }} />
        {STOPS.map((stop, index) => (
          <span
            key={stop.at}
            className={`absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] ${index <= place ? "border-[var(--sky-accent)] bg-[var(--sky-accent)]" : "border-black/30"}`}
            style={{ left: `${pos(index)}%` }}
          />
        ))}
        <span
          className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--sky-accent)] shadow-[0_0_14px_var(--sky-accent)]"
          style={{ left: `${pos(place)}%` }}
        />
      </div>
      <div className="relative h-11 text-[12px] tabular-nums">
        {STOPS.map((stop, index) => (
          <button
            key={stop.at}
            type="button"
            onClick={() => onJump(index)}
            aria-label={`Go to ${formatClock(stop.at)}`}
            className={`absolute h-11 -translate-x-1/2 px-1 transition-colors duration-300 ${index === active ? "font-semibold text-[var(--white-accent)]" : "text-[#14161f]/55"}`}
            style={{ left: `${pos(index)}%` }}
          >
            {formatClock(stop.at)}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * One evening in Daylight. The stage pins while the section scrolls by; the hour moves with the scroll
 * (the page's sky behind the white is left as it was), and the window cuts (a short fade) to the next capture as each hour is reached.
 * The captures differ in layout, so they are never held half-blended.
 */
export function Evening() {
  const sun = useSun();
  const section = useRef<HTMLElement>(null);
  const progress = useScrollProgress(section);
  const place = placeAt(progress);
  const active = Math.round(place);
  const clock = between(
    STOPS.map((stop) => stop.at),
    place,
  );
  const skyMinutes = useMemo(() => STOPS.map((stop) => toToday(stop.at, sun)), [sun]);
  // The section sits on white, so it leaves the page's sky alone (it stays at the hour before). Only the
  // accent on the white, the axis marker and the hour, follows the evening, set on the section itself.
  useSectionSky(section, null);
  const theme = useSkyTime((state) => state.theme);
  const minutes = between(skyMinutes, place);
  const accent = theme === "sky" ? skyAt(minutes, true, sun, "classic").accent : themeColors(SCENES[theme], sceneLight(minutes, sun)).accent;

  useStopSnap(section);

  const jump = (index: number) => {
    const element = section.current;
    if (!element) return;
    const top = element.getBoundingClientRect().top + window.scrollY;
    const travel = element.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (travel * index) / (STOPS.length - 1), behavior: isReducedMotion() ? "auto" : "smooth" });
  };

  const phase = skyAt(skyMinutes[active]!, true, sun, "classic").phase;

  return (
    <section ref={section} id="evening" aria-labelledby="evening-h" className="on-white relative isolate h-[380vh]" style={{ "--sky-accent": accent } as React.CSSProperties}>
      <div className="sticky top-0 grid h-[100svh] grid-cols-[6rem_1fr] gap-x-[clamp(20px,4vw,64px)] py-[max(72px,9svh)] max-md:grid-cols-1">
        <Axis clock={clock} active={active} onJump={jump} className="max-md:hidden" />
        <div className="flex min-h-0 flex-col gap-7 max-md:justify-center">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
            <h2 id="evening-h" className="font-display text-[clamp(34px,4vw,56px)] leading-[1] font-semibold tracking-[-0.035em] text-balance text-[#14161f]">
              From golden hour to night
            </h2>
            <p className="max-w-[36rem] text-[17px] leading-[1.5] text-pretty text-[#14161f]/80" aria-live="polite">
              <span className="font-semibold text-[var(--white-accent)] tabular-nums">{formatClock(STOPS[active]!.at)}</span>
              <span className="mx-2 text-[#14161f]/35">·</span>
              {phase}. {STOPS[active]!.line}
            </p>
          </div>
          <div className="min-h-0 flex-1 max-md:flex-none">
            <div className="relative mx-auto max-h-full max-w-full" style={{ width: "min(100%, calc((100svh - 260px) * 1.6))" }}>
              {STOPS.map((stop, index) => (
                <AppShot
                  key={stop.shot}
                  name={stop.shot}
                  alt={index === active ? stop.alt : ""}
                  eager={index === 0}
                  sizes="(min-width: 1024px) 70vw, 100vw"
                  className={`app-shot-light transition-opacity duration-500 ease-out ${index === 0 ? "relative" : "absolute inset-0"}`}
                  style={{ opacity: index <= active ? 1 : 0 }}
                />
              ))}
            </div>
          </div>
          <AxisRow place={place} active={active} onJump={jump} className="md:hidden" />
        </div>
      </div>
    </section>
  );
}
