import type { CSSProperties } from "react";
import { BackgroundVideo } from "@/components/background-video";
import type { Shot } from "@/lib/backgrounds";

export function Background({ shot }: { shot: Shot }) {
  const src = (width: number) => `/backgrounds/${shot.id}-${width}.webp`;
  // The shot covers the screen, so a landscape one on a phone is much wider
  // than the viewport: tell the browser its real width.
  const ratio = (shot.width / shot.height).toFixed(3);

  return (
    <div
      className="background"
      style={
        {
          "--shot-color": shot.color,
          "--shot-scrim": shot.scrim,
          "--shot-focus": shot.focus,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- already resized, the optimizer is off */}
      <img
        src={src(shot.widths[0])}
        srcSet={shot.widths.map((width) => `${src(width)} ${width}w`).join(", ")}
        sizes={`max(100vw, calc(100vh * ${ratio}))`}
        alt=""
        fetchPriority="high"
      />
      {shot.kind === "video" ? <BackgroundVideo src={`/backgrounds/${shot.id}.mp4`} /> : null}
    </div>
  );
}
