import Link from "next/link";
import { localeLabels, type Locale } from "@/lib/i18n/config";

type LocaleSwitcherProps = {
  currentLocale: Locale;
  pathname?: string;
};

export function LocaleSwitcher({ currentLocale, pathname = "/" }: LocaleSwitcherProps) {
  const entries = Object.entries(localeLabels) as [Locale, string][];
  const suffix = pathname === "/" ? "" : pathname;

  return (
    <nav
      aria-label="Language"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tracking-[-0.01em] text-black/60 dark:text-white/60 photo:glass-text"
    >
      {entries.map(([locale, label], index) => (
        <span key={locale} data-word="" className="flex items-center gap-3">
          {index > 0 ? <span aria-hidden="true">·</span> : null}
          {locale === currentLocale ? (
            <span className="font-medium text-black dark:text-white photo:text-inherit">{label}</span>
          ) : (
            <Link
              href={`/${locale}${suffix}`}
              className="hover:text-black dark:hover:text-white photo:hover:text-inherit"
              hrefLang={locale}
            >
              {label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
