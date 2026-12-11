import { SiteNav } from "@/components/Site";
import { PageScrollbar } from "@/components/PageScrollbar";
import { SkyBackground } from "@/components/SkyBackground";
import { usePageTheme } from "@/lib/skyTime";
import { Closing, Footer } from "@/sections/Closing";
import { Evening } from "@/sections/Evening";
import { Focus } from "@/sections/Focus";
import { Hero } from "@/sections/Hero";
import { Install } from "@/sections/Install";
import { Music } from "@/sections/Music";
import { Tools } from "@/sections/Tools";

/**
 * The Daylight website. One sky behind it all: each section turns it to its own hour as it reaches the
 * middle of the window (lib/sectionSky). The evening section, on white, leaves it alone.
 */
export default function HomePage() {
  usePageTheme("home");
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
          <Evening />
          <Music />
          <Focus />
          <Tools />
          <Install />
          <Closing />
        </main>
        <Footer />
      </div>
    </>
  );
}
