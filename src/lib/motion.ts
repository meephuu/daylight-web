/**
 * Reduced motion, as the app does it: one attribute on <html> (`data-motion="reduce"`) that CSS and script
 * both read. Here it simply follows the visitor's system setting.
 */
const query = typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

function apply() {
  document.documentElement.dataset.motion = query?.matches ? "reduce" : "full";
}

export function watchMotion() {
  apply();
  query?.addEventListener("change", apply);
}

export function isReducedMotion(): boolean {
  return document.documentElement.dataset.motion === "reduce";
}
