import { useEffect, useId, useRef, useState } from "react";
import { isReducedMotion } from "@/lib/motion";
import { coverOf, formatTime, type Song } from "@/lib/records";

/*
 * The app's turntable (daylight-2 components/music/Turntable.tsx), drawn the same way for the site.
 * Geometry is in % of the stage's width (cqw): the record's centre (52, 50), radius 44. The arm stands at the
 * record's left, at (6, 20), and hangs down the record's left side, clear of the sleeve on the right: its stylus
 * on the outer groove at 0deg (lower left of the record), lifted clear to the left at REST_DEG, swinging in
 * toward the label by up to SWEEP_DEG through a song. Arm angles count inward, which on screen is
 * anticlockwise (ARM_DIR).
 */
const PIVOT = { x: 6, y: 20 };
const ARM_DIR = -1;
const REST_DEG = -14;
const SWEEP_DEG = 19;
const ARM_BASE_DEG = 68.2;
/** The headshell bends out to the left of the tube as the arm hangs down, its finger lift pointing right. */
const HEAD_DEG = 22;
const TIP = { x: 60 + 9 * Math.cos((HEAD_DEG * Math.PI) / 180), y: 9 * Math.sin((HEAD_DEG * Math.PI) / 180) };
/** Let go of the arm outside this (off the record's edge) and it goes back to its rest (pause); inside, it plays. */
const LIFT_DEG = -5;
/** 33 1/3 rpm, in degrees a second. */
const SPIN_DEG_PER_S = 200;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Turns the record like a real platter: up to speed in about a second, a slower coast to a stop. */
function useSpin(playing: boolean) {
  const discRef = useRef<HTMLDivElement>(null);
  const state = useRef({ angle: 0, speed: 0, frame: 0, last: 0, playing });
  state.current.playing = playing;

  useEffect(() => {
    const s = state.current;
    if (s.frame) return;
    const step = (time: number) => {
      const dt = s.last ? Math.min(0.05, (time - s.last) / 1000) : 0;
      s.last = time;
      const target = s.playing && !isReducedMotion() ? SPIN_DEG_PER_S : 0;
      const tau = target > s.speed ? 0.32 : 0.55;
      s.speed += (target - s.speed) * (1 - Math.exp(-dt / tau));
      if (target === 0 && s.speed < 1) s.speed = 0;
      s.angle = (s.angle + s.speed * dt) % 360;
      if (discRef.current) discRef.current.style.rotate = `${s.angle}deg`;
      if (s.speed === 0 && !s.playing) {
        s.frame = 0;
        s.last = 0;
        return;
      }
      s.frame = requestAnimationFrame(step);
    };
    s.frame = requestAnimationFrame(step);
  }, [playing]);

  useEffect(() => {
    const s = state.current;
    return () => {
      cancelAnimationFrame(s.frame);
      s.frame = 0;
      s.last = 0;
    };
  }, []);
  return discRef;
}

interface Sleeve {
  id: number;
  song: Song;
  phase: "in" | "out" | "still";
}
let nextSleeveId = 1;

/** The sleeves: one, or for a moment after a change the old one leaving and the new one arriving. */
function useSleeves(song: Song) {
  const [sleeves, setSleeves] = useState<Sleeve[]>(() => [{ id: 0, song, phase: "still" }]);
  const shown = useRef(song.slug);
  useEffect(() => {
    if (shown.current === song.slug) return;
    shown.current = song.slug;
    setSleeves((list) => [...list.map((item) => ({ ...item, phase: "out" as const })), { id: nextSleeveId++, song, phase: "in" }]);
  }, [song]);
  return [sleeves, setSleeves] as const;
}

/**
 * The record's sleeve, the cover, standing beside the turntable. When the song changes the old sleeve is
 * pulled away and the new one slides in.
 */
export function RecordSleeve({ song }: { song: Song }) {
  const [sleeves, setSleeves] = useSleeves(song);
  return (
    <div className="relative aspect-square w-full [container-type:inline-size]">
      {sleeves.map((sleeve) => (
        <div
          key={sleeve.id}
          className={`absolute inset-0 overflow-hidden rounded-[8px] shadow-[0_30px_60px_-24px_rgb(0_0_0/0.7),0_8px_20px_-10px_rgb(0_0_0/0.45)] ${
            sleeve.phase === "out" ? "sleeve-out" : sleeve.phase === "in" ? "sleeve-in" : ""
          }`}
          onAnimationEnd={(event) => {
            if (event.target !== event.currentTarget) return;
            setSleeves((list) =>
              sleeve.phase === "out"
                ? list.filter((item) => item.id !== sleeve.id)
                : list.map((item) => (item.id === sleeve.id ? { ...item, phase: "still" } : item)),
            );
          }}
        >
          <img src={coverOf(sleeve.song)} alt={`Cover of ${sleeve.song.title}`} width={720} height={720} className="size-full object-cover" draggable={false} />
        </div>
      ))}
    </div>
  );
}

