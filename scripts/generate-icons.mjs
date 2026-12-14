// Generates the app icons from Marea's brand mark: a bone moon whose lower half
// breaks into lines of water, on the night background (#0a0a0b and #eeeae2).
// The App Store artwork and Icon Composer layer live outside the repo; this
// script covers the web icons.
//
//   node scripts/generate-icons.mjs
//
// Uses sharp, which Next.js installs for image optimization. Writes:
//   app/icon.svg          favicon for modern browsers (Next.js file convention)
//   app/favicon.ico       16, 32 and 48 px fallback (Next.js file convention)
//   app/apple-icon.png    180 px home screen icon (Next.js file convention)
//   public/icons/icon-{192,512}.png           manifest icons, purpose "any"
//   public/icons/icon-maskable-{192,512}.png  manifest icons, purpose "maskable"
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BACKGROUND = "#0a0a0b";
const MARK = "#eeeae2";

/** The water lines of the full mark: [offset below the centre, thickness], as fractions of the radius. */
const WAVES = [
  [0.12, 0.075],
  [0.395, 0.1013],
  [0.6462, 0.1367],
];
/** Below 64 px the curves turn grey, so the small mark has two straight lines on the 16 px grid. */
const STRAIGHT = [
  [1 / 7, 1 / 7],
  [3 / 7, 1 / 7],
];

/** A band across the 1024 box, gently curved like a wave when `wave` is true. */
function band(y, thickness, wave) {
  const points = [];
  for (let x = 0; x <= 1024; x += 16) {
    points.push([x, wave ? y + 10 * Math.sin((2 * Math.PI * x) / 640 + 0.6) : y]);
  }
  const top = points.map(([x, py]) => `${x} ${py.toFixed(1)}`);
  const bottom = points.reverse().map(([x, py]) => `${x} ${(py + thickness).toFixed(1)}`);
  return `<path d="M${top.join(" L")} L${bottom.join(" L")} Z" fill="black"/>`;
}

/**
 * @param {object} options
 * @param {number} options.cy moon centre in the 1024 box
 * @param {number} options.r moon radius in the 1024 box
 * @param {boolean} options.small the simplified mark for small sizes
 * @param {number} options.corner background corner radius (0 for full bleed)
 */
function svg({ cy, r, small, corner }) {
  const cuts = (small ? STRAIGHT : WAVES).map(([at, thickness]) => band(cy + at * r, thickness * r, !small)).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs>
    <mask id="water" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
      <rect width="1024" height="1024" fill="white"/>
      ${cuts}
    </mask>
  </defs>
  <rect width="1024" height="1024" rx="${corner}" fill="${BACKGROUND}"/>
  <circle cx="512" cy="${cy}" r="${r}" fill="${MARK}" mask="url(#water)"/>
</svg>
`;
}

const small = svg({ cy: 512, r: 448, small: true, corner: 224 });
const rounded = svg({ cy: 500, r: 300, small: false, corner: 224 });
const fullBleed = svg({ cy: 500, r: 300, small: false, corner: 0 });
// Maskable icons keep the mark inside the central 80% safe zone.
const maskable = svg({ cy: 505, r: 270, small: false, corner: 0 });

const png = (source, size) => sharp(Buffer.from(source)).resize(size, size).png().toBuffer();

/** An ICO file holding PNG images, which every current browser accepts. */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + images.length * 16;
  for (const { size, data } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt16LE(1, 4); // colour planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...images.map((image) => image.data)]);
}

async function write(path, data) {
  const target = join(ROOT, path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, data);
  console.log(`wrote ${path}`);
}

await write("app/icon.svg", small);
await write(
  "app/favicon.ico",
  ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(small, size) }))))
);
await write("app/apple-icon.png", await png(fullBleed, 180));
for (const size of [192, 512]) {
  await write(`public/icons/icon-${size}.png`, await png(rounded, size));
  await write(`public/icons/icon-maskable-${size}.png`, await png(maskable, size));
}
