// Prepares a photo or a video for the weekly background and adds it to the set.
//
//   pnpm background <file> [--id name] [--from YYYY-MM-DD] [--focus "50% 30%"] [--test]
//
// Location and other metadata are stripped. Videos need ffmpeg: they lose their
// sound and are cut to 12 s.
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "public/backgrounds");
const LIST = path.join(ROOT, "lib/backgrounds/shots.json");
const PHOTO_WIDTHS = [1080, 1920, 2880];
const VIDEO_SECONDS = 12;
const VIDEO_LONG_SIDE = 1920;
// Brightest background (relative luminance) that keeps the site's dimmest text,
// white at 85 %, above the WCAG AA contrast of 4.5.
const MAX_LUMINANCE = 0.13;
const MIN_SCRIM = 0.25;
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
  return { width, height, widths, ...(await measure(samples)) };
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
    const output = path.join(OUT, `${id}.mp4`);
    ffmpeg(
      "-i", file, "-t", String(VIDEO_SECONDS), "-an", "-map_metadata", "-1",
      "-vf", `${toSdr}${scale},format=yuv420p`, "-r", "30",
      "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-maxrate", "4M", "-bufsize", "8M",
      "-movflags", "+faststart", output,
    );
    ffmpeg("-i", output, "-vf", "fps=1", path.join(temp, "%03d.png"));
    const poster = path.join(temp, "001.png");
    const samples = Array.from({ length: VIDEO_SECONDS }, (_, index) =>
      path.join(temp, `${String(index + 1).padStart(3, "0")}.png`),
    ).filter((frame) => {
      try {
        return readFileSync(frame).length > 0;
      } catch {
        return false;
      }
    });
    const { width } = await sharp(poster).metadata();
    return await addPhoto(poster, [width], samples);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

function ffmpeg(...args) {
  execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });
}

/** How much to darken the shot, from its brightest areas, and its colour. */
async function measure(inputs) {
  let brightest = 0;
  const sum = [0, 0, 0];
  let count = 0;
  for (const input of inputs) {
    const pixels = await sharp(input)
      .autoOrient()
      .resize(400)
      .toColourspace("srgb")
      .removeAlpha()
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
    brightest = Math.max(brightest, levels[Math.floor(levels.length * 0.99)]);
  }
  const needed = 1 - toSrgb(MAX_LUMINANCE) / toSrgb(Math.max(brightest, MAX_LUMINANCE));
  const scrim = Math.max(MIN_SCRIM, Math.ceil(needed * 100) / 100);
  const color = sum
    .map((total) => Math.round((total / count) * (1 - scrim)).toString(16).padStart(2, "0"))
    .join("");
  return { color: `#${color}`, scrim };
}

function toLinear(value) {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function toSrgb(linear) {
  return linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055;
}
