"use client";

import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Signature } from "@/components/signature";

// The drawing itself (about 1.2 s) is timed in CSS, see .signature__word/__bar.
const MOVE_MS = 600;
// The content starts rising while the signature is still on its way.
const CONTENT_DELAY_MS = 300;

// Switching language remounts <html> without its classes, so remember here that
// the intro is over instead of playing it again.
let introOver = false;

type Phase = "draw" | "moving" | "fading" | "done";

export function SplashIntro() {
  const [phase, setPhase] = useState<Phase>("draw");
  const [moveStyle, setMoveStyle] = useState<CSSProperties>();
  const signatureRef = useRef<HTMLDivElement>(null);
  const stopRef = useRef<(() => void) | null>(null);

  // Reveals the page. Used at the end of the sequence and to skip it.
  const finish = useCallback(() => {
    stopRef.current?.();
    introOver = true;
    const root = document.documentElement;
    root.classList.add("content-in");
    root.classList.remove("splash-playing");
    setPhase("done");
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;

    // The inline script (or an earlier page) already skipped us. CSS hides the
    // overlay, so there's no state to change: just don't start the sequence.
    if (introOver || root.classList.contains("splash-skip")) {
      introOver = true;
      root.classList.add("splash-skip", "content-in");
      return;
    }

    try {
      window.sessionStorage.setItem("splash-shown", "1");
    } catch {
      // sessionStorage may be unavailable (private mode, etc.) — ignore.
    }

    // Hide the real logo while the splash plays so we never show two
    // signatures at once.
    root.classList.add("splash-playing");

    let stopped = false;
    const timers: number[] = [];
    const listeners = new AbortController();
    const stop = () => {
      stopped = true;
      timers.forEach(window.clearTimeout);
      listeners.abort();
    };
    stopRef.current = stop;

    const move = () => {
      if (stopped) return;
      const from = signatureRef.current?.getBoundingClientRect();
      const to = document
        .querySelector<HTMLElement>("[data-logo-mark]")
        ?.getBoundingClientRect();
      if (from?.width && to?.width) {
        const scale = to.width / from.width;
        setMoveStyle({
          transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${scale})`,
        });
        setPhase("moving");
      } else {
        setPhase("fading");
      }
      timers.push(
        window.setTimeout(() => root.classList.add("content-in"), CONTENT_DELAY_MS),
        window.setTimeout(finish, MOVE_MS),
      );
    };

    // Wait for the drawing itself rather than a timer: it starts at first
    // paint, which can be well before hydration.
    const drawings = signatureRef.current?.getAnimations({ subtree: true }) ?? [];
    Promise.allSettled(drawings.map((drawing) => drawing.finished)).then(move);

    // Scrolling or pressing a key skips the intro (a tap is handled by onClick).
    const options = { passive: true, signal: listeners.signal };
    window.addEventListener("wheel", finish, options);
    window.addEventListener("touchmove", finish, options);
    window.addEventListener("keydown", finish, options);

    return () => {
      stop();
      root.classList.remove("splash-playing");
    };
  }, [finish]);

  if (phase === "done") return null;

  const className = [
    "splash-intro",
    phase !== "draw" ? "splash-intro--moving" : "",
    phase === "fading" ? "splash-intro--fading" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className} aria-hidden="true" onClick={finish}>
      <div ref={signatureRef} className="splash-intro__signature" style={moveStyle}>
        <Signature />
      </div>
    </div>
  );
}
