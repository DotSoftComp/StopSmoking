// Collection « Animaux pastel » (10 créatures) et tenues gourmandes : dessins ajoutés à FORMS et OUTFITS. Voir docs/nuagedex/KAWAII-BRIEF.md.
import type { Form, Outfit } from "./types";

const INK = "#1B2B4B";

/** Arrondi à 0,1 pour garder des chaînes courtes. */
const n = (v: number): number => Math.round(v * 10) / 10;
const rad = (deg: number): number => (deg * Math.PI) / 180;

/** Vrai si (x, y) est dans le corps de nuage (cercles + rectangle arrondi). */
function inCloud(x: number, y: number): boolean {
  const c = (cx: number, cy: number, r: number) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
  if (c(66, 96, 28) || c(100, 78, 38) || c(136, 96, 30)) return true;
  if (y >= 100 && y <= 148 && x >= 44 && x <= 156) {
    // rectangle x44..156, y100..148, rx 24
    const dx = Math.max(0, 44 + 24 - x, x - (156 - 24));
    const dy = Math.max(0, y - (148 - 24));
    return dx * dx + dy * dy <= 24 * 24;
  }
  return false;
}

/** Rayon du contour du corps dans la direction `deg` (0 = droite, -90 = haut) depuis (cx, cy). */
function cloudRadius(cx: number, cy: number, deg: number): number {
  let r = 0;
  for (let t = 0; t < 110; t += 0.5) {
    if (inCloud(cx + t * Math.cos(rad(deg)), cy + t * Math.sin(rad(deg)))) r = t;
  }
  return r;
}

/** Piquants / pointes qui dépassent du contour du corps, entre deux angles. */
function spikes(a0: number, a1: number, count: number, out: number, halfW: number): string {
  const cx = 100;
  const cy = 94;
  let d = "";
  for (let i = 0; i < count; i++) {
    const a = a0 + ((a1 - a0) * i) / (count - 1);
    const r = cloudRadius(cx, cy, a);
    const tip = r + out * (i % 2 === 0 ? 1 : 0.78);
    const b0 = rad(a - halfW);
    const b1 = rad(a + halfW);
    const rb = r - 14;
    d += `M${n(cx + rb * Math.cos(b0))} ${n(cy + rb * Math.sin(b0))}L${n(cx + tip * Math.cos(rad(a)))} ${n(cy + tip * Math.sin(rad(a)))}L${n(cx + rb * Math.cos(b1))} ${n(cy + rb * Math.sin(b1))}Z`;
  }
  return d;
}

/** Une branchie plumeuse : tige + deux brindilles, côté gauche ; `mirror` la reflète à droite. */
function gill(rx: number, ry: number, tx: number, ty: number, mirror: boolean): { line: string; fill: string } {
  const X = (x: number) => (mirror ? 200 - x : x);
  const dx = tx - rx;
  const dy = ty - ry;
  const len = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  let d = `M${X(rx)} ${ry}L${X(tx)} ${ty}`;
  for (const [t, l] of [
    [0.5, 13],
    [0.78, 10],
  ] as const) {
    const px = rx + dx * t;
    const py = ry + dy * t;
    for (const s of [-1, 1]) {
      const a = ang + s * rad(48);
      d += `M${X(px)} ${n(py)}L${X(px + l * Math.cos(a))} ${n(py + l * Math.sin(a))}`;
    }
  }
  void len;
  return {
    line: `<path d="${d}" fill="none" stroke="#E8708E" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    fill: `<path d="${d}" fill="none" stroke="#FF9DB4" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  };
}

const GILLS = [
  gill(58, 78, 20, 52, false),
  gill(54, 94, 12, 86, false),
  gill(56, 110, 20, 120, false),
  gill(58, 78, 20, 52, true),
  gill(54, 94, 12, 86, true),
  gill(56, 110, 20, 120, true),
];

/** Piquants du hérisson : fond (derrière le corps). */
const HEDGE_BACK = `<path d="${spikes(-205, 25, 17, 15, 11)}" fill="#B98E6E" stroke="#8E6A50" stroke-width="2.4" stroke-linejoin="round"/>`;

