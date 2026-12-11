import { useCallback, useEffect, useRef, useState } from "react";

/** A record on the site's turntable: one of three made-up songs, so no real listening ever shows. */
export interface Song {
  slug: string;
  title: string;
  artist: string;
  album: string;
  /** The label's paper: the cover's colour, as the app picks it for a pressing. */
  label: string;
  /** The cover's colour lightened for the sky, as the app's "Album colour in the sky" does it. */
  accent: string;
  durationMs: number;
}

export const SONGS: Song[] = [
  { slug: "rooftop-at-1710", title: "Rooftop at 17:10", artist: "Daylight Sessions", album: "Golden Hour", label: "#3e3679", accent: "#9a90df", durationMs: 214_000 },
  { slug: "night-market", title: "Night Market", artist: "Daylight Sessions", album: "Golden Hour", label: "#3b1f57", accent: "#c790df", durationMs: 236_000 },
  { slug: "slow-commute", title: "Slow Commute", artist: "Daylight Sessions", album: "Golden Hour", label: "#17475a", accent: "#90cedf", durationMs: 187_000 },
];

export const coverOf = (song: Song) => `/covers/${song.slug}.webp`;

export function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * A silent record player: the song's clock runs while it plays, and at the end of a song the next one
 * goes on (round to the first after the last). Nothing is heard; the record, the arm and the controls
 * behave as they do in the app.
 */
export function useRecordPlayer() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const song = SONGS[index]!;
  const songRef = useRef(song);
  songRef.current = song;

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const step = now - last;
      last = now;
      setPosition((value) => value + step);
    }, 250);
    return () => window.clearInterval(id);
  }, [playing]);

  // The end of a song: the next one goes on.
  useEffect(() => {
    if (position < song.durationMs) return;
    setIndex((i) => (i + 1) % SONGS.length);
    setPosition(0);
  }, [position, song.durationMs]);

  const pick = useCallback((next: number) => {
    setIndex(((next % SONGS.length) + SONGS.length) % SONGS.length);
    setPosition(0);
    setPlaying(true);
  }, []);

  return {
    song,
    index,
    playing,
    position,
    progress: position / song.durationMs,
    play: () => setPlaying(true),
    pause: () => setPlaying(false),
    toggle: () => setPlaying((value) => !value),
    seek: (progress: number) => setPosition(Math.min(0.995, Math.max(0, progress)) * songRef.current.durationMs),
    pick,
    /** Back to the start of the song, or to the song before when it has only just begun (as players do). */
    previous: () => (position > 3000 ? setPosition(0) : pick(index - 1)),
    next: () => pick(index + 1),
  };
}
