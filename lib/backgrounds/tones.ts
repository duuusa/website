export type Tone = "light" | "dark";

type Word = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  current: Tone | "";
};

type Pixels = { data: Uint8ClampedArray; width: number; height: number };

// Costs are in "stops" of missing contrast. Changing colour between two words,
// or over time, has to be worth it: the text should not flicker or look spotty.
const WANTED_CONTRAST = 5;
const CHANGE_BETWEEN_WORDS = 0.6;
const CHANGE_OVER_TIME = 0.5;

const linear = Array.from({ length: 256 }, (_, value) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

/** How badly white (light) or black (dark) text would read over a word's area. */
function costs(word: Word, { data, width, height }: Pixels): Record<Tone, number> {
  const left = Math.max(0, Math.floor(word.left));
  const top = Math.max(0, Math.floor(word.top));
  const right = Math.min(width, Math.ceil(word.right));
  const bottom = Math.min(height, Math.ceil(word.bottom));
  let light = 0;
  let dark = 0;
  let count = 0;
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const i = (y * width + x) * 4;
      const luminance =
        0.2126 * linear[data[i]] + 0.7152 * linear[data[i + 1]] + 0.0722 * linear[data[i + 2]];
      light += Math.max(0, Math.log2((WANTED_CONTRAST * (luminance + 0.05)) / 1.05));
      dark += Math.max(0, Math.log2((WANTED_CONTRAST * 0.05) / (luminance + 0.05)));
      count++;
    }
  }
  // Off screen: no opinion, follow the neighbours.
  return count ? { light: light / count, dark: dark / count } : { light: 0, dark: 0 };
}

/** Picks the readable colour for each word, in reading order, with few changes. */
export function chooseTones(words: Word[], pixels: Pixels): Tone[] {
  let light = 0;
  let dark = 0;
  // For each word, the best tone of the previous one if this one is light / dark.
  const from: Record<Tone, Tone>[] = [];
  for (const word of words) {
    const cost = costs(word, pixels);
    if (word.current === "light") cost.dark += CHANGE_OVER_TIME;
    if (word.current === "dark") cost.light += CHANGE_OVER_TIME;
    from.push({
      light: light <= dark + CHANGE_BETWEEN_WORDS ? "light" : "dark",
      dark: dark <= light + CHANGE_BETWEEN_WORDS ? "dark" : "light",
    });
    [light, dark] = [
      Math.min(light, dark + CHANGE_BETWEEN_WORDS) + cost.light,
      Math.min(dark, light + CHANGE_BETWEEN_WORDS) + cost.dark,
    ];
  }
  const tones: Tone[] = [];
  let tone: Tone = light <= dark ? "light" : "dark";
  for (let i = words.length - 1; i >= 0; i--) {
    tones[i] = tone;
    tone = from[i][tone];
  }
  return tones;
}