/** Capuche de piquants du hérisson : bord festonné autour du visage, découpée au contour du corps. */
function hedgeCap(): string {
  const yAt = (x: number) => 78 + Math.pow(Math.abs(x - 100) / 60, 2) * 30;
  const step = 16;
  let d = `M36 10L36 ${n(yAt(36))}`;
  for (let x = 36; x < 164; x += step) d += `A9 9 0 0 0 ${x + step} ${n(yAt(x + step))}`;
  d += "L164 10Z";
  // petites virgules de piquants sur la capuche
  let marks = "";
  const rows: [number, number][] = [
    [62, 62], [82, 52], [104, 50], [124, 54], [140, 66],
    [54, 82], [72, 72], [94, 66], [116, 68], [134, 80], [150, 94], [46, 100],
  ];
  for (const [x, y] of rows) marks += `M${x - 4} ${y + 3}Q${x} ${y - 5} ${x + 4} ${y + 3}`;
  const clip = `<clipPath id="ka-herisson-clip"><circle cx="66" cy="96" r="28"/><circle cx="100" cy="78" r="38"/><circle cx="136" cy="96" r="30"/></clipPath>`;
  return (
    clip +
    `<g clip-path="url(#ka-herisson-clip)"><path d="${d}" fill="#B98E6E"/><path d="${marks}" fill="none" stroke="#8E6A50" stroke-width="2.4" stroke-linecap="round"/></g>`
  );
}

/** Spirale de sucette (coordonnées locales, centre 0,0). */
function spiral(turns: number, r: number, color: string, width: number): string {
  let d = "";
  const steps = turns * 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2 - Math.PI / 2;
    const rr = r * t;
    d += `${i === 0 ? "M" : "L"}${n(rr * Math.cos(a))} ${n(rr * Math.sin(a))}`;
  }
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** Perles du collier de bonbons le long d'une courbe de Bézier quadratique. */
function candyBeads(): string {
  const P0 = [56, 131];
  const P1 = [100, 172];
  const P2 = [144, 131];
  const colors = ["#FF8FB1", "#FFD36B", "#7FD8C3", "#A99BFF", "#7CC4FF"];
  const strokes = ["#E0608A", "#E0A92B", "#3FB59C", "#7A68E0", "#4A9BE0"];
  const count = 11;
  let out = "";
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = (1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0];
    const y = (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1];
    if (i === 5) continue;
    const k = i % colors.length;
    out += `<circle cx="${n(x)}" cy="${n(y)}" r="5.6" fill="${colors[k]}" stroke="${INK}" stroke-width="1.6"/><path d="M${n(x - 2.6)} ${n(y - 1.4)}Q${n(x - 1.8)} ${n(y - 3.4)} ${n(x + 0.4)} ${n(y - 3.6)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>`;
    void strokes;
  }
  return out;
}

/** Rayures en spirale de la corne (triangle de base 92..108 en y 46, pointe en y 4). */
function hornStripes(): string {
  let d = "";
  for (let y = 12; y < 44; y += 7.5) {
    const hw = (8 * (y - 4)) / 42;
    const hw2 = (8 * (y + 5 - 4)) / 42;
    d += `M${n(100 - hw)} ${n(y + 4)}L${n(100 + hw2)} ${n(y - 1)}`;
  }
  return `<path d="${d}" fill="none" stroke="#E8A92E" stroke-width="2.2" stroke-linecap="round"/>`;
}

const teardrop = (x: number, y: number, rot: number, s: number, fill: string, stroke: string): string =>
  `<path d="M0 -9Q9 1 0 11Q-9 1 0 -9Z" transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" fill="${fill}" stroke="${stroke}" stroke-width="${n(2 / s)}" stroke-linejoin="round"/>`;

