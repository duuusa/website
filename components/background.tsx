import type { CSSProperties } from "react";
import { AdaptiveInk } from "@/components/adaptive-ink";
import { BackgroundVideo } from "@/components/background-video";
import type { Look, Shot } from "@/lib/backgrounds";

const INK = { light: "#ffffff", dark: "#000000" };

const look = ({ text, color }: Look) => `--ink:${INK[text]};--shot-color:${color}`;

export function Background({ shot }: { shot: Shot }) {
  const src = (width: number) => `/backgrounds/${shot.id}-${width}.webp`;
  // The shot covers the screen, so a landscape one on a phone is much wider
  // than the viewport: tell the browser its real width.
  const ratio = (shot.width / shot.height).toFixed(3);

  return (
    <div
      className="background"
      style={{ "--shot-focus": shot.focus } as CSSProperties}
      aria-hidden="true"
    >
      {/* On the root, so that the intro's signature gets the colour too. */}
      <style>{`:root{${look(shot.looks.phone)}}@media (min-aspect-ratio:1/1){:root{${look(shot.looks.wide)}}}`}</style>
      {/* eslint-disable-next-line @next/next/no-img-element -- already resized, the optimizer is off */}
      <img
        src={src(shot.widths[0])}
        srcSet={shot.widths.map((width) => `${src(width)} ${width}w`).join(", ")}
        sizes={`max(100vw, calc(100vh * ${ratio}))`}
        alt=""
        fetchPriority="high"
      />
      <AdaptiveInk shotId={shot.id} />
      {shot.kind === "video" ? <BackgroundVideo src={`/backgrounds/${shot.id}.mp4`} /> : null}
    </div>
  );
}
