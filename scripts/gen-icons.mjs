// Génère les icônes PNG de la PWA (et les écrans de lancement iOS) à partir d'un SVG de Souffle : fond ciel, nuage souriant.
// Usage : npm run gen:icons   (utilise `sharp`, déjà installé). Les PNG produits sont versionnés.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const iconsDir = join(root, "public", "icons");
const splashDir = join(iconsDir, "splash");
mkdirSync(splashDir, { recursive: true });

const INK = "#1B2B4B";

// Souffle (forme de base, humeur « content ») : mêmes formes que src/art/render.ts, dans le repère 200 x 178.
const SOUFFLE = `
  <ellipse cx="100" cy="158" rx="52" ry="6" fill="${INK}" opacity=".14"/>
  <g fill="#C9DAF0" stroke="#C9DAF0" stroke-width="9" stroke-linejoin="round">
    <circle cx="66" cy="96" r="28"/><circle cx="100" cy="78" r="38"/><circle cx="136" cy="96" r="30"/><rect x="44" y="100" width="112" height="48" rx="24"/>
    <ellipse cx="40" cy="126" rx="10" ry="7" transform="rotate(25 40 126)"/><ellipse cx="160" cy="126" rx="10" ry="7" transform="rotate(-25 160 126)"/>
  </g>
  <g fill="#FFFFFF">
    <circle cx="66" cy="96" r="28"/><circle cx="100" cy="78" r="38"/><circle cx="136" cy="96" r="30"/><rect x="44" y="100" width="112" height="48" rx="24"/>
    <ellipse cx="40" cy="126" rx="10" ry="7" transform="rotate(25 40 126)"/><ellipse cx="160" cy="126" rx="10" ry="7" transform="rotate(-25 160 126)"/>
  </g>
  <ellipse cx="64" cy="124" rx="9" ry="6" fill="#FF9FB5" opacity=".7"/><ellipse cx="136" cy="124" rx="9" ry="6" fill="#FF9FB5" opacity=".7"/>
  <ellipse cx="80" cy="108" rx="8" ry="11" fill="${INK}"/><circle cx="77.5" cy="103.5" r="3.2" fill="#fff"/>
  <ellipse cx="120" cy="108" rx="8" ry="11" fill="${INK}"/><circle cx="117.5" cy="103.5" r="3.2" fill="#fff"/>
  <path d="M90 123 Q100 134 110 123" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;

/** Centre du dessin de Souffle (corps + bras) dans son repère. */
const CX = 100;
const CY = 96;

/**
 * SVG carré ou rectangulaire : ciel, soleil, petits nuages, Souffle centré.
 * `width` = largeur occupée par Souffle, en fraction de la plus petite dimension.
 */
function scene(w, h, soufflePart, { dy = 0, extras = true } = {}) {
  const m = Math.min(w, h);
  const s = (m * soufflePart) / 140; // 140 = largeur du dessin (bras compris)
  const cx = w / 2;
  const cy = h / 2 + dy * m;
  const sun = extras
    ? `<circle cx="${w * 0.8}" cy="${h * 0.5 - m * 0.31}" r="${m * 0.15}" fill="#FFF1B8" opacity=".4"/>
       <circle cx="${w * 0.8}" cy="${h * 0.5 - m * 0.31}" r="${m * 0.085}" fill="#FFC53D"/>`
    : "";
  const cloud = (x, y, k, o) =>
    `<g transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity="${o}"><circle cx="0" cy="0" r="22"/><circle cx="26" cy="-10" r="28"/><circle cx="56" cy="2" r="20"/><rect x="-22" y="0" width="100" height="22" rx="11"/></g>`;
  const clouds = extras
    ? cloud(w * 0.08, h * 0.5 + m * 0.3, m / 420, 0.7) + cloud(w * 0.7, h * 0.5 + m * 0.36, m / 520, 0.55)
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8CD3FF"/><stop offset=".62" stop-color="#D9F1FF"/><stop offset="1" stop-color="#FFF4DA"/>
    </linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#sky)"/>
    ${sun}${clouds}
    <g transform="translate(${cx} ${cy}) scale(${s}) translate(${-CX} ${-CY})">${SOUFFLE}</g>
  </svg>`;
}

async function png(svg, file, size) {
  await sharp(Buffer.from(svg)).resize(size.w, size.h).png({ compressionLevel: 9 }).toFile(file);
  console.log("écrit", file.replace(root, "").replaceAll("\\", "/"));
}

// Icônes « any » : Souffle large (≈ 62 % de la largeur), plein cadre sans transparence.
for (const s of [192, 512]) await png(scene(512, 512, 0.62, { dy: 0.02 }), join(iconsDir, `icon-${s}.png`), { w: s, h: s });
// Maskable : tout le contenu reste dans le cercle de sécurité (80 % du centre), fond plein jusqu'aux bords.
await png(scene(512, 512, 0.46, { dy: 0.02, extras: false }), join(iconsDir, "icon-maskable-512.png"), { w: 512, h: 512 });
// iOS : 180 x 180, plein cadre (iOS arrondit lui-même les angles).
await png(scene(512, 512, 0.62, { dy: 0.02 }), join(iconsDir, "apple-touch-icon.png"), { w: 180, h: 180 });
// Favicons.
const fav = scene(512, 512, 0.7, { dy: 0.03, extras: false });
await png(fav, join(iconsDir, "favicon-32.png"), { w: 32, h: 32 });
await png(fav, join(iconsDir, "favicon-48.png"), { w: 48, h: 48 });

// favicon.ico : conteneur ICO enveloppant des PNG (32 et 48 px).
async function ico(sizes) {
  const images = await Promise.all(
    sizes.map((s) => sharp(Buffer.from(fav)).resize(s, s).png({ compressionLevel: 9 }).toBuffer()),
  );
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach((img, i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(sizes[i] % 256, o);
    head.writeUInt8(sizes[i] % 256, o + 1);
    head.writeUInt8(0, o + 2);
    head.writeUInt8(0, o + 3);
    head.writeUInt16LE(1, o + 4);
    head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(img.length, o + 8);
    head.writeUInt32LE(offset, o + 12);
    offset += img.length;
  });
  writeFileSync(join(root, "public", "favicon.ico"), Buffer.concat([head, ...images]));
  console.log("écrit /public/favicon.ico");
}
await ico([32, 48]);

// Écrans de lancement iOS (portrait) : [largeur px, hauteur px, ratio]. Largeur / hauteur CSS = px / ratio.
const SPLASH = [
  [750, 1334, 2],
  [828, 1792, 2],
  [1125, 2436, 3],
  [1170, 2532, 3],
  [1179, 2556, 3],
  [1284, 2778, 3],
  [1290, 2796, 3],
  [1206, 2622, 3],
  [1320, 2868, 3],
];
for (const [w, h] of SPLASH) {
  await png(scene(w, h, 0.4, { dy: -0.02 }), join(splashDir, `splash-${w}x${h}.png`), { w, h });
}
writeFileSync(
  join(root, "src", "app", "splash.json"),
  JSON.stringify(SPLASH.map(([w, h, r]) => ({ file: `/icons/splash/splash-${w}x${h}.png`, width: w / r, height: h / r, ratio: r })), null, 2) + "\n",
);
console.log("terminé.");
