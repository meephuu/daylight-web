/**
 * A real screenshot of Daylight, captured from the demo build by tools/capture-app.mjs (1600x1000 window,
 * stored at 2400x1500 and 1200x750). Framed as the app's own borderless window: rounded, lit at the edge,
 * floating over the sky.
 */
export function AppShot({
  name,
  alt,
  className = "",
  sizes = "(min-width: 1024px) 60vw, 100vw",
  eager = false,
  style,
}: {
  name: string;
  alt: string;
  className?: string;
  sizes?: string;
  eager?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <img
      src={`/app/${name}-1200.webp`}
      srcSet={`/app/${name}-1200.webp 1200w, /app/${name}.webp 2400w`}
      sizes={sizes}
      width={1600}
      height={1000}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={`app-shot block aspect-[16/10] h-auto w-full ${className}`}
      style={style}
    />
  );
}
