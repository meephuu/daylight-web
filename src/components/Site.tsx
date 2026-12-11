import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowDown } from "lucide-react";
import logo from "@/assets/logo.png";

/** The release the site offers: the installer is an asset of the app's GitHub release (meephuu/daylight). For a new version, change version, size and the two file names. */
export const RELEASE = {
  version: "2.9.2",
  size: "3.4 MB",
  href: "https://github.com/meephuu/daylight/releases/download/v2.9.2/Daylight_2.9.2_x64-setup.exe",
  file: "Daylight_2.9.2_x64-setup.exe",
};

export function Wordmark() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-full font-display text-[17px] font-semibold tracking-[-0.02em] text-ink no-underline">
      <img src={logo} alt="" className="size-7" width={28} height={28} />
      Daylight
    </Link>
  );
}

export interface NavItem {
  label: string;
  href: string;
}

/** The site's bar: the wordmark, the pages and the download, set straight on the sky. The page you are on is marked. */
export function SiteNav({ items, className = "" }: { items: NavItem[]; className?: string }) {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Main" className={`flex items-center gap-8 text-[14px] ${className}`}>
      <Wordmark />
      <ul className="ml-auto hidden items-center gap-8 md:flex">
        {items.map((item) => (
          <li key={item.href}>
            <a className="nav-link" href={item.href} aria-current={item.href === pathname ? "page" : undefined}>
              {item.label}
            </a>
          </li>
        ))}
      </ul>
      <a className="btn btn-lit px-5 text-[14px] max-md:ml-auto" href={RELEASE.href} download>
        Download
      </a>
    </nav>
  );
}

/** The main action and its facts: free, its size, which Windows. */
export function DownloadCta({ index = 0, still = false }: { index?: number; still?: boolean }) {
  const enter = still ? "" : "enter-up";
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <a
        className={`btn btn-lit ${enter} px-7 py-3.5 text-[16px]`}
        style={{ "--i": index } as React.CSSProperties}
        href={RELEASE.href}
        download
      >
        Download for Windows
        <ArrowDown className="btn-arrow size-4" aria-hidden="true" strokeWidth={2.25} />
      </a>
      <p className={`${enter} text-[13.5px] text-ink/80`} style={{ "--i": index + 1 } as React.CSSProperties}>
        Free · {RELEASE.size} · Windows 10 and 11, 64-bit
      </p>
    </div>
  );
}

/**
 * A headline that rises line by line out of its masks once on load. The lines are given, so the break
 * is the designer's, never the browser's.
 */
export function RisingTitle({ lines, className = "", id }: { lines: ReactNode[]; className?: string; id?: string }) {
  return (
    <h1 id={id} className={className}>
      {lines.map((line, index) => (
        <span key={index} className="line-mask">
          <span style={{ "--i": index } as React.CSSProperties}>{line}</span>
        </span>
      ))}
    </h1>
  );
}

/** Three bars in the accent, moving while something plays. */
export function Equalizer({ playing, className = "" }: { playing: boolean; className?: string }) {
  if (!playing) return null;
  return (
    <span className={`inline-flex h-3.5 items-end gap-[3px] ${playing ? "" : "eq-still"} ${className}`} aria-hidden="true">
      {[9, 14, 6].map((height, index) => (
        <span key={index} className="eq-bar w-[3px] rounded-full bg-[var(--sky-accent)]" style={{ height }} />
      ))}
    </span>
  );
}
