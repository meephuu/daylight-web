import { useMemo, useRef } from "react";
import { Minus, X } from "lucide-react";
import { AppShot } from "@/components/AppShot";
import { useSun } from "@/components/SkyBackground";
import { hm, toToday } from "@/lib/captures";
import { useSectionSky } from "@/lib/sectionSky";

/**
 * Focus, with the record on: the real Focus page, and the real mini timer and mini player (captured at
 * their window sizes, 264x92 and 380x92) floating over a document someone is writing.
 */
export function Focus() {
  const sun = useSun();
  const section = useRef<HTMLElement>(null);
  const minutes = useMemo(() => toToday(hm(14, 30), sun), [sun]);
  useSectionSky(section, minutes);

  return (
    <section ref={section} id="focus" aria-labelledby="focus-h" className="flex min-h-[100svh] flex-col justify-center gap-10 py-32 lg:py-44">
      <div className="grid gap-x-12 gap-y-4 lg:grid-cols-12 lg:items-end">
        <h2 id="focus-h" className="font-display text-[clamp(36px,4.2vw,60px)] leading-[1] font-semibold tracking-[-0.035em] text-balance lg:col-span-7">
          Focus with the record on
        </h2>
        <p className="max-w-[34rem] text-[17px] leading-[1.55] text-ink/85 lg:col-span-5">
          Start a focus run and keep the music in reach: a mini timer and a mini player float on top of whatever you're working in.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-12 lg:items-stretch">
        <div className="lg:col-span-7">
          <AppShot
            name="focus-1430"
            alt="Daylight's Focus page: a 25-minute timer ring with lengths from 15 to 90 minutes, today's focus time against a 4-hour goal, the sessions so far, and the tasks up next."
            sizes="(min-width: 1024px) 55vw, 100vw"
          />
        </div>

        {/* A document someone is writing, with Daylight's two small windows over it. */}
        <figure
          className="relative min-h-[300px] overflow-hidden rounded-[12px] bg-[#eceef3] text-[#1b1d26] shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_30px_70px_-38px_rgb(4_6_30/0.32)] lg:col-span-5"
          aria-label="Daylight's mini timer and mini player floating over a document in another app"
        >
          <div className="flex h-9 items-center border-b border-black/8 bg-white px-4 text-[12px] text-black/60">
            Lab report, Networks.docx
            <span className="ml-auto flex gap-3 text-black/45" aria-hidden="true">
              <Minus className="size-3.5" />
              <X className="size-3.5" />
            </span>
          </div>
          <div className="px-8 pt-8" aria-hidden="true">
            <p className="font-display text-[20px] font-semibold tracking-[-0.02em]">3. Results</p>
            {[96, 88, 92, 70, 0, 94, 85, 90, 60, 0, 92, 80].map((width, index) => (
              <div key={index} className="mt-3 h-2.5 rounded-full bg-black/10" style={{ width: `${width}%`, opacity: width ? 1 : 0 }} />
            ))}
          </div>
          <div className="absolute right-[4%] bottom-[7%] flex w-[min(380px,92%)] flex-col items-end gap-2">
            <img src="/app/mini-timer.webp" width={264} height={92} alt="The mini timer: 25:00, Focus, with a play button." className="mini-window w-[69.5%]" loading="lazy" decoding="async" />
            <img
              src="/app/mini-player.webp"
              width={380}
              height={92}
              alt="The mini player: Rooftop at 17:10 by Daylight Sessions, with previous, pause and next."
              className="mini-window w-full"
              loading="lazy"
              decoding="async"
            />
          </div>
        </figure>
      </div>
    </section>
  );
}
