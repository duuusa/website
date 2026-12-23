"use client";

import { useEffect } from "react";
import { chooseTones, type Tone } from "@/lib/backgrounds/tones";

// The shot is read at 1/8 of the screen size: enough to know what is behind a word.
const SCALE = 8;
const VIDEO_INTERVAL_MS = 350;

/**
 * Turns each word (`data-word`) black or white depending on the part of the
 * shot behind it, and keeps up with scrolling, resizing and the video.
 * Without it, the text keeps the one colour that suits the shot best.
 */
export function AdaptiveInk({ shotId }: { shotId: string }) {
  useEffect(() => {
    const image = document.querySelector<HTMLImageElement>(".background img");
    const video = document.querySelector<HTMLVideoElement>(".background video");
    const page = document.querySelector<HTMLElement>("[data-photo]");
    const words = [...document.querySelectorAll<HTMLElement>("[data-word]")];
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!image || !page || !context || words.length === 0) return;

    const update = () => {
      const playing = video && !video.paused && video.readyState >= video.HAVE_CURRENT_DATA;
      const source = playing ? video : image;
      const sourceWidth = playing ? video.videoWidth : image.naturalWidth;
      const sourceHeight = playing ? video.videoHeight : image.naturalHeight;
      if (!sourceWidth) return;

      // Same framing as object-fit: cover with the shot's object-position.
      const box = image.getBoundingClientRect();
      const scale = Math.max(box.width / sourceWidth, box.height / sourceHeight);
      const [x, y] = getComputedStyle(image)
        .objectPosition.split(" ")
        .map((value) => parseFloat(value) / 100);
      canvas.width = Math.ceil(box.width / SCALE);
      canvas.height = Math.ceil(box.height / SCALE);
      context.drawImage(
        source,
        ((box.width - sourceWidth * scale) * x) / SCALE,
        ((box.height - sourceHeight * scale) * y) / SCALE,
        (sourceWidth * scale) / SCALE,
        (sourceHeight * scale) / SCALE,
      );
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);

      // On the glass panel, all the text shares the colour that suits the panel.
      const panel = page.dataset.photo === "panel" ? page.querySelector("section") : null;
      const picked = chooseTones(
        (panel ? [panel] : words).map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            left: (rect.left - box.left) / SCALE,
            top: (rect.top - box.top) / SCALE,
            right: (rect.right - box.left) / SCALE,
            bottom: (rect.bottom - box.top) / SCALE,
            current: (panel ? (page.dataset.tone ?? "") : (element as HTMLElement).dataset.word) as Tone | "",
          };
        }),
        { data, width: canvas.width, height: canvas.height },
      );
      const tones = panel ? words.map(() => picked[0]) : picked;
      page.dataset.tone = picked[0];
      words.forEach((word, index) => {
        if (word.dataset.word !== tones[index]) word.dataset.word = tones[index];
      });
      // The intro's signature lands on the logo, so it takes the same colour.
      const logo = words.findIndex((word) => word.closest("[data-logo-mark]"));
      if (logo >= 0) document.documentElement.dataset.logoTone = tones[logo];
    };

    // A new shot starts afresh, without favouring the previous one's colours.
    words.forEach((word) => (word.dataset.word = ""));
    delete page.dataset.tone;
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    schedule();
    // Text moves by a few pixels while it appears, and once its font loads.
    const settle = window.setTimeout(schedule, 1500);
    const interval = video
      ? window.setInterval(() => {
          if (!video.paused && !document.hidden) schedule();
        }, VIDEO_INTERVAL_MS)
      : 0;
    image.addEventListener("load", schedule);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      window.clearInterval(interval);
      image.removeEventListener("load", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
      delete document.documentElement.dataset.logoTone;
    };
  }, [shotId]);

  return null;
}
