// Prepares a photo or a video for the weekly background and adds it to the set.
//
//   pnpm background <file> [--id name] [--from YYYY-MM-DD] [--focus "50% 30%"] [--test]
//
// Location and other metadata are stripped. Videos need ffmpeg: they lose their
// sound, and their end fades into their start so that they loop smoothly.
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "public/backgrounds");
const LIST = path.join(ROOT, "lib/backgrounds/shots.json");
const PHOTO_WIDTHS = [1080, 1920, 2880];
const VIDEO_MAX_SECONDS = 60;
const LOOP_FADE_SECONDS = 1;
const VIDEO_LONG_SIDE = 1920;
// Where the text sits, as fractions of a typical screen: [left, top, right, bottom].
const SCREENS = {
  phone: { width: 390, height: 844, text: [0.03, 0.15, 0.97, 0.85] },
  wide: { width: 1440, height: 900, text: [0.28, 0.24, 0.72, 0.76] },
};
// Relative luminance that keeps the dimmest text above the WCAG AA contrast of
// 4.5: at most `light` behind light text, at least `dark` behind dark text.
const TARGET = { light: 0.13, dark: 0.3 };
const DAY_MS = 86_400_000;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    id: { type: "string" },
    from: { type: "string" },
    focus: { type: "string", default: "50% 50%" },
    test: { type: "boolean", default: false },
  },
});
const file = positionals[0];
if (!file) throw new Error("Usage: pnpm background <file> [--id] [--from] [--focus] [--test]");

const list = JSON.parse(readFileSync(LIST, "utf8"));
const id = (values.id ?? path.parse(file).name).toLowerCase().replace(/[^a-z0-9]+/g, "-");
if (list.some((shot) => shot.id === id)) throw new Error(`"${id}" already exists, pass another --id`);

const from = values.from ?? nextFreeMonday();
if (new Date(from).getUTCDay() !== 1) throw new Error(`--from must be a Monday, got ${from}`);

mkdirSync(OUT, { recursive: true });
const isVideo = /\.(mov|mp4|m4v|webm)$/i.test(file);
const shot = isVideo ? await addVideo() : await addPhoto(file, PHOTO_WIDTHS);

list.push({
  id,
  kind: isVideo ? "video" : "photo",
  ...shot,
  focus: values.focus,
  from,
  ...(values.test ? { test: true } : {}),
});
list.sort((a, b) => a.from.localeCompare(b.from));
writeFileSync(LIST, `${JSON.stringify(list, null, 2)}\n`);
console.log(list.find((entry) => entry.id === id));

/** This week, or the week after the last planned shot. */
function nextFreeMonday() {
  const today = Date.parse(new Date().toISOString().slice(0, 10));
  const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * DAY_MS;
  const last = list.filter((entry) => !entry.test).at(-1);
  const next = last ? Math.max(monday, Date.parse(last.from) + 7 * DAY_MS) : monday;
  return new Date(next).toISOString().slice(0, 10);
}

async function addPhoto(input, targetWidths, samples = [input]) {
  const { autoOrient } = await sharp(input).metadata();
  const { width, height } = autoOrient;
  const widths = [...new Set(targetWidths.map((target) => Math.min(target, width)))];
  for (const target of widths) {
    await sharp(input)
      .autoOrient()
      .resize(target)
      .webp({ quality: 72 })
      .toFile(path.join(OUT, `${id}-${target}.webp`));
  }
  return { width, height, widths, looks: await measure(samples) };
}

