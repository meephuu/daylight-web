import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ArrowUpRight, Check, Plus, Search } from "lucide-react";
import { PageScrollbar } from "@/components/PageScrollbar";
import { RisingTitle, SiteNav } from "@/components/Site";
import { SkyBackground, useSkyMinutes, useSun } from "@/components/SkyBackground";
import { ThemeWindow, accentOf, themeIcon } from "@/components/ThemeWindow";
import { hm, toToday } from "@/lib/captures";
import { useSectionSky } from "@/lib/sectionSky";
import { OPENING_MINUTES, usePageTheme, useSkyTime } from "@/lib/skyTime";
import { SCENE_IDS, SCENES, type SceneId, type SiteTheme } from "@/lib/themes";
import { Footer } from "@/sections/Closing";

/**
 * The themes in the hero's row: the scenes without the two glass ones (they are in All themes), Jelly
 * first. The first is the one the hero window opens on.
 */
const HERO_IDS: SceneId[] = ["jelly", ...SCENE_IDS.filter((id) => id !== "jelly" && id !== "reeded-glass" && id !== "rose-gold-glass")];

const THEMES_REPO = "https://github.com/meephuu/daylight-themes#readme";
const SKY_NOTE = "The live sky over Bangkok, built in";

/** The hero: the chosen theme running live in a Daylight window, every theme to pick from under it. */
function Hero() {
  const sun = useSun();
  const minutes = useSkyMinutes();
  const section = useRef<HTMLElement>(null);
  useSectionSky(section, OPENING_MINUTES);
  const theme = useSkyTime((state) => state.theme);
  const setTheme = useSkyTime((state) => state.setTheme);
  const [pick, setPick] = useState<SceneId>(theme !== "sky" && HERO_IDS.includes(theme) ? theme : HERO_IDS[0]!);
  const picked = SCENES[pick];
  const on = theme === pick;
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (event: KeyboardEvent, index: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + HERO_IDS.length) % HERO_IDS.length;
    setPick(HERO_IDS[next]!);
    thumbs.current[next]?.focus();
  };

  return (
    <section
      ref={section}
      id="top"
      aria-labelledby="market-h"
      className="grid min-h-[calc(100svh-var(--header-h))] content-center gap-x-12 gap-y-12 py-12 lg:grid-cols-12 lg:items-center"
    >
      <div className="lg:col-span-6 xl:col-span-5">
        <p className="enter-up text-[14px] font-semibold text-[var(--sky-accent)]" style={{ "--i": 0 } as React.CSSProperties}>
          Theme marketplace
        </p>
        <RisingTitle
          id="market-h"
          lines={["Living", "themes for", "Daylight."]}
          className="mt-4 font-display text-[clamp(48px,5.6vw,84px)] leading-[0.95] font-semibold tracking-[-0.04em]"
        />
        <p className="enter-up mt-7 max-w-[32rem] text-[clamp(17px,1.3vw,19px)] leading-[1.55] text-ink/90" style={{ "--i": 1 } as React.CSSProperties}>
          A theme swaps the sky behind Daylight's glass for a scene that moves: koi under lily pads, snow on a lake village,
          jellyfish that glow with your music. Each one keeps Bangkok's hours, darkening at dusk with the real sun.
        </p>
        <p className="enter-up mt-5 text-[13.5px] text-ink/80" style={{ "--i": 2 } as React.CSSProperties}>
          {SCENE_IDS.length} themes · Free · Added from Settings in one click
        </p>
        <div className="enter-up mt-9 flex flex-wrap items-center gap-3" style={{ "--i": 3 } as React.CSSProperties}>
          {on ? (
            <button type="button" className="btn btn-lit px-7 py-3.5 text-[16px]" onClick={() => setTheme("sky")}>
              Back to the sky
            </button>
          ) : (
            <button type="button" className="btn btn-lit px-7 py-3.5 text-[16px]" onClick={() => setTheme(pick)}>
              Try {picked.name} on this page
            </button>
          )}
          <a className="btn btn-ghost px-6 py-3.5 text-[16px]" href="#all">
            See all themes
          </a>
        </div>
      </div>

      <div className="enter-settle flex flex-col gap-4 lg:col-span-6 xl:col-span-7">
        <ThemeWindow theme={picked} minutes={minutes} sun={sun} live className="market-shadow" />
        <div role="radiogroup" aria-label="Theme to preview" className="grid grid-cols-[repeat(auto-fit,minmax(72px,1fr))] gap-2 sm:gap-3">
          {HERO_IDS.map((id, index) => {
            const chosen = id === pick;
            return (
              <button
                key={id}
                ref={(node) => {
                  thumbs.current[index] = node;
                }}
                type="button"
                role="radio"
                aria-checked={chosen}
                aria-label={SCENES[id].name}
                title={SCENES[id].name}
                tabIndex={chosen ? 0 : -1}
                onClick={() => setPick(id)}
                onKeyDown={(event) => onKey(event, index)}
                className={`market-thumb h-12 overflow-hidden rounded-[10px] bg-cover bg-center outline-2 outline-offset-2 sm:h-14 xl:h-[60px] ${
                  chosen ? "outline-[var(--sky-accent)]" : "outline-transparent"
                }`}
                style={{ backgroundImage: `url("/themes/${id}/preview.jpg")` }}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Every theme as the app's cards show them, at the page's hour. Picking one puts it behind the whole page. */
function AllThemes() {
  const sun = useSun();
  const minutes = useSkyMinutes();
  const section = useRef<HTMLElement>(null);
  // On white, so the page's sky is left as it is.
  useSectionSky(section, null);
  const theme = useSkyTime((state) => state.theme);
  const setTheme = useSkyTime((state) => state.setTheme);
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  const options = (([...SCENE_IDS, "sky"] as SiteTheme[]).filter((id) => {
    if (!words) return true;
    const text = id === "sky" ? `Sky ${SKY_NOTE}` : `${SCENES[id].name} ${SCENES[id].note}`;
    return text.toLowerCase().includes(words);
  }));
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  // The chosen card is the one Tab reaches; when the search hides it, the first card shown is.
  const tabbable = options.includes(theme) ? theme : options[0];

  const onKey = (event: KeyboardEvent, index: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + options.length) % options.length;
    setTheme(options[next]!);
    cards.current[next]?.focus();
  };

  return (
    <section ref={section} id="all" aria-labelledby="all-h" className="on-white relative isolate flex min-h-[100svh] flex-col gap-12 py-28 lg:py-36">
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-12 lg:items-end">
        <h2 id="all-h" className="font-display text-[clamp(36px,4.2vw,60px)] leading-[1] font-semibold tracking-[-0.035em] lg:col-span-7">
          All themes
        </h2>
        <label className="market-search relative block lg:col-span-5">
          <span className="sr-only">Search themes</span>
          <Search className="pointer-events-none absolute top-1/2 left-5 size-[18px] -translate-y-1/2 text-ink/50" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search themes"
            autoComplete="off"
            className="h-14 w-full rounded-full bg-black/[0.04] pr-5 pl-13 text-[16px] text-ink shadow-[inset_0_0_0_1px_rgb(20_22_31/0.12)] outline-none placeholder:text-ink/50"
          />
        </label>
      </div>
      {options.length === 0 && (
        <p className="text-[16px] text-ink/70" role="status">
          No theme matches “{query.trim()}” yet. New themes arrive here as they are made.
        </p>
      )}
      <div role="radiogroup" aria-labelledby="all-h" className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-4">
        {options.map((id, index) => {
          const scene = id === "sky" ? null : SCENES[id];
          const Icon = themeIcon(scene);
          const chosen = id === theme;
          return (
            <button
              key={id}
              ref={(node) => {
                cards.current[index] = node;
              }}
              type="button"
              role="radio"
              aria-checked={chosen}
              tabIndex={id === tabbable ? 0 : -1}
              onClick={() => setTheme(id)}
              onKeyDown={(event) => onKey(event, index)}
              className="market-card group flex min-w-0 flex-col gap-3 rounded-[22px] text-left"
              style={{ "--card-accent": accentOf(scene, minutes, sun) } as React.CSSProperties}
            >
              <ThemeWindow
                theme={scene}
                minutes={minutes}
                sun={sun}
                className={`market-card-window rounded-[14px] outline-2 outline-offset-[3px] ${chosen ? "outline-[var(--card-accent)]" : "outline-transparent"}`}
              />
              <span className="flex items-start gap-2 px-0.5">
                <span className="min-w-0 flex-1">
                  <span className={`flex items-center gap-1.5 text-[15px] ${chosen ? "font-semibold" : "font-medium"}`}>
                    <Icon className="size-4 shrink-0 text-ink/65" aria-hidden="true" />
                    <span className="truncate">{scene ? scene.name : "Sky"}</span>
                  </span>
                  <span className="mt-0.5 block text-[13px] leading-[1.45] text-ink/70">{scene ? scene.note : SKY_NOTE}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={`mt-px grid size-[18px] shrink-0 place-items-center rounded-full bg-[var(--card-accent)] text-[#0b1033] transition-[opacity,scale] duration-200 ${chosen ? "opacity-100" : "scale-75 opacity-0"}`}
                >
                  <Check className="size-3" strokeWidth={3} />
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** How a theme gets into the app: three steps, beside the Marketplace panel as the app draws it. */
function AddTheme() {
  const sun = useSun();
  const minutes = useSkyMinutes();
  const section = useRef<HTMLElement>(null);
  const hour = useMemo(() => toToday(hm(19, 41), sun), [sun]);
  useSectionSky(section, hour);
  const theme = useSkyTime((state) => state.theme);
  const setTheme = useSkyTime((state) => state.setTheme);
  const steps = [
    { title: "Open Settings, then Appearance", line: "The Theme row shows your themes as small windows, the same ones as on this page." },
    { title: "Choose More from Marketplace", line: "The panel lists every theme, read live from Daylight's theme repository." },
    { title: "Add the one you like", line: "It downloads, switches on at once and works offline from then on. Remove it from the same card." },
  ];
  const shown: SceneId[] = ["koi", "first-snow", "jelly"];

  return (
    <section ref={section} id="add" aria-labelledby="add-h" className="flex min-h-[100svh] flex-col justify-center py-28 lg:py-36">
      <div className="grid gap-x-12 gap-y-12 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <h2 id="add-h" className="font-display text-[clamp(36px,4.2vw,60px)] leading-[1] font-semibold tracking-[-0.035em]">
            Add a theme in Daylight
          </h2>
          <ol className="mt-10 flex flex-col gap-7">
            {steps.map((step, index) => (
              <li key={step.title} className="grid grid-cols-[2.5rem_1fr] gap-x-3">
                <span className="display-num text-[28px] leading-none text-[var(--sky-accent)] tabular-nums">{index + 1}</span>
                <div>
                  <p className="font-display text-[17px] font-semibold tracking-[-0.015em]">{step.title}</p>
                  <p className="mt-1.5 max-w-[30rem] text-[15px] leading-[1.5] text-ink/80">{step.line}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-10 max-w-[30rem] text-[15px] leading-[1.5] text-ink/80">
            New themes reach the Marketplace without an app update. Making your own takes a folder with a page and a
            theme.json.{" "}
            <a className="text-link inline-flex items-center gap-1 font-semibold text-ink" href={THEMES_REPO} target="_blank" rel="noreferrer">
              Read the theme format
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          </p>
        </div>

        <div className="glass-strong rounded-[26px] p-5 sm:p-6 lg:col-span-7" role="group" aria-labelledby="panel-h">
          <p id="panel-h" className="font-display text-[20px] font-semibold tracking-[-0.02em]">
            Marketplace
          </p>
          <p className="mt-1 text-[13.5px] text-ink/70">More themes for Daylight.</p>
          <ul className="mt-5 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-3">
            {shown.map((id, index) => {
              const scene = SCENES[id];
              const Icon = themeIcon(scene);
              const added = theme === id;
              return (
                <li key={id} className={`flex min-w-0 flex-col gap-2.5 ${index > 0 ? "max-sm:hidden" : ""}`}>
                  <ThemeWindow theme={scene} minutes={minutes} sun={sun} />
                  <span className="min-w-0 px-0.5">
                    <span className="flex items-center gap-1.5 text-[14px] font-medium">
                      <Icon className="size-4 shrink-0 text-ink/65" aria-hidden="true" />
                      <span className="truncate">{scene.name}</span>
                    </span>
                    <span className="mt-0.5 block min-h-[2.9em] text-[12.5px] leading-[1.45] text-ink/70">{scene.note}</span>
                  </span>
                  {added ? (
                    <span className="flex min-h-[44px] items-center gap-1.5 px-0.5 text-[13px] font-medium text-ink/75">
                      <span className="grid size-4 place-items-center rounded-full bg-[var(--sky-accent)] text-[#0b1033]">
                        <Check className="size-2.5" strokeWidth={3} aria-hidden="true" />
                      </span>
                      Added
                    </span>
                  ) : (
                    <button type="button" className="btn btn-lit self-start px-4 text-[13.5px]" onClick={() => setTheme(id)} aria-label={`Add ${scene.name}`}>
                      <Plus className="size-4" aria-hidden="true" />
                      Add theme
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

/**
 * The theme marketplace: Daylight's Marketplace themes on the web. The hero runs a chosen theme live in a
 * Daylight window; every card can put its theme behind the whole page (as the home page's side B does);
 * the last part shows where the Marketplace is in the app.
 */
export default function MarketplacePage() {
  usePageTheme("marketplace");
  useEffect(() => {
    const before = document.title;
    document.title = "Theme marketplace · Daylight";
    return () => {
      document.title = before;
    };
  }, []);

  return (
    <>
      <SkyBackground />
      <PageScrollbar />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-black">
        Skip to content
      </a>
      <div className="mx-auto max-w-[1400px] px-[clamp(20px,4vw,56px)]">
        <header className="h-[var(--header-h)] pt-6">
          <SiteNav
            items={[
              { label: "Home", href: "/" },
              { label: "Themes", href: "/marketplace" },
            ]}
          />
        </header>
        <main id="main">
          <Hero />
          <AllThemes />
          <AddTheme />
        </main>
        <Footer />
      </div>
    </>
  );
}
