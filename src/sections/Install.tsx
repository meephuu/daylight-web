import { useMemo, useRef } from "react";
import { Plus } from "lucide-react";
import { DownloadCta, RELEASE } from "@/components/Site";
import { useSun } from "@/components/SkyBackground";
import { hm, toToday } from "@/lib/captures";
import { useSectionSky } from "@/lib/sectionSky";

const STEPS = [
  { title: "Download the installer", line: `${RELEASE.file}, ${RELEASE.size}.` },
  {
    title: "Get past SmartScreen",
    line: "Daylight isn't code-signed yet, so Windows may stop it with a blue warning. Choose More info, then Run anyway.",
  },
  { title: "Install and open it", line: "It installs for your Windows user, with no admin rights needed. Then open Daylight from the Start menu." },
];

const QUESTIONS = [
  { q: "Is Daylight really free?", a: "Yes. There's no account to make, no trial and no ads." },
  {
    q: "Where are my tasks and notes kept?",
    a: "On your PC, in Daylight's own database in your Windows user folder. Only what you choose to sync, such as Apple Calendar events, goes online.",
  },
  {
    q: "How does the music work?",
    a: "Daylight reads what the Spotify app on your PC is playing, so play, pause and skip work right away. To search, browse playlists and see the queue, connect a free Spotify developer app once (Daylight walks you through it). Starting songs from Daylight needs Spotify Premium.",
  },
  {
    q: "Whose sky is it?",
    a: "Bangkok's. Sunrise, sunset and the hours between are worked out for the city, and the sky in the window follows them through the day.",
  },
  { q: "How do I update?", a: "Download the new installer from this page and run it. It installs over the old version and keeps your data." },
  { q: "Does it run on Mac or Linux?", a: "No. Daylight is made for Windows 10 and 11, 64-bit." },
];

export function Install() {
  const sun = useSun();
  const section = useRef<HTMLElement>(null);
  const minutes = useMemo(() => toToday(hm(21, 30), sun), [sun]);
  useSectionSky(section, minutes);

  return (
    <section ref={section} id="install" aria-labelledby="install-h" className="on-white relative isolate flex min-h-[100svh] flex-col justify-center gap-14 py-32 lg:py-44">
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 id="install-h" className="font-display text-[clamp(36px,4.2vw,60px)] leading-[1] font-semibold tracking-[-0.035em] text-balance">
            Install in a minute
          </h2>
          <ol className="mt-10 flex flex-col gap-7">
            {STEPS.map((step, index) => (
              <li key={step.title} className="grid grid-cols-[2.5rem_1fr] gap-x-3">
                <span className="display-num text-[28px] leading-none text-[var(--white-accent)] tabular-nums">{index + 1}</span>
                <div>
                  <p className="font-display text-[17px] font-semibold tracking-[-0.015em]">{step.title}</p>
                  <p className="mt-1.5 max-w-[30rem] text-[15px] leading-[1.5] text-ink/80">{step.line}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-10">
            <DownloadCta still />
          </div>
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <h3 className="font-display text-[22px] font-semibold tracking-[-0.02em]">Questions</h3>
          <div className="mt-4 border-b border-black/12">
            {QUESTIONS.map((item) => (
              <details key={item.q} className="faq group border-t border-black/12">
                <summary className="flex min-h-[60px] cursor-pointer list-none items-center gap-4 py-4 text-[16.5px] font-medium">
                  {item.q}
                  <Plus className="faq-mark ml-auto size-4 shrink-0 text-ink/70" aria-hidden="true" />
                </summary>
                <p className="max-w-[36rem] pb-5 text-[15px] leading-[1.55] text-ink/80">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