const BARS = [0.9, 0.35, 0.35, 1.2, 0.35, 0.8, 0.35, 0.35, 1.2, 0.6, 0.35, 0.9, 0.35, 0.35, 1, 0.35];

/** The label, printed in the cover's colour: rim type, a small barcode, the song on a diagonal, the spindle. */
function RecordLabel({ song }: { song: Song }) {
  const id = useId().replace(/:/g, "");
  const ring = `label-ring-${id}`;
  const ringFromBottom = `label-ring-b-${id}`;
  const spindle = `label-spindle-${id}`;
  const arc = (text: string, offset: string, path = ring) => (
    <text fontSize={3.5} letterSpacing={0.25} fill="currentColor" fillOpacity={0.62}>
      <textPath href={`#${path}`} startOffset={offset} textAnchor="middle">
        {text}
      </textPath>
    </text>
  );
  let x = 0;
  return (
    <div
      className="absolute inset-[28.5%] overflow-hidden rounded-full text-[#f6f7fb] shadow-[inset_0_0_0_0.4cqw_rgb(0_0_0/0.14)] transition-[background-color] duration-700"
      style={{ backgroundColor: song.label }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <path id={ring} d="M 9.5 50 A 40.5 40.5 0 1 1 90.5 50 A 40.5 40.5 0 1 1 9.5 50" fill="none" />
          <path id={ringFromBottom} d="M 50 90.5 A 40.5 40.5 0 1 1 50 9.5 A 40.5 40.5 0 1 1 50 90.5" fill="none" />
          <radialGradient id={spindle} cx="0.38" cy="0.35" r="0.75">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.55" stopColor="#c9ccd4" />
            <stop offset="1" stopColor="#7d818c" />
          </radialGradient>
        </defs>
        <circle cx={50} cy={50} r={46.5} fill="none" stroke="currentColor" strokeOpacity={0.55} strokeWidth={0.7} />
        <g transform="rotate(50 50 50)">
          {arc(song.album, "25%")}
          {arc("33 1/3 RPM · Stereo", "50%")}
          {arc("Pressed by Daylight, Bangkok", "75%")}
          {arc("Side A", "25%", ringFromBottom)}
        </g>
        <g transform="rotate(50 50 50) translate(41.2 70)" fill="currentColor" fillOpacity={0.6}>
          {BARS.map((width, index) => {
            const bar = <rect key={index} x={x} y={0} width={width} height={5.5} />;
            x += width + 0.45;
            return bar;
          })}
          <text x={0} y={-1.4} fontSize={2.4} letterSpacing={0.5} fontWeight={600}>
            DAYLIGHT
          </text>
        </g>
        <circle cx={50} cy={50} r={8} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={0.5} />
        <circle cx={50} cy={50} r={2.6} fill={`url(#${spindle})`} stroke="rgb(0 0 0 / 0.45)" strokeWidth={0.35} />
      </svg>
      <div className="absolute inset-[17%] flex rotate-[50deg] flex-col items-center text-center">
        <div className="flex flex-1 items-end justify-center pb-[9%]">
          <p className="line-clamp-2 font-display text-[clamp(11px,3.6cqw,24px)] leading-[1.05] font-semibold tracking-[-0.01em]">{song.title}</p>
        </div>
        <div className="flex flex-1 items-start justify-center pt-[9%]">
          <p className="line-clamp-2 text-[clamp(7px,1.9cqw,13px)] leading-tight font-medium tracking-[0.14em] uppercase opacity-85">{song.artist}</p>
        </div>
      </div>
    </div>
  );
}

/**
 * The turntable: the record turning while the song plays, and the tonearm, which
 * can be moved by hand (onto the record to play from that point, back to its rest to pause), as in the app.
 */
export function RecordPlayer({
  song,
  playing,
  progress,
  onNeedle,
}: {
  song: Song;
  playing: boolean;
  progress: number;
  onNeedle: (progress: number | null) => void;
}) {
  const discRef = useSpin(playing);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragDeg, setDragDeg] = useState<number | null>(null);

  const armDeg = dragDeg ?? (playing ? clamp(progress, 0, 1) * SWEEP_DEG : REST_DEG);
  const lifted = dragDeg !== null || !playing;

  const degAt = (event: React.PointerEvent) => {
    const box = svgRef.current!.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.width) * 100;
    const deg = ARM_DIR * ((Math.atan2(y - PIVOT.y, x - PIVOT.x) * 180) / Math.PI - ARM_BASE_DEG);
    return clamp(deg, REST_DEG - 4, SWEEP_DEG + 1);
  };
  const overRecord = dragDeg !== null && dragDeg > LIFT_DEG;
  const dragProgress = dragDeg !== null ? clamp(dragDeg / SWEEP_DEG, 0, 0.98) : 0;
  const turn = ((ARM_DIR * armDeg + ARM_BASE_DEG) * Math.PI) / 180;
  const tip = { x: PIVOT.x + TIP.x * Math.cos(turn) - TIP.y * Math.sin(turn), y: PIVOT.y + TIP.x * Math.sin(turn) + TIP.y * Math.cos(turn) };

  return (
    <div className="w-full [container-type:inline-size]">
      <div className="relative h-[100cqw]">
        <div className="vinyl-shadow absolute top-[6cqw] left-[8cqw] size-[88cqw]">
          <div ref={discRef} className="vinyl absolute inset-0 [will-change:rotate]">
            <div
              className="absolute inset-[25.5%] rounded-full bg-[#0d0e12] shadow-[inset_0_0_0_0.25cqw_rgb(255_255_255/0.05),0_0_0_0.3cqw_rgb(0_0_0/0.35)]"
              aria-hidden="true"
            />
            <RecordLabel song={song} />
          </div>
          <div className="vinyl-sheen pointer-events-none absolute inset-0" aria-hidden="true" />
        </div>

        <svg
          ref={svgRef}
          viewBox="0 0 100 100"
          className="pointer-events-none absolute top-0 left-0 size-[100cqw] overflow-visible transition-[filter] duration-[1200ms]"
          style={{ filter: lifted ? "drop-shadow(0 10px 7px rgb(0 0 0 / 0.4))" : "drop-shadow(0 4px 3px rgb(0 0 0 / 0.5))" }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="arm-tube" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8d929c" />
              <stop offset="0.3" stopColor="#ffffff" />
              <stop offset="0.6" stopColor="#c3c7cf" />
              <stop offset="1" stopColor="#6f7480" />
            </linearGradient>
            <linearGradient id="arm-head" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3a3c43" />
              <stop offset="0.45" stopColor="#1b1c21" />
              <stop offset="1" stopColor="#0d0e11" />
            </linearGradient>
            <radialGradient id="arm-base" cx="0.4" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#3a3c46" />
              <stop offset="1" stopColor="#121318" />
            </radialGradient>
          </defs>
          <circle cx={PIVOT.x} cy={PIVOT.y} r={5.4} fill="url(#arm-base)" stroke="rgb(255 255 255 / 0.12)" strokeWidth={0.3} />
          <g
            className={dragDeg === null ? "transition-transform duration-[1200ms] ease-[cubic-bezier(0.45,0,0.2,1)] motion-reduce:transition-none" : undefined}
            style={{ transform: `rotate(${ARM_DIR * armDeg}deg)`, transformOrigin: `${PIVOT.x}px ${PIVOT.y}px`, transformBox: "view-box" }}
          >
            <g transform={`translate(${PIVOT.x} ${PIVOT.y}) rotate(${ARM_BASE_DEG})`}>
              <rect x={-12} y={-3} width={7.5} height={6} rx={1.2} fill="#17181e" stroke="rgb(255 255 255 / 0.14)" strokeWidth={0.3} />
              <rect x={-4.5} y={-0.85} width={65} height={1.7} rx={0.85} fill="url(#arm-tube)" />
              <g transform={`rotate(${HEAD_DEG} 60 0)`}>
                {/* The headshell, as on a real deck: one black piece, a sleeve over the end of the tube (drawn along
                  the tube, so turned back) and the shell bent off it, with the stylus under its front at (69, 0). */}
                <rect transform={`rotate(${-HEAD_DEG} 60 0)`} x={53.5} y={-1.5} width={8} height={3} rx={1.05} fill="url(#arm-head)" />
                <rect x={59.2} y={-1.9} width={11.3} height={3.8} rx={0.95} fill="url(#arm-head)" />
              </g>
              <circle cx={0} cy={0} r={2.6} fill="#d9dce4" stroke="rgb(0 0 0 / 0.35)" strokeWidth={0.3} />
              <rect
                x={4}
                y={-4}
                width={68}
                height={10}
                fill="transparent"
                style={{ pointerEvents: "all", cursor: dragDeg === null ? "grab" : "grabbing", touchAction: "none" }}
                onPointerDown={(event) => {
                  try {
                    event.currentTarget.setPointerCapture(event.pointerId);
                  } catch {
                    // Without capture the drag still works while the pointer stays on the arm.
                  }
                  setDragDeg(degAt(event));
                }}
                onPointerMove={(event) => {
                  if (dragDeg !== null) setDragDeg(degAt(event));
                }}
                onPointerUp={(event) => {
                  if (dragDeg === null) return;
                  const deg = degAt(event);
                  setDragDeg(null);
                  onNeedle(deg <= LIFT_DEG ? null : clamp(deg / SWEEP_DEG, 0, 0.98));
                }}
                onPointerCancel={() => setDragDeg(null)}
              >
                <title>Move the needle: onto the record to play from there, back to its rest to pause</title>
              </rect>
            </g>
          </g>
        </svg>

        {overRecord && (
          <span
            className="glass-strong pointer-events-none absolute z-10 -translate-x-1/2 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums"
            style={{ left: `${tip.x}cqw`, top: `calc(${tip.y}cqw + 14px)` }}
          >
            {formatTime(dragProgress * song.durationMs)}
          </span>
        )}
      </div>
    </div>
  );
}
