import { htmlLang, type Locale } from "@/lib/i18n/config";

/** Text split into words that can each take their own colour over a shot. */
export function Words({ text, locale }: { text: string; locale: Locale }) {
  return splitWords(text, locale).map((word, index) => (
    <span key={index} data-word="">
      {word}
    </span>
  ));
}

/** Punctuation and spaces stay with the word before them. */
function splitWords(text: string, locale: Locale): string[] {
  const words: string[] = [];
  let glue = false;
  for (const { segment, isWordLike } of new Intl.Segmenter(htmlLang[locale], {
    granularity: "word",
  }).segment(text)) {
    if (words.length > 0 && (!isWordLike || glue)) words[words.length - 1] += segment;
    else words.push(segment);
    // An opening bracket or an apostrophe belongs with what follows.
    glue = /[(「『（“'’]$/.test(segment);
  }
  return words;
}
