import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { RecordPlayer, RecordSleeve } from "@/components/RecordPlayer";
import { Equalizer } from "@/components/Site";
import { useSun } from "@/components/SkyBackground";
import { hm, toToday } from "@/lib/captures";
import { useRecordPlayer } from "@/lib/records";
import { useSectionSky } from "@/lib/sectionSky";

const POINTS = [
  { title: "Works with the Spotify app", line: "Play, pause and skip whatever Spotify plays on your PC. No sign-in needed." },
  { title: "Album colour in the sky", line: "The window takes the colour of the cover that's playing, as this page does." },
  { title: "What you listened to", line: "Time listened, top songs and top artists, by week or month." },
];

/** Once the section is well in view, the glass panes on the left slide in, one after another. */
function useShown(ref: React.RefObject<HTMLElement | null>) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setShown(true);
        observer.disconnect();
      },
      { threshold: 0.25 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return shown;
}

/** Under the cover: the song, and the buttons to pause it or change it (which also change the sleeve). */
function SongControls({ player }: { player: ReturnType<typeof useRecordPlayer> }) {
  const { song, playing } = player;
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2.5 font-display text-[18px] font-semibold tracking-[-0.015em]">
          <span className="truncate">{song.title}</span>
          <Equalizer playing={playing} />
        </p>
        <p className="truncate text-[13.5px] text-ink/75">{song.artist}</p>
      </div>
      <button type="button" onClick={player.previous} aria-label="Previous song" className="player-button grid size-10 place-items-center rounded-full">
        <SkipBack className="size-4" fill="currentColor" aria-hidden="true" />
      </button>
      <button type="button" onClick={player.toggle} aria-label={playing ? "Pause" : "Play"} className="btn btn-lit size-11 rounded-full p-0">
        {playing ? <Pause className="size-[18px]" fill="currentColor" aria-hidden="true" /> : <Play className="ml-0.5 size-[18px]" fill="currentColor" aria-hidden="true" />}
      </button>
      <button type="button" onClick={player.next} aria-label="Next song" className="player-button grid size-10 place-items-center rounded-full">
        <SkipForward className="size-4" fill="currentColor" aria-hidden="true" />
      </button>
    </div>
  );
}

export function Music() {
  const sun = useSun();
  const section = useRef<HTMLElement>(null);
  const minutes = useMemo(() => toToday(hm(17, 10), sun), [sun]);
  const player = useRecordPlayer();
  const current = useSectionSky(section, minutes, player.song.accent);
  const shown = useShown(section);

  // The record goes on the first time the section comes round, so it is already turning.
  const started = useRef(false);
  const { play } = player;
  useEffect(() => {
    if (!current || started.current) return;
    started.current = true;
    play();
  }, [current, play]);

  return (
    <section
      ref={section}
      id="music"
      aria-labelledby="music-h"
      data-shown={shown ? "" : undefined}
      className="flex min-h-[100svh] flex-col justify-center gap-10 py-32 lg:py-44"
    >
      <div className="grid gap-x-12 gap-y-4 lg:grid-cols-12 lg:items-end">
        <h2 id="music-h" className="font-display text-[clamp(36px,4.2vw,60px)] leading-[1] font-semibold tracking-[-0.035em] text-balance lg:col-span-7">
          Your Spotify, on a record
        </h2>
        <p className="max-w-[34rem] text-[17px] leading-[1.55] text-ink/85 lg:col-span-5">
          The song that's playing turns on a turntable, with its sleeve beside it. Try it: drag the arm onto the record, or lift it off to pause.
        </p>
      </div>
      {/* Three panes down the left; the turntable in the middle, its record just over the edge of the sleeve on the right. */}
      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-12 lg:items-center">
        <ul className="flex flex-col gap-4 max-lg:order-last max-lg:sm:grid max-lg:sm:grid-cols-3 lg:col-span-3">
          {POINTS.map((point, index) => (
            <li key={point.title} className="glass pane-in rounded-[22px] p-5 lg:p-6" style={{ "--i": index } as React.CSSProperties}>
              <p className="font-display text-[16px] font-semibold tracking-[-0.015em]">{point.title}</p>
              <p className="mt-1.5 text-[14px] leading-[1.5] text-ink/80">{point.line}</p>
            </li>
          ))}
        </ul>
        <div className="flex flex-col items-center gap-8 sm:flex-row sm:gap-0 lg:col-span-9">
          <div className="relative z-10 w-full max-w-[min(100%,calc(100svh-300px),580px)] sm:min-w-0 sm:flex-[5]">
            <RecordPlayer
              song={player.song}
              playing={player.playing}
              progress={player.progress}
              onNeedle={(at) => {
                if (at === null) player.pause();
                else {
                  player.seek(at);
                  player.play();
                }
              }}
            />
          </div>
          <div className="relative w-full max-w-[min(100%,calc(100svh-340px),460px)] max-sm:max-w-[320px] sm:-ml-[6%] sm:min-w-0 sm:flex-[4]">
            <RecordSleeve song={player.song} />
            <div className="mt-5 sm:absolute sm:inset-x-0 sm:top-full">
              <SongControls player={player} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