async function addVideo() {
  const temp = mkdtempSync(path.join(tmpdir(), "background-"));
  try {
    const transfer = execFileSync(
      "ffprobe",
      ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer", "-of", "csv=p=0", file],
      { encoding: "utf8" },
    );
    // iPhones film in HDR by default, which looks washed out unless converted.
    const toSdr = /arib-std-b67|smpte2084/.test(transfer)
      ? "zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,"
      : "";
    const side = VIDEO_LONG_SIDE;
    const scale = `scale='if(gt(iw,ih),min(${side},iw),-2)':'if(gt(iw,ih),-2,min(${side},ih))'`;
    const duration = Math.min(
      Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file])),
      VIDEO_MAX_SECONDS,
    );
    const fade = LOOP_FADE_SECONDS;
    const output = path.join(OUT, `${id}.mp4`);
    // The clip starts one fade in, and ends by fading into that skipped start.
    const loop = [
      `[0:v]${toSdr}${scale},fps=fps='min(source_fps,30)',format=yuv420p,split[a][b]`,
      `[a]trim=${fade}:${duration},setpts=PTS-STARTPTS[body]`,
      `[b]trim=0:${fade},setpts=PTS-STARTPTS[head]`,
      `[body][head]xfade=duration=${fade}:offset=${duration - 2 * fade}[out]`,
    ].join(";");
    ffmpeg(
      "-i", file, "-filter_complex", loop, "-map", "[out]", "-an", "-map_metadata", "-1",
      "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-maxrate", "1800k", "-bufsize", "3600k",
      "-movflags", "+faststart", output,
    );
    ffmpeg("-i", output, "-vf", "fps=1", path.join(temp, "%03d.png"));
    const samples = readdirSync(temp).sort().map((name) => path.join(temp, name));
    // fps=1 can start mid-second: the poster has to be the very first frame.
    const poster = path.join(temp, "poster.png");
    ffmpeg("-i", output, "-frames:v", "1", poster);
    const { width } = await sharp(poster).metadata();
    return await addPhoto(poster, [width], samples);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

function ffmpeg(...args) {
  execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });
}

/**
 * For each kind of screen: the text colour ("light" or "dark") that suits what
 * is behind it, how strong the veil under the text must be, and the shot's
 * average colour.
 */
async function measure(inputs) {
  const looks = {};
  for (const [name, screen] of Object.entries(SCREENS)) {
    // How strong a veil each text colour needs: for the worst areas, and on average.
    const worst = { light: 0, dark: 0 };
    const mean = { light: 0, dark: 0 };
    const sum = [0, 0, 0];
    let count = 0;
    for (const input of inputs) {
      const framed = await frame(input, screen);
      const [left, top, right, bottom] = screen.text;
      const pixels = await sharp(framed, { raw: { width: screen.width, height: screen.height, channels: 3 } })
        .extract({
          left: Math.round(left * screen.width),
          top: Math.round(top * screen.height),
          width: Math.round((right - left) * screen.width),
          height: Math.round((bottom - top) * screen.height),
        })
        // Average over about the width of a letter's stroke gap.
        .blur(2)
        .raw()
        .toBuffer();
      const levels = [];
      for (let i = 0; i < pixels.length; i += 3) {
        const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
        sum[0] += r;
        sum[1] += g;
        sum[2] += b;
        levels.push(0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b));
      }
      count += levels.length;
      levels.sort((a, b) => a - b);
      for (const [text, percentile] of [["light", 0.98], ["dark", 0.02]]) {
        worst[text] = Math.max(worst[text], veilFor(text, levels[Math.floor(levels.length * percentile)]));
        mean[text] += levels.reduce((total, level) => total + veilFor(text, level), 0) / levels.length;
      }
    }
    // Judged on average, so that a snowy peak doesn't decide for a whole lake.
    const text = mean.light <= mean.dark ? "light" : "dark";
    looks[name] = {
      text,
      veil: Math.ceil(worst[text] * 100) / 100,
      color: `#${sum.map((total) => Math.round(total / count).toString(16).padStart(2, "0")).join("")}`,
    };
  }
  return looks;
}

/** Opacity the veil needs, black under light text or white under dark text. */
function veilFor(text, luminance) {
  const level = toSrgb(luminance);
  const target = toSrgb(TARGET[text]);
  return Math.max(0, text === "light" ? 1 - target / Math.max(level, target) : (target - level) / (1 - level));
}

/** The shot as `object-fit: cover` and `object-position` show it. */
async function frame(input, screen) {
  const { autoOrient } = await sharp(input).metadata();
  const scale = Math.max(screen.width / autoOrient.width, screen.height / autoOrient.height);
  const width = Math.round(autoOrient.width * scale);
  const height = Math.round(autoOrient.height * scale);
  const [x, y] = values.focus.split(" ").map((value) => parseFloat(value) / 100);
  return sharp(input)
    .autoOrient()
    .resize(width, height, { fit: "fill" })
    .toColourspace("srgb")
    .removeAlpha()
    .extract({
      left: Math.round((width - screen.width) * x),
      top: Math.round((height - screen.height) * y),
      width: screen.width,
      height: screen.height,
    })
    .raw()
    .toBuffer();
}

function toLinear(value) {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function toSrgb(linear) {
  return linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055;
}
