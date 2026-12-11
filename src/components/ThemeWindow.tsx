import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { CloudSun, Droplets, Fish, Leaf, Palette, Snowflake, Sparkles, Trees, Waves, type LucideIcon } from "lucide-react";
import logo from "@/assets/logo.png";
import nightLogo from "@/assets/logo-night.png";
import { isReducedMotion } from "@/lib/motion";
import { skyAt, type SunTimes } from "@/lib/sky";
import { sceneLight, themeColors, type SceneTheme } from "@/lib/themes";

/** The icons a theme.json can name, as the app's Marketplace card shows them. */
const ICONS: Record<string, LucideIcon> = { fish: Fish, waves: Waves, snowflake: Snowflake, leaf: Leaf, sparkles: Sparkles, trees: Trees, droplets: Droplets };
export const themeIcon = (theme: SceneTheme | null): LucideIcon => (theme ? (ICONS[theme.icon] ?? Palette) : CloudSun);

/** The glass slabs and the ink on them. */
interface Glass {
  fill: string;
  edge: string;
  rim: string;
  ink: string;
  faint: string;
}

const SKY_GLASS: Glass = {
  fill: "rgb(12 16 44 / 0.4)",
  edge: "rgb(255 255 255 / 0.26)",
  rim: "rgb(255 255 255 / 0.09)",
  ink: "rgb(241 244 255 / 0.8)",
  faint: "rgb(241 244 255 / 0.3)",
};

function themeGlass(theme: SceneTheme): Glass {
  const glass = theme.glass;
  return {
    fill: glass["glass-fill"] ?? SKY_GLASS.fill,
    edge: glass["glass-edge"] ?? SKY_GLASS.edge,
    rim: glass["glass-rim"] ?? SKY_GLASS.rim,
    ink: `color-mix(in srgb, ${theme.ink} 80%, transparent)`,
    faint: `color-mix(in srgb, ${theme.ink} 30%, transparent)`,
  };
}

/** What a window looks like at a moment: its ground, glass, accent and whether it is night. */
interface Look {
  background: string;
  glass: Glass;
  accent: string;
  night: boolean;
  glow: { color: string; x: number; y: number; opacity: number } | null;
}

/** A theme's look at an hour: its picture, darkened for the night and warmed for the golden hour (as the app does). */
function themeLook(theme: SceneTheme, minutes: number, sun: SunTimes): Look {
  const light = sceneLight(minutes, sun);
  const colors = themeColors(theme, light);
  const shade = `rgb(4 18 26 / ${(0.62 * (1 - light.day)).toFixed(3)})`;
  const warmth = `rgb(255 140 50 / ${(0.1 * light.warm).toFixed(3)})`;
  return {
    background: `linear-gradient(${warmth}, ${warmth}), linear-gradient(${shade}, ${shade}), url("/themes/${theme.id}/preview.jpg") center / cover, ${colors.mid}`,
    glass: themeGlass(theme),
    accent: colors.accent,
    night: light.day < 0.5,
    glow: null,
  };
}

