import { useEffect, useRef } from "react";

/** How long the bar stays fully visible after the page stops moving, then how long it takes to fade. */
const VISIBLE_MS = 700;
const FADE_MS = 1100;
/** Space kept clear above and below the thumb, as in the app. */
const INSET = 3;
const MIN_THUMB = 36;

/**
 * The page's scrollbar, drawn like Daylight's own: a slim rounded thumb floating over the page with no
 * track, shown while the page scrolls or the pointer is near the edge, then fading away. It turns dark
 * over the white sections. It can be dragged; the keyboard, wheel and touch scroll the page as usual.
 */
export function PageScrollbar() {
  const rail = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const railEl = rail.current;
    const thumbEl = thumb.current;
    if (!railEl || !thumbEl) return;
    const root = document.documentElement;
    let timer = 0;
    let fade = 0;
    let held = false; // hovered or dragged: stays visible
    let frame = 0;

    const geometry = () => {
      const view = window.innerHeight;
      const total = root.scrollHeight;
      const track = view - INSET * 2;
      const size = Math.max(MIN_THUMB, (track * view) / total);
      const range = Math.max(1, total - view);
      return { view, total, track, size, range };
    };

    const place = () => {
      frame = 0;
      const { track, size, range, view, total } = geometry();
      railEl.hidden = total <= view + 1;
      const top = INSET + (window.scrollY / range) * (track - size);
      thumbEl.style.height = `${size}px`;
      thumbEl.style.transform = `translateY(${top}px)`;
      // Dark over a white section: test the point at the middle of the thumb.
      const middle = top + size / 2;
      const light = [...document.querySelectorAll<HTMLElement>(".on-white")].some((section) => {
        const box = section.getBoundingClientRect();
        return box.top <= middle && box.bottom >= middle;
      });
      railEl.toggleAttribute("data-light", light);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };

    const setAlpha = (alpha: number) => railEl.style.setProperty("--sb-alpha", String(alpha));
    const fadeOut = () => {
      const began = performance.now();
      const step = (now: number) => {
        if (held) return;
        const progress = Math.min(1, (now - began) / FADE_MS);
        setAlpha(1 - progress);
        if (progress < 1) fade = requestAnimationFrame(step);
      };
      fade = requestAnimationFrame(step);
    };
    const show = () => {
      cancelAnimationFrame(fade);
      window.clearTimeout(timer);
      setAlpha(1);
      if (!held) timer = window.setTimeout(fadeOut, VISIBLE_MS);
    };

    const onScroll = () => {
      schedule();
      show();
    };

    const onEnter = () => {
      held = true;
      show();
    };
    const onLeave = () => {
      if (railEl.hasAttribute("data-dragging")) return;
      held = false;
      show();
    };

    // Dragging the thumb moves the page by the same share; pressing the rail elsewhere jumps there.
    let dragFrom = 0;
    let scrollFrom = 0;
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      const { track, size, range } = geometry();
      if (event.target !== thumbEl) {
        const share = (event.clientY - INSET - size / 2) / (track - size);
        window.scrollTo(0, Math.min(1, Math.max(0, share)) * range);
      }
      dragFrom = event.clientY;
      scrollFrom = window.scrollY;
      railEl.setPointerCapture(event.pointerId);
      railEl.setAttribute("data-dragging", "");
      held = true;
      show();
    };
    const onMove = (event: PointerEvent) => {
      if (!railEl.hasAttribute("data-dragging")) return;
      const { track, size, range } = geometry();
      window.scrollTo(0, scrollFrom + ((event.clientY - dragFrom) * range) / (track - size));
    };
    const onUp = (event: PointerEvent) => {
      if (!railEl.hasAttribute("data-dragging")) return;
      railEl.removeAttribute("data-dragging");
      railEl.releasePointerCapture(event.pointerId);
      held = railEl.matches(":hover");
      show();
    };

    place();
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    railEl.addEventListener("pointerenter", onEnter);
    railEl.addEventListener("pointerleave", onLeave);
    railEl.addEventListener("pointerdown", onDown);
    railEl.addEventListener("pointermove", onMove);
    railEl.addEventListener("pointerup", onUp);
    railEl.addEventListener("pointercancel", onUp);
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
      railEl.removeEventListener("pointerenter", onEnter);
      railEl.removeEventListener("pointerleave", onLeave);
      railEl.removeEventListener("pointerdown", onDown);
      railEl.removeEventListener("pointermove", onMove);
      railEl.removeEventListener("pointerup", onUp);
      railEl.removeEventListener("pointercancel", onUp);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(fade);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div ref={rail} className="page-scrollbar" aria-hidden="true">
      <div ref={thumb} className="page-scrollbar-thumb" />
    </div>
  );
}