const MANE: [string, string][] = [
  ["#FFB3C6", "#F08CAA"],
  ["#FFD2A6", "#F0A878"],
  ["#FFF0A0", "#E8CC55"],
  ["#B8EBC8", "#7DCB98"],
  ["#B8DDFF", "#7DB4EA"],
  ["#D6C8FF", "#A896F0"],
];
function maneLocks(): string {
  const pts = [
    [60, 50, -50],
    [45, 65, -30],
    [36, 84, -12],
    [32, 104, 0],
    [34, 124, 12],
    [42, 141, 28],
  ];
  return pts
    .map(([x, y, r], i) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="15.5" transform="rotate(${r} ${x} ${y})" fill="${MANE[i][0]}" stroke="${MANE[i][1]}" stroke-width="2.4"/>`)
    .join("");
}

export const KAWAII_A_FORMS: Record<string, Form> = {
  // Panda : oreilles et taches noires, nez, pieds noirs.
  pandanuage: {
    tint: ["#FFFFFF", "#D5DDE8"],
    cheek: "#FFA9BE",
    part: '<circle cx="64" cy="53" r="13.5"/><circle cx="136" cy="53" r="13.5"/><ellipse cx="74" cy="151" rx="14" ry="8"/><ellipse cx="126" cy="151" rx="14" ry="8"/>',
    inner:
      '<circle cx="64" cy="52" r="12" fill="#4A5578"/><circle cx="136" cy="52" r="12" fill="#4A5578"/>' +
      '<circle cx="66" cy="49" r="3.4" fill="#fff" opacity=".22"/><circle cx="134" cy="49" r="3.4" fill="#fff" opacity=".22"/>' +
      '<ellipse cx="74" cy="153" rx="10.5" ry="5" fill="#4A5578"/><ellipse cx="126" cy="153" rx="10.5" ry="5" fill="#4A5578"/>' +
      '<ellipse cx="79" cy="109" rx="14" ry="17" transform="rotate(24 79 109)" fill="#4A5578"/><ellipse cx="121" cy="109" rx="14" ry="17" transform="rotate(-24 121 109)" fill="#4A5578"/>' +
      '<ellipse cx="100" cy="116" rx="5" ry="3.4" fill="#4A5578"/>',
  },

  // Loutre : museau crème, moustaches, queue plate, coquillage serré dans les pattes.
  loutrelle: {
    tint: ["#E6D2C0", "#B58E70"],
    cheek: "#F4A99A",
    part: '<circle cx="68" cy="55" r="9"/><circle cx="132" cy="55" r="9"/><ellipse cx="172" cy="146" rx="19" ry="7.5" transform="rotate(-14 172 146)"/>',
    inner:
      '<circle cx="68" cy="55" r="4.5" fill="#C99C82"/><circle cx="132" cy="55" r="4.5" fill="#C99C82"/>' +
      '<ellipse cx="100" cy="122" rx="23" ry="15" fill="#FAEEDF"/>' +
      '<ellipse cx="100" cy="115" rx="6" ry="4" fill="#6B4A38"/><ellipse cx="98.4" cy="113.8" rx="1.8" ry="1" fill="#fff" opacity=".7"/>' +
      '<g fill="#B58E70"><circle cx="89" cy="123" r="1.3"/><circle cx="84" cy="127" r="1.3"/><circle cx="111" cy="123" r="1.3"/><circle cx="116" cy="127" r="1.3"/></g>' +
      '<path d="M78 124L54 121M78 129L54 133M122 124L146 121M122 129L146 133" fill="none" stroke="#B58E70" stroke-width="2.3" stroke-linecap="round"/>',
    top:
      '<path d="M100 157C86 155 80 147 82 141Q92 135 100 137Q108 135 118 141C120 147 114 155 100 157Z" fill="#FFE3E8" stroke="#E4A0B4" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M100 156L91 141M100 156L100 137M100 156L109 141M100 156L84 145M100 156L116 145" fill="none" stroke="#E4A0B4" stroke-width="1.6" stroke-linecap="round"/>' +
      '<ellipse cx="86" cy="147" rx="7" ry="5.5" fill="#E6D2C0" stroke="#B58E70" stroke-width="2.2"/><ellipse cx="114" cy="147" rx="7" ry="5.5" fill="#E6D2C0" stroke="#B58E70" stroke-width="2.2"/>',
  },

  // Renard : oreilles pointues à bouts foncés, mentonnière crème, grande queue à bout blanc.
  renardine: {
    tint: ["#FFD9B3", "#F0A25E"],
    cheek: "#FF9F95",
    part:
      '<path d="M65 68L66 24L98 48Z"/><path d="M135 68L134 24L102 48Z"/>' +
      '<ellipse cx="175" cy="120" rx="13.5" ry="30" transform="rotate(25 175 120)"/>',
    inner:
      '<path d="M66 24L66.6 42L84.6 41Z" fill="#8A5A3C"/><path d="M134 24L133.4 42L115.4 41Z" fill="#8A5A3C"/>' +
      '<path d="M72 60L71 46L84 52Z" fill="#FFF1E0"/><path d="M128 60L129 46L116 52Z" fill="#FFF1E0"/>' +
      '<clipPath id="ka-renardine-tail"><ellipse cx="175" cy="120" rx="13.5" ry="30" transform="rotate(25 175 120)"/></clipPath>' +
      '<g clip-path="url(#ka-renardine-tail)"><circle cx="188.5" cy="92" r="15" fill="#fff"/></g>' +
      '<path d="M50 117Q62 111 78 118Q90 123 100 121Q110 123 122 118Q138 111 150 117Q142 140 100 151Q58 140 50 117Z" fill="#FFF3E6"/>' +
      '<ellipse cx="100" cy="116" rx="5" ry="3.4" fill="#6B4630"/><ellipse cx="98.6" cy="114.9" rx="1.5" ry=".9" fill="#fff" opacity=".7"/>',
  },

  // Poussin : houppette, petit bec orange, pieds orange.
  poussinet: {
    tint: ["#FFF3B0", "#F0D060"],
    cheek: "#FFAE85",
    part: '<ellipse cx="100" cy="35" rx="5" ry="12"/><ellipse cx="90" cy="39" rx="4.5" ry="10" transform="rotate(-28 90 39)"/><ellipse cx="110" cy="39" rx="4.5" ry="10" transform="rotate(28 110 39)"/>',
    inner:
      '<path d="M91 113Q100 107 109 113Q106 122 100 123Q94 122 91 113Z" fill="#FFA94D" stroke="#E8832E" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M96 112.5Q100 111 104 112.5" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>' +
      '<g fill="#FFA94D" stroke="#E8832E" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M72 148L72 154L68 158M79 149L79 156M86 148L86 154L90 158"/><path d="M114 148L114 154L110 158M121 149L121 156M128 148L128 154L132 158"/></g>' +
      '<path d="M66 82Q72 78 80 80M120 80Q128 78 134 82" fill="none" stroke="#F0D060" stroke-width="2.6" stroke-linecap="round" opacity=".0"/>',
  },

  // Hérisson : dos de piquants arrondis bruns, visage crème, petit nez.
  herissonge: {
    tint: ["#F3E6D8", "#C7A58A"],
    cheek: "#F4A59B",
    back: HEDGE_BACK,
    part: '<circle cx="58" cy="66" r="8.5"/><circle cx="142" cy="66" r="8.5"/>',
    inner:
      '<circle cx="58" cy="66" r="4.2" fill="#F2C4B0"/><circle cx="142" cy="66" r="4.2" fill="#F2C4B0"/>' +
      hedgeCap() +
      '<ellipse cx="100" cy="117" rx="5.6" ry="4" fill="#6B4A38"/><ellipse cx="98.2" cy="115.6" rx="1.8" ry="1.1" fill="#fff" opacity=".75"/>',
  },

  // Axolotl : trois branchies plumeuses corail de chaque côté, grand sourire, petite queue.
  axolotlette: {
    tint: ["#FFD6E3", "#F5A3C0"],
    cheek: "#FF8FA6",
    back: GILLS.map((g) => g.line).join("") + GILLS.map((g) => g.fill).join(""),
    part: '<ellipse cx="167" cy="145" rx="17" ry="7" transform="rotate(-16 167 145)"/><ellipse cx="76" cy="151" rx="11" ry="6"/><ellipse cx="124" cy="151" rx="11" ry="6"/>',
    inner:
      '<g fill="#F5A3C0" opacity=".55"><circle cx="86" cy="66" r="2.2"/><circle cx="100" cy="60" r="2.6"/><circle cx="114" cy="66" r="2.2"/><circle cx="72" cy="80" r="1.8"/><circle cx="128" cy="80" r="1.8"/></g>' +
      '<path d="M96 54Q100 48 104 54" fill="none" stroke="#FFF4F8" stroke-width="3" stroke-linecap="round" opacity=".9"/>',
  },

  // Alpaga : grosse touffe de laine, longues oreilles, laine bouclée.
  alpagnuage: {
    tint: ["#FFF3E0", "#E3C9A6"],
    cheek: "#F6A9A0",
    part:
      '<ellipse cx="61" cy="52" rx="6.5" ry="17" transform="rotate(-24 61 52)"/><ellipse cx="139" cy="52" rx="6.5" ry="17" transform="rotate(24 139 52)"/>' +
      '<circle cx="100" cy="30" r="17"/><circle cx="80" cy="38" r="14.5"/><circle cx="120" cy="38" r="14.5"/><circle cx="66" cy="62" r="9"/><circle cx="134" cy="62" r="9"/>' +
      '<circle cx="58" cy="144" r="10"/><circle cx="78" cy="153" r="9"/><circle cx="122" cy="153" r="9"/><circle cx="142" cy="144" r="10"/>',
    inner:
      '<ellipse cx="61" cy="52" rx="3" ry="11" transform="rotate(-24 61 52)" fill="#F7C1BC"/><ellipse cx="139" cy="52" rx="3" ry="11" transform="rotate(24 139 52)" fill="#F7C1BC"/>' +
      '<g fill="none" stroke="#E3C9A6" stroke-width="2.6" stroke-linecap="round"><path d="M94 26Q100 18 108 24Q112 30 105 33"/><path d="M72 36Q78 28 86 33Q88 39 82 41"/><path d="M114 40Q120 33 127 37Q129 43 123 45"/><path d="M56 136Q62 130 68 136Q66 142 60 141"/><path d="M132 136Q138 130 144 136Q142 142 136 141"/><path d="M82 146Q88 142 92 148"/><path d="M108 148Q112 142 118 146"/></g>' +
      '<ellipse cx="100" cy="123" rx="16" ry="11" fill="#FFE8CF"/><ellipse cx="100" cy="116" rx="5" ry="3.4" fill="#8A6A52"/>',
  },

  // Capybara : museau carré arrondi, petites oreilles, air serein, yuzu sur la tête.
  capybarou: {
    tint: ["#E9CBA7", "#B88E61"],
    cheek: "#F2A28E",
    part: '<ellipse cx="63" cy="56" rx="8" ry="5.5" transform="rotate(-35 63 56)"/><ellipse cx="137" cy="56" rx="8" ry="5.5" transform="rotate(35 137 56)"/>',
    inner:
      '<ellipse cx="63" cy="56.5" rx="3.8" ry="2.6" transform="rotate(-35 63 56.5)" fill="#9C7249"/><ellipse cx="137" cy="56.5" rx="3.8" ry="2.6" transform="rotate(35 137 56.5)" fill="#9C7249"/>' +
      '<rect x="72" y="112" width="56" height="33" rx="15" fill="#F6E1C3"/>' +
      '<ellipse cx="100" cy="115.5" rx="11" ry="5" fill="#7A5538"/><ellipse cx="96.5" cy="114" rx="3" ry="1.3" fill="#fff" opacity=".6"/>',
    top:
      '<path d="M100 22Q96 12 88 10Q92 20 100 22Z" fill="#6FD9A4" stroke="#3FA773" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M100 22Q106 13 114 14Q110 22 100 22Z" fill="#4CC38A" stroke="#3FA773" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<ellipse cx="100" cy="33" rx="15" ry="12.5" fill="#FFD84D" stroke="#E0A800" stroke-width="2.2"/>' +
      '<path d="M90 28Q93 24 98 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>' +
      '<g fill="#E0A800" opacity=".5"><circle cx="106" cy="30" r=".9"/><circle cx="109" cy="35" r=".9"/><circle cx="102" cy="38" r=".9"/><circle cx="95" cy="36" r=".9"/><circle cx="104" cy="25" r=".9"/></g>',
  },

  // Licorne : corne spiralée dorée, crinière et queue arc-en-ciel pastel, étoile sur la joue.
  licornuage: {
    tint: ["#FFFFFF", "#E3D6FF"],
    cheek: "#FFA9C6",
    back:
      maneLocks() +
      '<g fill="none" stroke-linecap="round"><path d="M150 138C176 142 192 126 184 106" stroke="#B8DDFF" stroke-width="15"/><path d="M150 138C176 142 192 126 184 106" stroke="#7DB4EA" stroke-width="17" opacity=".0"/><path d="M150 134C172 136 184 122 178 106" stroke="#FFF0A0" stroke-width="9"/><path d="M150 131C166 131 175 122 172 110" stroke="#FFB3C6" stroke-width="5"/></g>',
    part: '<path d="M70 62L69 34L90 48Z"/><path d="M130 62L131 34L110 48Z"/>',
    inner: '<path d="M74 56L74 42L85 49Z" fill="#E9DDFF"/><path d="M126 56L126 42L115 49Z" fill="#E9DDFF"/>',
    top:
      `<defs><linearGradient id="ka-licornuage-horn" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FFC53D"/><stop offset="1" stop-color="#FFF2A8"/></linearGradient></defs>` +
      `<path d="M92 47L100 4L108 47Z" fill="url(#ka-licornuage-horn)" stroke="#E8A92E" stroke-width="2.2" stroke-linejoin="round"/>` +
      hornStripes() +
      teardrop(84, 58, 24, 0.95, "#FFB3C6", "#F08CAA") +
      teardrop(76, 62, 40, 0.8, "#B8DDFF", "#7DB4EA") +
      teardrop(91, 60, 8, 0.78, "#FFF0A0", "#E8CC55") +
      '<path d="M138 116.5L140.2 121L145 121.6L141.5 124.8L142.4 129.5L138 127.2L133.6 129.5L134.5 124.8L131 121.6L135.8 121Z" fill="#FFD76A" stroke="#E8A92E" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M176 46L177.8 50.2L182 52L177.8 53.8L176 58L174.2 53.8L170 52L174.2 50.2Z" fill="#FFD76A" stroke="#E8A92E" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M26 40L27.4 43.6L31 45L27.4 46.4L26 50L24.6 46.4L21 45L24.6 43.6Z" fill="#fff" stroke="#B9A6F0" stroke-width="1.2" stroke-linejoin="round"/>',
  },

  // Caneton : bec plat orange, petite mèche, bottes de pluie bleues.
  canardeau: {
    tint: ["#FFF6B8", "#F0D463"],
    cheek: "#FFAE85",
    part: '<path d="M97 42Q92 26 104 22Q101 30 105 36Q107 40 106 43Z"/><ellipse cx="164" cy="140" rx="10" ry="5.5" transform="rotate(-35 164 140)"/>',
    inner:
      '<path d="M88 113Q100 107 112 113Q118 118 111 121.5Q100 124 89 121.5Q82 118 88 113Z" fill="#FFA94D" stroke="#E8832E" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="95" cy="116" r="1.2" fill="#E8832E"/><circle cx="105" cy="116" r="1.2" fill="#E8832E"/>' +
      '<path d="M91 113Q98 110 104 110.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>',
    top:
      '<g stroke="#2F7BD0" stroke-width="2.2" stroke-linejoin="round"><path d="M70 143L90 143L90 153Q92 158.5 85 158.5L70 158.5Q66.5 158.5 67.5 154L70 151Z" fill="#5BB4FF"/><path d="M110 143L130 143L130 153Q133.5 158.5 128 158.5L113 158.5Q108 158.5 110 153Z" fill="#5BB4FF"/></g>' +
      '<rect x="69" y="141" width="22" height="6" rx="2.5" fill="#B7E0FF" stroke="#2F7BD0" stroke-width="2"/><rect x="109" y="141" width="22" height="6" rx="2.5" fill="#B7E0FF" stroke="#2F7BD0" stroke-width="2"/>' +
      '<path d="M74 150Q74 154 76 156M114 150Q114 154 116 156" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".65"/>',
  },
};