/** The built-in Sky at an hour: its gradient and its sun. */
function skyLook(minutes: number, sun: SunTimes): Look {
  const sky = skyAt(minutes, true, sun, "classic");
  return {
    background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.mid} 58%, ${sky.bottom} 100%)`,
    glass: SKY_GLASS,
    accent: sky.accent,
    night: sky.stars > 0.5,
    glow: { color: sky.glow, x: sky.glowX, y: sky.glowY, opacity: sky.glowOpacity },
  };
}

/**
 * A scene running live inside a window: the theme's own page in a sandboxed frame, told the hour's light
 * and whether to animate, and given the pointer while it is over the window (so the koi come to it).
 */
function LiveScene({ theme, minutes, sun, pointerArea }: { theme: SceneTheme; minutes: number; sun: SunTimes; pointerArea: React.RefObject<HTMLElement | null> }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const light = sceneLight(minutes, sun);
  const lightRef = useRef(light);
  lightRef.current = light;

  const post = (message: Record<string, unknown>) => frameRef.current?.contentWindow?.postMessage(message, "*");
  const sendAll = () => {
    post({ type: "light", ...lightRef.current });
    post({ type: "motion", reduce: isReducedMotion() });
  };
  /**
   * A scene that started before the window was laid out measured itself at 0 x 0 and gets no resize event
   * after. A one-pixel nudge to the frame's width makes it measure again. Done on "ready" and on load, as
   * the "ready" can come before this page listens.
   */
  const nudge = () => {
    const frame = frameRef.current;
    if (!frame) return;
    frame.style.width = "calc(100% + 1px)";
    requestAnimationFrame(() => requestAnimationFrame(() => frame.style.removeProperty("width")));
  };

  useEffect(() => {
    post({ type: "light", day: light.day, warm: light.warm });
  }, [light.day, light.warm]);

  useEffect(() => {
    const area = pointerArea.current;
    const onMessage = (event: MessageEvent) => {
      const frame = frameRef.current;
      if (!frame || event.source !== frame.contentWindow || (event.data as { type?: unknown } | null)?.type !== "ready") return;
      sendAll();
      nudge();
    };
    const onMove = (event: PointerEvent) => {
      const box = frameRef.current?.getBoundingClientRect();
      if (!box || event.pointerType === "touch") return;
      post({ type: "pointer", x: event.clientX - box.left, y: event.clientY - box.top });
    };
    const onLeave = () => post({ type: "leave" });
    window.addEventListener("message", onMessage);
    area?.addEventListener("pointermove", onMove, { passive: true });
    area?.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("message", onMessage);
      area?.removeEventListener("pointermove", onMove);
      area?.removeEventListener("pointerleave", onLeave);
    };
    // sendAll reads the latest light through lightRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointerArea]);

  return (
    <iframe
      ref={frameRef}
      key={theme.id}
      src={`/themes/${theme.id}/index.html`}
      title=""
      aria-hidden="true"
      tabIndex={-1}
      sandbox="allow-scripts"
      onLoad={() => {
        sendAll();
        window.setTimeout(nudge, 250);
      }}
      className="pointer-events-none absolute inset-0 size-full border-0"
    />
  );
}

/**
 * A small picture of Daylight in a theme at an hour, drawn like the app's Settings and Marketplace cards:
 * the theme's ground (its picture, its live scene, or the Sky's gradient and sun), the sidebar and two
 * panes of its glass with a few lines of its ink, and its accent on the lit details. It scales with its
 * width (every size is in cqw), so the same window serves a card and the hero.
 */
export function ThemeWindow({
  theme,
  minutes,
  sun,
  live = false,
  className = "",
  children,
}: {
  /** Null: the built-in Sky. */
  theme: SceneTheme | null;
  minutes: number;
  sun: SunTimes;
  /** Run the theme's scene in the window instead of showing its picture. */
  live?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const area = useRef<HTMLDivElement>(null);
  const look = theme ? themeLook(theme, minutes, sun) : skyLook(minutes, sun);
  const { glass, accent, night } = look;
  const slab: CSSProperties = {
    background: glass.fill,
    boxShadow: `inset 0 0.35cqw 0 ${glass.edge}, inset 0 0 0 0.35cqw ${glass.rim}`,
    backdropFilter: "blur(6px) saturate(150%)",
  };
  const line = (width: string, color = glass.faint, height = "1.1cqw"): CSSProperties => ({ width, height, borderRadius: 99, background: color });
  const navRow = (lit: boolean, key: number) => (
    <span
      key={key}
      className="flex w-full shrink-0 items-center justify-center rounded-full"
      style={{
        height: "3.3cqw",
        ...(lit ? { background: "rgb(255 255 255 / 0.14)", boxShadow: `inset 0 0 0 0.35cqw color-mix(in srgb, ${accent} 45%, transparent)` } : {}),
      }}
    >
      <span className="rounded-[0.5cqw]" style={{ width: "1.5cqw", height: "1.5cqw", background: lit ? accent : glass.faint }} />
    </span>
  );

  return (
    <div ref={area} className={`[container-type:inline-size] ${className}`}>
      <div className="relative isolate aspect-[16/10] overflow-hidden rounded-[5cqw]" style={{ background: look.background }}>
        {theme && live && <LiveScene theme={theme} minutes={minutes} sun={sun} pointerArea={area} />}
        {look.glow && (
          <div
            className="absolute aspect-square w-[130%] rounded-full"
            style={{
              left: `${look.glow.x}%`,
              top: `${look.glow.y}%`,
              translate: "-50% -50%",
              opacity: look.glow.opacity,
              background: `radial-gradient(circle, ${look.glow.color} 0%, color-mix(in srgb, ${look.glow.color} 35%, transparent) 30%, transparent 68%)`,
            }}
          />
        )}
        <div className="pointer-events-none absolute inset-0 grid grid-cols-[7%_minmax(0,1fr)]" style={{ gap: "2.6cqw", padding: "2.6cqw" }}>
          <div className="flex flex-col items-center rounded-full" style={{ ...slab, gap: "1.5cqw", padding: "1.8cqw 0.7cqw" }}>
            <img
              src={night ? nightLogo : logo}
              alt=""
              className="shrink-0 rounded-full"
              style={{ width: "2.9cqw", height: "2.9cqw", marginBottom: "1.1cqw" }}
            />
            {[0, 1, 2, 3, 4].map((i) => navRow(i === 0, i))}
            <span className="mt-auto shrink-0" style={{ width: "70%", height: "0.35cqw", marginBottom: "0.7cqw", background: glass.faint }} />
            {[0, 1, 2].map((i) => navRow(false, i))}
          </div>
          <div className="flex min-w-0 flex-col" style={{ gap: "2.6cqw" }}>
            <div className="flex flex-col" style={{ gap: "1.8cqw", padding: "1.5cqw 0 0 0.7cqw" }}>
              <span style={line("46%", "rgb(255 255 255 / 0.92)", "2.6cqw")} />
              <span style={line("26%", "rgb(255 255 255 / 0.45)")} />
            </div>
            <div className="grid min-h-0 flex-1 grid-cols-[5fr_4fr]" style={{ gap: "2.6cqw" }}>
              <div className="flex flex-col rounded-[3cqw]" style={{ ...slab, gap: "9%", padding: "9%" }}>
                <span style={line("52%", glass.ink)} />
                {[0, 1, 2].map((i) => (
                  <span key={i} className="flex items-center" style={{ gap: "7%" }}>
                    <span
                      className="shrink-0 rounded-full"
                      style={{ width: "2.2cqw", height: "2.2cqw", ...(i === 0 ? { background: accent } : { boxShadow: `inset 0 0 0 0.35cqw ${glass.faint}` }) }}
                    />
                    <span style={line(i === 1 ? "58%" : "74%")} />
                  </span>
                ))}
              </div>
              <div className="flex flex-col rounded-[3cqw]" style={{ ...slab, gap: "10%", padding: "10%" }}>
                <span style={line("60%", glass.ink)} />
                <span className="relative w-full overflow-hidden rounded-full" style={{ height: "1.5cqw", background: glass.faint }}>
                  <span className="absolute inset-y-0 left-0 w-[64%] rounded-full" style={{ background: accent }} />
                </span>
                <span style={line("80%")} />
                <span style={line("50%")} />
              </div>
            </div>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

/** A theme's accent at an hour (the Sky's for null), for the outline of a chosen card. */
export function accentOf(theme: SceneTheme | null, minutes: number, sun: SunTimes): string {
  return theme ? themeColors(theme, sceneLight(minutes, sun)).accent : skyAt(minutes, true, sun, "classic").accent;
}
