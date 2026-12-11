import { useMemo, useRef, useState } from "react";
import { AppShot } from "@/components/AppShot";
import { Equalizer } from "@/components/Site";
import { useSun } from "@/components/SkyBackground";
import { hm, toToday } from "@/lib/captures";
import { formatClock } from "@/lib/sky";
import { useSectionSky } from "@/lib/sectionSky";

interface Tool {
  id: string;
  number: string;
  name: string;
  line: string;
  /** The capture's clock time; the sky turns to it when the track is picked. */
  at: number;
  shot: string;
  alt: string;
}

const TOOLS: Tool[] = [
  {
    id: "tasks",
    number: "C1",
    name: "Tasks",
    line: "Projects, #tags and due dates, with what's overdue on top.",
    at: hm(9, 0),
    shot: "tasks-0900",
    alt: "Daylight's Tasks page in the morning: projects with progress bars, a quick-add field, and tasks grouped into Overdue, Today and Later with tags, projects and due dates.",
  },
  {
    id: "calendar",
    number: "C2",
    name: "Calendar",
    line: "Year, month, week and day, with Thai holidays and Apple Calendar sync.",
    at: hm(13, 0),
    shot: "calendar-1300",
    alt: "Daylight's Calendar at midday: December as a month grid with lectures, reminders, tasks due and Thai public holidays.",
  },
  {
    id: "notes",
    number: "C3",
    name: "Notes",
    line: "Sticky notes on a board, or floating on top of your other windows.",
    at: hm(18, 31),
    shot: "notes-1831",
    alt: "Daylight's Notes board after sunset: six coloured sticky notes with checklists, a numbered study plan and a short quote.",
  },
];

/** The everyday parts as a third side of the record: pick one and the sky turns to the hour it was shot at. */
export function Tools() {
  const sun = useSun();
  const section = useRef<HTMLElement>(null);
  const [pick, setPick] = useState(0);
  const tool = TOOLS[pick]!;
  const minutes = useMemo(() => toToday(tool.at, sun), [tool, sun]);
  useSectionSky(section, minutes);

  const onKey = (event: React.KeyboardEvent) => {
    const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (pick + step + TOOLS.length) % TOOLS.length;
    setPick(next);
    requestAnimationFrame(() => (document.querySelector(`[data-tool="${TOOLS[next]!.id}"]`) as HTMLElement | null)?.focus());
  };

  return (
    <section ref={section} id="tools" aria-labelledby="tools-h" className="flex min-h-[100svh] flex-col justify-center gap-10 py-32 lg:py-44">
      <div className="grid gap-x-12 gap-y-4 lg:grid-cols-12 lg:items-end">
        <h2 id="tools-h" className="font-display text-[clamp(36px,4.2vw,60px)] leading-[1] font-semibold tracking-[-0.035em] text-balance lg:col-span-7">
          Tasks, calendar and notes
        </h2>
        <p className="max-w-[34rem] text-[17px] leading-[1.55] text-ink/85 lg:col-span-5">
          The everyday parts of your day, in the same window as the sky, and kept in a database on your own PC.
        </p>
      </div>
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-12 lg:items-center">
        <div role="radiogroup" aria-label="Parts of Daylight" onKeyDown={onKey} className="glass flex flex-col gap-0.5 rounded-[26px] p-3 lg:col-span-4">
          <p className="px-3 pt-2 pb-1.5 text-[12px] font-medium text-ink/60" aria-hidden="true">
            Side C
          </p>
          {TOOLS.map((item, index) => {
            const active = index === pick;
            return (
              <button
                key={item.id}
                data-tool={item.id}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                onClick={() => setPick(index)}
                className={`group grid w-full grid-cols-[2rem_3.4rem_1fr_1.25rem] items-start gap-3 rounded-[16px] px-3 py-3 text-left transition-[background-color,box-shadow] duration-200 ${
                  active
                    ? "bg-[color-mix(in_srgb,var(--sky-accent)_18%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--sky-accent)_45%,transparent)]"
                    : "hover:bg-white/[0.07]"
                }`}
              >
                <span className={`pt-px text-[13px] tabular-nums ${active ? "text-[var(--sky-accent)]" : "text-ink/60"}`}>{item.number}</span>
                <span className={`pt-px text-[14px] tabular-nums ${active ? "font-semibold text-[var(--sky-accent)]" : "text-ink/80"}`}>{formatClock(item.at)}</span>
                <span className="min-w-0">
                  <span className="block text-[16px] font-medium">{item.name}</span>
                  <span className="mt-0.5 block text-[13.5px] leading-[1.45] text-ink/75">{item.line}</span>
                </span>
                <span className="grid h-5 place-items-center">
                  {active ? (
                    <Equalizer playing />
                  ) : (
                    <span className="size-2 rounded-full border-[1.5px] border-white/40 transition-colors duration-150 group-hover:border-white/80" aria-hidden="true" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <div className="relative max-lg:order-first lg:col-span-8">
          {TOOLS.map((item, index) => (
            <AppShot
              key={item.id}
              name={item.shot}
              alt={index === pick ? item.alt : ""}
              sizes="(min-width: 1024px) 62vw, 100vw"
              className={`transition-opacity duration-500 ease-out ${index === 0 ? "relative" : "absolute inset-0"}`}
              style={{ opacity: index === pick || index === 0 ? 1 : 0 }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
