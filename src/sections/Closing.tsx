import { useLocation } from "react-router-dom";
import { useMemo, useRef } from "react";
import { DownloadCta, RELEASE, Wordmark } from "@/components/Site";
import { useSun } from "@/components/SkyBackground";
import { hm, toToday } from "@/lib/captures";
import { useSectionSky } from "@/lib/sectionSky";

/** The last screen: the night sky, the line again, and the download. Then the footer. */
export function Closing() {
  const sun = useSun();
  const section = useRef<HTMLElement>(null);
  const minutes = useMemo(() => toToday(hm(22, 40), sun), [sun]);
  useSectionSky(section, minutes);

  return (
    <section ref={section} id="get" aria-labelledby="get-h" className="flex min-h-[80svh] flex-col justify-center py-32 lg:py-44">
      <h2 id="get-h" className="font-display text-[clamp(44px,6vw,88px)] leading-[0.95] font-semibold tracking-[-0.04em] text-balance">
        Put a record on.
        <br />
        Do good work.
      </h2>
      <div className="mt-10">
        <DownloadCta still />
      </div>
    </section>
  );
}

/** The footer: the wordmark, the release, and the same pages as the bar at the top, the current one marked. */
export function Footer() {
  const { pathname } = useLocation();
  return (
    <footer className="flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-white/15 py-8 text-[13.5px] text-ink/70">
      <Wordmark />
      <p>Version {RELEASE.version} · Free for Windows 10 and 11</p>
      <ul className="flex gap-6 sm:ml-auto">
        {[
          { label: "Home", href: "/" },
          { label: "Themes", href: "/marketplace" },
        ].map((link) => (
          <li key={link.href}>
            <a className="nav-link" href={link.href} aria-current={link.href === pathname ? "page" : undefined}>
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </footer>
  );
}
