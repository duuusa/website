"use client";

import { useEffect, useRef } from "react";

/** Plays over its poster. If playback is refused, the poster simply stays. */
export function BackgroundVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      if (reducedMotion.matches) {
        video.pause();
        return;
      }
      // iOS only autoplays when the property, not just the attribute, is set.
      video.muted = true;
      // Rejected in Low Power Mode, for example.
      video.play().catch(() => {});
    };
    update();
    reducedMotion.addEventListener("change", update);
    return () => reducedMotion.removeEventListener("change", update);
  }, [src]);

  return <video ref={ref} src={src} muted loop playsInline preload="none" tabIndex={-1} />;
}