export const KAWAII_A_OUTFITS: Record<string, Outfit> = {
  // Grand nœud lavande et rose posé sur le côté de la tête.
  bowpastel: {
    slot: "hat",
    front:
      '<g transform="translate(128 50) rotate(-14)">' +
      `<path d="M-14 10L-26 30L-14 27L-8 34Z" fill="#FF9FC0" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M14 10L26 30L14 27L8 34Z" fill="#FF9FC0" stroke="${INK}" stroke-width="2" stroke-linejoin="round" transform="translate(0 0)"/>` +
      `<path d="M-6 0C-14 -16 -34 -18 -34 -2C-34 14 -14 14 -6 0Z" fill="#B7A6FF" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
      `<path d="M6 0C14 -16 34 -18 34 -2C34 14 14 14 6 0Z" fill="#B7A6FF" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
      '<path d="M-10 -1C-15 -9 -26 -10 -27 -3" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>' +
      '<path d="M-8 2Q-18 6 -26 0M8 2Q18 6 26 0" fill="none" stroke="#8E7CFF" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>' +
      `<ellipse cx="0" cy="0" rx="7" ry="8.5" fill="#FF9FC0" stroke="${INK}" stroke-width="2.2"/>` +
      '<circle cx="-2" cy="-3" r="1.8" fill="#fff" opacity=".7"/></g>',
  },

  // Bonnet-fraise : dôme rouge à graines, collerette de feuilles vertes.
  strawberryhat: {
    slot: "hat",
    front:
      `<path d="M64 66Q56 38 76 28Q100 18 124 28Q144 38 136 66Q100 76 64 66Z" fill="#FF6B86" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
      '<path d="M72 58Q66 42 78 34" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".45"/>' +
      '<g fill="#FFF1A8" stroke="#E0A93A" stroke-width="1"><path d="M0 -3Q2.6 0 0 3Q-2.6 0 0 -3Z" transform="translate(88 44)"/><path d="M0 -3Q2.6 0 0 3Q-2.6 0 0 -3Z" transform="translate(104 40)"/><path d="M0 -3Q2.6 0 0 3Q-2.6 0 0 -3Z" transform="translate(119 46)"/><path d="M0 -3Q2.6 0 0 3Q-2.6 0 0 -3Z" transform="translate(76 54)"/><path d="M0 -3Q2.6 0 0 3Q-2.6 0 0 -3Z" transform="translate(96 54)"/><path d="M0 -3Q2.6 0 0 3Q-2.6 0 0 -3Z" transform="translate(112 57)"/><path d="M0 -3Q2.6 0 0 3Q-2.6 0 0 -3Z" transform="translate(127 58)"/><path d="M0 -3Q2.6 0 0 3Q-2.6 0 0 -3Z" transform="translate(86 64)"/><path d="M0 -3Q2.6 0 0 3Q-2.6 0 0 -3Z" transform="translate(104 66)"/></g>' +
      `<g fill="#4CC38A" stroke="${INK}" stroke-width="2" stroke-linejoin="round"><path d="M100 30Q82 28 70 14Q88 12 100 30Z"/><path d="M100 30Q118 28 130 14Q112 12 100 30Z"/><path d="M100 30Q90 12 100 -4Q110 12 100 30Z" fill="#6FD9A4"/></g>` +
      '<path d="M97 22Q96 12 99 4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>',
  },

  // Deux cerises sur leur tige, feuille verte.
  cherries: {
    slot: "hat",
    front:
      '<path d="M86 38Q88 16 104 4M116 42Q114 20 104 4" fill="none" stroke="#5E9A5D" stroke-width="3" stroke-linecap="round"/>' +
      `<path d="M104 5Q116 -4 130 4Q118 14 104 5Z" fill="#6FD9A4" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
      '<path d="M106 5Q116 4 126 5" fill="none" stroke="#3FA773" stroke-width="1.4" stroke-linecap="round"/>' +
      `<circle cx="86" cy="42" r="11.5" fill="#FF5C7A" stroke="${INK}" stroke-width="2.2"/><circle cx="116" cy="46" r="11.5" fill="#FF5C7A" stroke="${INK}" stroke-width="2.2"/>` +
      '<ellipse cx="81.5" cy="37.5" rx="3" ry="4.4" transform="rotate(35 81.5 37.5)" fill="#fff" opacity=".75"/><ellipse cx="111.5" cy="41.5" rx="3" ry="4.4" transform="rotate(35 111.5 41.5)" fill="#fff" opacity=".75"/>' +
      `<path d="M86 31.4Q86 34 86 34M116 35.4Q116 38 116 38" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`,
  },

  // Rang de bonbons ronds pastel multicolores, avec un bonbon enrubanné au centre.
  candynecklace: {
    slot: "neck",
    front:
      '<path d="M56 131Q100 172 144 131" fill="none" stroke="#8A97B8" stroke-width="1.6" stroke-linecap="round"/>' +
      candyBeads() +
      `<g transform="translate(100 152)"><path d="M-6 0L-15 -6L-15 6Z" fill="#FF8FB1" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 0L15 -6L15 6Z" fill="#FF8FB1" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><ellipse cx="0" cy="0" rx="8" ry="6.5" fill="#FFE27A" stroke="${INK}" stroke-width="1.8"/><path d="M-4 -2L3 2M-1 -4L5 0" stroke="#FF8FB1" stroke-width="1.6" stroke-linecap="round"/></g>`,
  },

  // Macaron rose et crème tenu à la main.
  macaron: {
    slot: "held",
    front:
      '<g transform="translate(166 106) rotate(10)">' +
      `<path d="M-18 4Q-19 -16 0 -17Q19 -16 18 4Z" fill="#FFB3CC" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
      '<path d="M-12 -5Q-11 -11 -5 -12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>' +
      `<path d="M-17 4Q-14 9 -10 5Q-7 10 -3 5Q0 10 3 5Q7 10 10 5Q14 9 17 4L16 8Q12 13 8 9Q4 13 0 9Q-4 13 -8 9Q-12 13 -16 8Z" fill="#FFF6EA" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
      `<path d="M-17 9Q-18 20 0 21Q18 20 17 9Q8 13 0 13Q-8 13 -17 9Z" fill="#FFB3CC" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
      '<path d="M-14 12L-14 18M-8 13.5L-8 19.5M-2 14L-2 20M4 14L4 20M10 13.5L10 19M15 12L15 17" stroke="#F08CAA" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M22 -14L23.2 -10.8L26.4 -9.6L23.2 -8.4L22 -5.2L20.8 -8.4L17.6 -9.6L20.8 -10.8Z" fill="#FFD76A"/></g>',
  },

  // Cornet gaufré, boules menthe et rose, cerise.
  icecream: {
    slot: "held",
    front:
      '<g transform="translate(160 124) rotate(14)">' +
      `<clipPath id="ka-icecream-cone"><path d="M0 2L-14 -34L14 -34Z"/></clipPath>` +
      `<path d="M0 2L-14 -34L14 -34Z" fill="#F2C27A"/><g clip-path="url(#ka-icecream-cone)" stroke="#C98E3F" stroke-width="1.6" fill="none"><path d="M-22 -30L8 6M-22 -18L-2 6M-22 -6L-8 6M-8 -40L22 -4M8 -40L22 -22M-14 -40L22 2M6 -40L-22 -4"/><path d="M22 -30L-8 6M22 -18L2 6M22 -6L8 6"/></g>` +
      `<path d="M0 2L-14 -34L14 -34Z" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
      `<path d="M-17 -35Q-20 -45 -9 -49Q0 -52 9 -49Q20 -45 17 -35Q12 -30 8 -34Q4 -28 0 -34Q-4 -28 -8 -34Q-12 -30 -17 -35Z" fill="#9CE5C6" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
      `<circle cx="0" cy="-58" r="14" fill="#FFB3CC" stroke="${INK}" stroke-width="2.2"/>` +
      '<path d="M-8 -64Q-6 -69 -1 -70" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>' +
      '<path d="M-12 -44Q-10 -41 -9 -45" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>' +
      '<path d="M3 -72Q8 -80 14 -80" fill="none" stroke="#5E9A5D" stroke-width="2" stroke-linecap="round"/>' +
      `<circle cx="1" cy="-73" r="4.6" fill="#FF4F6D" stroke="${INK}" stroke-width="1.8"/><circle cx="-0.6" cy="-74.6" r="1.2" fill="#fff" opacity=".8"/></g>`,
  },

  // Grande sucette en spirale pastel.
  lollipop: {
    slot: "held",
    front:
      `<path d="M160 126L171 80" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M160 126L171 80" stroke="#FFF3E6" stroke-width="3" stroke-linecap="round"/>` +
      '<g transform="translate(173 58) rotate(12)">' +
      `<circle cx="0" cy="0" r="22" fill="#FFB3CC" stroke="${INK}" stroke-width="2.4"/>` +
      spiral(3.2, 17, "#B7A6FF", 5) +
      spiral(3.2, 17, "#FFF6EA", 1.8) +
      '<circle cx="0" cy="0" r="3.2" fill="#FFF0A0"/>' +
      '<path d="M-15 -9Q-10 -17 -2 -19" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/></g>' +
      `<g transform="translate(168 90) rotate(-14)"><path d="M0 0C-8 -8 -15 -3 -12 3C-9 8 -3 5 0 0Z" fill="#8E7CFF" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M0 0C8 -8 15 -3 12 3C9 8 3 5 0 0Z" fill="#8E7CFF" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="0" cy="0.5" r="2.6" fill="#FF9FC0" stroke="${INK}" stroke-width="1.6"/></g>`,
  },

  // Gobelet de bubble tea : thé au lait, perles de tapioca, grosse paille rose.
  bubbletea: {
    slot: "held",
    front:
      '<g transform="translate(166 100) rotate(8)">' +
      `<path d="M2 -6L12 -48" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M2 -6L12 -48" stroke="#FF8FA6" stroke-width="4.8" stroke-linecap="round"/><path d="M4.6 -17L7.6 -16.2M6.6 -26L9.6 -25.2M8.6 -35L11.6 -34.2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` +
      `<clipPath id="ka-bubbletea-cup"><path d="M-18 -10L18 -10L12 24Q0 28 -12 24Z"/></clipPath>` +
      `<path d="M-18 -10L18 -10L12 24Q0 28 -12 24Z" fill="#FFFFFF" fill-opacity=".6"/>` +
      '<g clip-path="url(#ka-bubbletea-cup)"><rect x="-20" y="-3" width="40" height="34" fill="#E8C49A"/><path d="M-20 -3Q-10 1 0 -3Q10 -7 20 -3L20 2L-20 2Z" fill="#F6E1C3"/>' +
      '<g fill="#5A3E36"><circle cx="-8" cy="20" r="3.6"/><circle cx="-1" cy="21.5" r="3.6"/><circle cx="6" cy="20" r="3.6"/><circle cx="-4.5" cy="14.5" r="3.6"/><circle cx="2.5" cy="15" r="3.6"/><circle cx="9" cy="14" r="3.4"/><circle cx="-11" cy="14" r="3.2"/><circle cx="-0.5" cy="9" r="3.4"/><circle cx="-7" cy="9" r="3"/></g>' +
      '<g fill="#fff" opacity=".6"><circle cx="-9" cy="18.8" r="1"/><circle cx="-2" cy="20.3" r="1"/><circle cx="5" cy="18.8" r="1"/><circle cx="-5.5" cy="13.3" r="1"/><circle cx="1.5" cy="13.8" r="1"/></g></g>' +
      `<path d="M-18 -10L18 -10L12 24Q0 28 -12 24Z" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
      `<path d="M-20 -10Q-20 -19 0 -19Q20 -19 20 -10Z" fill="#FFFFFF" fill-opacity=".85" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
      '<path d="M-13 -13.5Q-8 -16 -2 -16" fill="none" stroke="#B7DDF5" stroke-width="2.2" stroke-linecap="round"/>' +
      `<path d="M-14 -1L-12 -1L-11 22" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".0"/>` +
      '<path d="M0 -2.5C-5 -7 -9 -3.5 -5.5 -0.5L0 4L5.5 -0.5C9 -3.5 5 -7 0 -2.5Z" fill="#FF8FA6" stroke="#E05F7C" stroke-width="1" transform="translate(0 0)"/></g>',
  },
};
