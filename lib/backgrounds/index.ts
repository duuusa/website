import data from "./shots.json";

export type Look = {
  /** Text colour that suits what is behind it. */
  text: "light" | "dark";
  /** Opacity of the soft veil under the text, just enough to keep it readable. */
  veil: number;
  /** Average colour, shown while loading and in the browser bars. */
  color: string;
};

export type Shot = {
  id: string;
  kind: "photo" | "video";
  width: number;
  height: number;
  /** Widths of the generated WebP files (a single poster for a video). */
  widths: number[];
  /** How the text adapts, since phones and wide screens crop differently. */
  looks: Record<"phone" | "wide", Look>;
  /** CSS object-position, for when the screen crops the shot. */
  focus: string;
  /** Monday (YYYY-MM-DD) of the week the shot is first shown. */
  from: string;
  /** Placeholder, never shown in production. */
  test?: boolean;
};

const DAY_MS = 86_400_000;

const isProduction = process.env.VERCEL_ENV === "production";

export const shots = (data as Shot[]).filter((shot) => !(shot.test && isProduction));

/** Monday of the current week in Paris, as a UTC timestamp. */
function currentMonday(now: Date): number {
  const today = Date.parse(
    // en-CA formats dates as YYYY-MM-DD.
    new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(now),
  );
  const daysSinceMonday = (new Date(today).getUTCDay() + 6) % 7;
  return today - daysSinceMonday * DAY_MS;
}

/**
 * The shot of the week. A shot shows up on its `from` week; once there is
 * nothing newer, the set starts over from the oldest, one shot per week.
 * `list` is ordered by `from`.
 */
export function pickShot(now: Date, list: Shot[] = shots): Shot | null {
  const monday = currentMonday(now);
  const due = list.filter((shot) => Date.parse(shot.from) <= monday);
  const latest = due.at(-1);
  if (!latest) return null;
  const weeks = Math.round((monday - Date.parse(latest.from)) / (7 * DAY_MS));
  return due[(due.length - 1 + weeks) % due.length];
}
