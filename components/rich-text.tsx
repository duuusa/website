import Link from "next/link";
import { Fragment } from "react";
import type { Locale } from "@/lib/i18n/config";
import { Words } from "@/components/words";
import { tokenizeRichText, type RichToken } from "@/lib/rich-text";

type RichTextProps = {
  text: string;
  locale: Locale;
};

export function RichText({ text, locale }: RichTextProps) {
  const parts = tokenizeRichText(text, locale);

  return (
    <>
      {parts.map((part, index) => {
        if (part.kind === "text") {
          return (
            <Fragment key={`t-${index}`}>
              <Words text={part.text} locale={locale} />
            </Fragment>
          );
        }
        return <RichTokenView key={`k-${index}`} token={part.token} locale={locale} />;
      })}
    </>
  );
}

function RichTokenView({ token, locale }: { token: RichToken; locale: Locale }) {
  if (token.type === "link") {
    return (
      <Link
        data-word=""
        href={token.href}
        target="_blank"
        rel="noreferrer"
        className="font-semibold underline decoration-current/40 decoration-1 underline-offset-4 transition-colors hover:decoration-current"
      >
        {token.text}
      </Link>
    );
  }

  return <strong className="font-semibold"><Words text={token.text} locale={locale} /></strong>;
}
