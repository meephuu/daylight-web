import { useMemo, useRef, useState } from "react";
import { DownloadCta, Equalizer, RisingTitle } from "@/components/Site";
import { useSun } from "@/components/SkyBackground";
import { formatClock, type SunTimes } from "@/lib/sky";
import { useSectionSky } from "@/lib/sectionSky";
import { OPENING_MINUTES, useSkyTime } from "@/lib/skyTime";
import { SCENES, type SceneId, type SiteTheme } from "@/lib/themes";

interface Track {
  side: "A" | "B";
  number: string;
  title: string;
  line: string;
  /** Side A: an hour of the sky. */
  at?: number;
  /** Side B: a scene theme that takes the sky's place behind the whole page. */
  scene?: SceneId;
}

/**
 * The day as a record. Side A: four hours of Bangkok's sky (today's real sun), each with the part of
 * Daylight for it. Side B: two of the app's scene themes, which swap the sky for a living scene.
 */
function tracksFor(sun: SunTimes): Track[] {
  return [
    { side: "A", number: "A1", title: "Sunrise", at: Math.round(sun.sunrise + 10), line: "Home: the whole day at a glance" },
    { side: "A", number: "A2", title: "Morning", at: OPENING_MINUTES, line: "Tasks, projects and the calendar" },
    { side: "A", number: "A3", title: "Midday", at: Math.round(sun.noon) + 2, line: "Habits, training and money" },
    { side: "A", number: "A4", title: "Night", at: 22 * 60 + 40, line: "Idle mode: a quiet clock under the stars" },
    { side: "B", number: "B1", title: SCENES.jelly.name, scene: "jelly", line: SCENES.jelly.note },
    { side: "B", number: "B2", title: SCENES.koi.name, scene: "koi", line: SCENES.koi.note },
  ];
}

const isActive = (track: Track, minutes: number, theme: SiteTheme) =>
  track.scene ? theme === track.scene : theme === "sky" && track.at === minutes;

function TrackRow({ track, active, onPick }: { track: Track; active: boolean; onPick: () => void }) {
  return (
    <li data-track={track.number}>
      <button
        type="button"
        role="radio"
        aria-checked={active}
        tabIndex={active ? 0 : -1}
        onClick={onPick}
        className={`group grid min-h-[60px] w-full grid-cols-[2rem_3.4rem_1fr_1.25rem] items-center gap-3 rounded-[16px] px-3 py-2.5 text-left transition-[background-color,box-shadow] duration-200 ${
          active
            ? "bg-[color-mix(in_srgb,var(--sky-accent)_18%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--sky-accent)_45%,transparent)]"
            : "hover:bg-white/[0.07]"
        }`}
      >
        <span className={`text-[13px] tabular-nums ${active ? "text-[var(--sky-accent)]" : "text-ink/60"}`}>{track.number}</span>
        {track.scene ? (
          <img
            src={`/themes/${track.scene}/thumb.webp`}
            alt=""
            width={54}
            height={34}
            className="h-[34px] w-[54px] rounded-[7px] object-cover shadow-[0_0_0_1px_rgb(255_255_255/0.16)]"
          />
        ) : (
          <span className={`text-[14px] tabular-nums ${active ? "font-semibold text-[var(--sky-accent)]" : "text-ink/80"}`}>{formatClock(track.at!)}</span>
        )}
        <span className="min-w-0 pl-2">
          <span className="block text-[15px] font-medium">{track.title}</span>
          <span className="block truncate text-[13px] text-ink/75">{track.line}</span>
        </span>
        {active ? (
          <Equalizer playing />
        ) : (
          <span className="size-2 justify-self-center rounded-full border-[1.5px] border-white/40 transition-colors duration-150 group-hover:border-white/80" aria-hidden="true" />
        )}
      </button>
    </li>
  );
}

function Tracklist({
  tracks,
  minutes,
  theme,
  onPick,
}: {
  tracks: Track[];
  minutes: number;
  theme: SiteTheme;
  onPick: (track: Track) => void;
}) {
  // Arrow keys move the choice, as in any radio group.
  const onKey = (event: React.KeyboardEvent) => {
    const index = Math.max(0, tracks.findIndex((track) => isActive(track, minutes, theme)));
    const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = tracks[(index + step + tracks.length) % tracks.length]!;
    onPick(next);
    requestAnimationFrame(() => (document.querySelector(`[data-track="${next.number}"] button`) as HTMLElement | null)?.focus());
  };

  return (
    <div className="glass enter-settle rounded-[26px] p-5 sm:p-6">
      <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em]">A day over Bangkok</h2>
      <p className="mt-1 text-[13.5px] text-ink/75">Side A plays an hour of the sky. Side B swaps it for a theme.</p>
      <div role="radiogroup" aria-label="Hours of the sky and themes" onKeyDown={onKey}>
        {(["A", "B"] as const).map((side) => (
          <div key={side}>
            <p className="mt-5 mb-1.5 px-3 text-[12px] font-medium text-ink/60" aria-hidden="true">
              Side {side}
            </p>
            <ul className="flex flex-col gap-0.5">
              {tracks
                .filter((track) => track.side === side)
                .map((track) => (
                  <TrackRow key={track.number} track={track} active={isActive(track, minutes, theme)} onPick={() => onPick(track)} />
                ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Hero() {
  const sun = useSun();
  const tracks = useMemo(() => tracksFor(sun), [sun]);
  const [minutes, setMinutes] = useState(OPENING_MINUTES);
  const theme = useSkyTime((state) => state.theme);
  const setTheme = useSkyTime((state) => state.setTheme);
  const section = useRef<HTMLElement>(null);
  useSectionSky(section, minutes);

  // Side A brings the sky back at its hour; side B swaps the sky for a scene and keeps the hour's light.
  const pick = (track: Track) => {
    if (track.scene) {
      setTheme(track.scene);
      return;
    }
    setTheme("sky");
    setMinutes(track.at!);
  };

  return (
    <section ref={section} id="hero" aria-labelledby="hero-h" className="grid min-h-[calc(100svh-var(--header-h))] content-center gap-x-12 gap-y-10 py-10 lg:grid-cols-12">
      <div className="lg:col-span-7 lg:self-center">
        <RisingTitle
          id="hero-h"
          lines={["Good music", "comes with", "good work."]}
          className="font-display text-[clamp(52px,6.8vw,96px)] leading-[0.95] font-semibold tracking-[-0.04em] text-balance"
        />
        <p className="enter-up mt-7 max-w-[34rem] text-[clamp(17px,1.35vw,19px)] leading-[1.55] text-ink/90" style={{ "--i": 0 } as React.CSSProperties}>
          Daylight is a free desktop dashboard for Windows. Your tasks, calendar, focus timer and Spotify in one window, set
          against the sky over Bangkok right now.
        </p>
        <div className="mt-9">
          <DownloadCta index={1} />
        </div>
      </div>
      <div className="lg:col-span-5 lg:self-center">
        <Tracklist tracks={tracks} minutes={minutes} theme={theme} onPick={pick} />
      </div>
    </section>
  );
}
