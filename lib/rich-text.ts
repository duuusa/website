import type { Locale } from "@/lib/i18n/config";

export type RichToken =
  | { type: "link"; text: string; href: string }
  | { type: "strong"; text: string };

export type RichPart = { kind: "text"; text: string } | { kind: "token"; token: RichToken };

// Only two treatments, so each one keeps its meaning: bold for the current role,
// underline for what can be clicked.
const dipeeo: RichToken = { type: "link", text: "Dipeeo", href: "https://dipeeo.com/" };

const richTokensByLocale: Record<Locale, RichToken[]> = {
  en: [dipeeo, { type: "strong", text: "Product Owner" }],
  fr: [dipeeo, { type: "strong", text: "Product Owner" }],
  ja: [dipeeo, { type: "strong", text: "プロダクトオーナー" }],
  zh: [dipeeo, { type: "strong", text: "产品负责人" }],
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function tokenizeRichText(text: string, locale: Locale): RichPart[] {
  const tokens = richTokensByLocale[locale];
  if (!tokens.length) return [{ kind: "text", text }];

  // Match longer phrases first so "Product Owner" beats "Owner", etc.
  const sortedTokens = [...tokens].sort((a, b) => b.text.length - a.text.length);
  const pattern = sortedTokens.map((token) => escapeRegex(token.text)).join("|");
  const regex = new RegExp(`(${pattern})`, "g");

  const parts: RichPart[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(regex)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      parts.push({ kind: "text", text: text.slice(lastIndex, start) });
    }
    const matched = match[0];
    const token = sortedTokens.find((candidate) => candidate.text === matched);
    if (token) {
      parts.push({ kind: "token", token });
    } else {
      parts.push({ kind: "text", text: matched });
    }
    lastIndex = start + matched.length;
  }
  if (lastIndex < text.length) {
    parts.push({ kind: "text", text: text.slice(lastIndex) });
  }
  return parts;
}
