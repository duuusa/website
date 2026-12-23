import type { Viewport } from "next";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { Background } from "@/components/background";
import { BackgroundPreview } from "@/components/background-preview";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { LogoMark } from "@/components/logo-mark";
import { RichText } from "@/components/rich-text";
import { Words } from "@/components/words";
import { pickShot, shots } from "@/lib/backgrounds";
import { isLocale, locales, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

// Rebuilt at most once an hour, so the background follows the week by itself.
export const revalidate = 3600;

type Params = { locale: string };

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export function generateViewport(): Viewport {
  const shot = pickShot(new Date());
  return shot ? { themeColor: shot.looks.phone.color } : {};
}

// Each item rises in once `html.content-in` is set; the delay staggers them.
const enterDelay = (ms: number): CSSProperties =>
  ({ "--enter-delay": `${ms}ms` }) as CSSProperties;

export default async function Home({
  params,
}: {
  params: Promise<Params>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const typedLocale = locale as Locale;
  const t = getDictionary(typedLocale);

  const shot = pickShot(new Date());

  return (
    <div
      data-photo={shot ? "letters" : undefined}
      className="flex min-h-screen items-center justify-center bg-white px-4 py-10 overflow-x-clip sm:px-6 dark:bg-[#0b0b0d] photo:bg-transparent"
    >
      {shot && process.env.VERCEL_ENV !== "production" ? (
        <BackgroundPreview shots={shots} initialId={shot.id} />
      ) : shot ? (
        <Background shot={shot} />
      ) : null}
      <section
        key={typedLocale}
        className="flex w-full max-w-[600px] flex-col gap-[25px] photo:glass-panel"
      >
        <header className="flex flex-col gap-2.5">
          <LogoMark alt={t.home.logoAlt} />
          <h1
            className="reveal-item text-[22px] font-semibold leading-tight tracking-[-0.025em] text-black dark:text-white photo:glass-text"
            style={enterDelay(0)}
          >
            <Words text={t.home.name} locale={typedLocale} />
          </h1>
          <p
            className="reveal-item text-base tracking-[-0.01em] text-black/60 dark:text-white/60 photo:glass-text"
            style={enterDelay(50)}
          >
            <Words text={t.home.location} locale={typedLocale} />
          </p>
        </header>

        <div className="flex flex-col gap-[18px]">
          {t.home.bio.map((paragraph, index) => (
            <p
              key={paragraph.slice(0, 24)}
              className="reveal-item text-[17px] leading-[1.7] tracking-[-0.011em] text-[#101828] dark:text-[#e8e8ea] photo:glass-text"
              style={enterDelay(100 + index * 60)}
            >
              <RichText text={paragraph} locale={typedLocale} />
            </p>
          ))}
        </div>

        <footer className="reveal-item" style={enterDelay(230)}>
          <LocaleSwitcher currentLocale={typedLocale} pathname="/" />
        </footer>
      </section>
    </div>
  );
}
