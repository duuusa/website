"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef } from "react";
import { Signature } from "@/components/signature";
import type { Locale } from "@/lib/i18n/config";

const EASTER_EGG_CLICKS = 5;
const EASTER_EGG_WINDOW_MS = 2500;

type LogoMarkProps = {
  alt: string;
  locale: Locale;
};

export function LogoMark({ alt, locale }: LogoMarkProps) {
  const router = useRouter();
  const clickTimestamps = useRef<number[]>([]);

  const handleClick = useCallback(() => {
    const now = Date.now();
    const recentClicks = clickTimestamps.current.filter(
      (timestamp) => now - timestamp < EASTER_EGG_WINDOW_MS,
    );

    recentClicks.push(now);
    clickTimestamps.current = recentClicks;

    if (recentClicks.length >= EASTER_EGG_CLICKS) {
      clickTimestamps.current = [];
      router.push(`/${locale}/thanks`);
    }
  }, [router, locale]);

  return (
    <button
      type="button"
      onClick={handleClick}
      data-logo-mark
      className="relative block h-16 w-[150px] shrink-0 cursor-pointer border-0 bg-transparent p-0"
      aria-label={alt}
    >
      <Signature className="block h-16 w-[150px] text-[#171717] dark:text-[#e8e8e8]" />
    </button>
  );
}
