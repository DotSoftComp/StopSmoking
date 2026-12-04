// Collection « Gourmandises » (12 créatures) : dessins ajoutés à FORMS par src/art/forms.ts. Voir docs/nuagedex/KAWAII-BRIEF.md.
// Dessins écrits à la main ; de petites fonctions (couronnes de bosses, boules de glace, sprinkles) évitent de répéter les mêmes formes.
// Tous les identifiants de dégradé / clip sont préfixés `kg-<id>-` (le rendu y ajoute son propre préfixe d'instance).
import type { Form } from "./types";

/** Les quatre formes du corps de nuage (pour recouper un décor à l'intérieur du corps). */
const SH =
  '<circle cx="66" cy="96" r="28"/><circle cx="100" cy="78" r="38"/><circle cx="136" cy="96" r="30"/><rect x="44" y="100" width="112" height="48" rx="24"/>';
const clipDef = (id: string, extra = ""): string => `<clipPath id="kg-${id}-c">${SH}${extra}</clipPath>`;
const clipRef = (id: string): string => `clip-path="url(#kg-${id}-c)"`;
const r1 = (n: number): number => Math.round(n * 10) / 10;

/** Points sur un arc de cercle (angles en degrés : 0 droite, 90 bas, 180 gauche, 270 haut). */
function arcPts(cx: number, cy: number, R: number, a0: number, a1: number, n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / Math.max(1, n - 1)) * Math.PI) / 180;
    out.push([r1(cx + R * Math.cos(a)), r1(cy + R * Math.sin(a))]);
  }
  return out;
}
const dots = (pts: [number, number][], r: number): string =>
  pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("");

/** Petit éclat à quatre branches. */
function sparkle(x: number, y: number, r: number, fill: string, stroke = ""): string {
  const k = r * 0.3;
  const d = `M${x} ${y - r}L${r1(x + k)} ${r1(y - k)}L${x + r} ${y}L${r1(x + k)} ${r1(y + k)}L${x} ${y + r}L${r1(x - k)} ${r1(y + k)}L${x - r} ${y}L${r1(x - k)} ${r1(y - k)}Z`;
  return `<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="1.1" stroke-linejoin="round"` : ""}/>`;
}
/** Vermicelle (petit bâtonnet arrondi). */
function sprinkle(x: number, y: number, rot: number, fill: string): string {
  return `<rect x="-3.4" y="-1.3" width="6.8" height="2.6" rx="1.3" fill="${fill}" transform="translate(${x} ${y}) rotate(${rot})"/>`;
}
/** Cerise à tige (centre du fruit en x,y). */
function cherry(x: number, y: number, s = 1): string {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    '<path d="M0 -6 Q2 -13 9 -14" fill="none" stroke="#5CB97A" stroke-width="2.2" stroke-linecap="round"/>' +
    '<circle r="7" fill="#FF6B8A" stroke="#D94868" stroke-width="2"/>' +
    '<circle cx="-2.4" cy="-2.4" r="2" fill="#fff" opacity=".85"/></g>'
  );
}
/** Petite fraise (pointe en bas) avec ses feuilles et ses graines. */
function berry(x: number, y: number, s = 1): string {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    '<path d="M0 -8 C8 -11 13 -3 9 5 C6 11 2 14 0 15 C-2 14 -6 11 -9 5 C-13 -3 -8 -11 0 -8Z" fill="#FF8FA6" stroke="#E0627F" stroke-width="2" stroke-linejoin="round"/>' +
    '<g fill="#FFE9A0"><circle cx="-4" cy="0" r="1.2"/><circle cx="3" cy="-1" r="1.2"/><circle cx="0" cy="5" r="1.2"/><circle cx="-3.5" cy="7" r="1"/><circle cx="4" cy="6" r="1"/></g>' +
    '<path d="M0 -8 L-6 -12 L-2 -9 L0 -14 L2 -9 L6 -12Z" fill="#8FDDA0" stroke="#5CB97A" stroke-width="1.4" stroke-linejoin="round"/></g>'
  );
}
/** Une feuille pointant vers le haut depuis (cx,cy), tournée de `rot` degrés. */
function leaf(cx: number, cy: number, rot: number, k: number, fill: string, stroke: string): string {
  return (
    `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${k})">` +
    `<path d="M0 0 C-8 -6 -8 -19 0 -27 C8 -19 8 -6 0 0Z" fill="${fill}" stroke="${stroke}" stroke-width="${r1(2 / k)}" stroke-linejoin="round"/>` +
    `<path d="M0 -3 L0 -19" stroke="${stroke}" stroke-width="${r1(1.4 / k)}" stroke-linecap="round" fill="none"/></g>`
  );
}
/** Boule de glace : dôme + jupe de coulées arrondies, posée sur baseY. */
function scoop(cx: number, baseY: number, w: number, h: number, fill: string, stroke: string, lobes = 4, depth = 9): string {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const st = w / lobes;
  let d = `M${r1(x0)} ${baseY} C${r1(x0 - 3)} ${r1(baseY - h * 0.7)} ${r1(cx - w * 0.28)} ${baseY - h} ${cx} ${baseY - h} C${r1(cx + w * 0.28)} ${baseY - h} ${r1(x1 + 3)} ${r1(baseY - h * 0.7)} ${r1(x1)} ${baseY}`;
  for (let i = 0; i < lobes; i++) {
    const xa = x1 - i * st;
    const xb = xa - st;
    const dp = depth * (i % 2 === 0 ? 1 : 0.62);
    d += ` Q${r1((xa + xb) / 2)} ${r1(baseY + dp * 2)} ${r1(xb)} ${baseY}`;
  }
  return `<path d="${d}Z" fill="${fill}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>`;
}
/** Bande de gaufrette (collerette de cornet) en bas du corps. */
function waffleBand(id: string): string {
  let lines = "";
  for (let x = 14; x <= 190; x += 11) lines += `M${x} 137L${x + 12} 150M${x + 12} 137L${x} 150`;
  return (
    `<g ${clipRef(id)}><rect x="30" y="137" width="140" height="24" fill="#F6DDAA"/>` +
    `<path d="${lines}" stroke="#D9B572" stroke-width="1.7" stroke-linecap="round" fill="none"/>` +
    '<path d="M30 137.5H170" stroke="#D9B572" stroke-width="2.6"/></g>'
  );
}
const sparkleDots = (c: string): string =>
  `<g fill="${c}"><circle cx="30" cy="62" r="2.6"/><circle cx="172" cy="48" r="2.6"/><circle cx="184" cy="84" r="2"/></g>`;

export const KAWAII_G_FORMS: Record<string, Form> = {
  // ---------------------------------------------------------------- chantilly : crème fouettée + cerise
  chantilly: {
    tint: ["#FFF8F0", "#F2D9C9"],
    cheek: "#FFA9B8",
    part: dots(arcPts(100, 146, 50, 192, 348, 7).map(([x]) => [x, 147] as [number, number]), 8.5),
    inner:
      `<defs>${clipDef("chantilly")}</defs>` +
      '<g fill="none" stroke="#F2D9C9" stroke-width="2" stroke-linecap="round" opacity=".9"><path d="M52 152 Q56 145 60 152 M68 152 Q72 145 76 152 M84 152 Q88 145 92 152 M108 152 Q112 145 116 152 M124 152 Q128 145 132 152 M140 152 Q144 145 148 152"/></g>',
    top:
      '<g transform="translate(0 5)">' +
      '<path d="M62 54 Q54 40 68 35 Q84 30 100 33 Q116 30 132 35 Q146 40 138 54 Q124 64 100 61 Q76 64 62 54Z" fill="#fff" stroke="#E6C9B6" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M72 38 Q66 26 80 22 Q92 17 104 20 Q120 18 128 28 Q134 38 120 41 Q100 45 80 42 Q72 41 72 38Z" fill="#fff" stroke="#E6C9B6" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M84 24 Q82 12 94 9 Q104 5 114 10 Q122 16 116 24 Q100 29 84 24Z" fill="#fff" stroke="#E6C9B6" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M95 11 Q97 0 110 -2 Q105 4 108 12 Q101 14 95 11Z" fill="#fff" stroke="#E6C9B6" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<g fill="none" stroke="#EBD2C2" stroke-width="2" stroke-linecap="round"><path d="M70 50 Q86 58 108 54"/><path d="M80 34 Q96 40 114 36"/><path d="M90 19 Q102 24 112 19"/></g>' +
      cherry(106, -4, 0.95) +
      "</g>" +
      sparkle(36, 64, 5, "#FFC9D9", "#F2A5BF") +
      sparkle(168, 52, 4, "#FFE9A0", "#F0C050") +
      sparkleDots("#FFC9D9"),
  },

  // ---------------------------------------------------------------- macaronet : macaron rose, crème et pied froncé
  macaronet: {
    tint: ["#FFD3E1", "#F2A5BF"],
    cheek: "#FF8FB0",
    part: dots(arcPts(100, 150, 48, 0, 180, 9).map(([x]) => [x, 150] as [number, number]), 6.8),
    inner:
      `<defs>${clipDef("macaronet")}</defs>` +
      '<path d="M54 149 L54 155 M66 150 L66 156 M78 150 L78 156 M90 150 L90 156 M102 150 L102 156 M114 150 L114 156 M126 150 L126 156 M138 150 L138 156 M146 148 L146 154" stroke="#F2A5BF" stroke-width="1.8" stroke-linecap="round"/>' +
      '<rect x="34" y="136" width="132" height="12" rx="6" fill="#fff" stroke="#F2A5BF" stroke-width="2.2"/>' +
      '<path d="M48 141 Q54 138 60 141 T72 141 T84 141 T96 141 T108 141 T120 141 T132 141 T144 141 T152 141" fill="none" stroke="#FFD3E1" stroke-width="2" stroke-linecap="round"/>',
    top:
      '<path d="M58 70 Q62 54 82 47" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".85"/>' +
      '<circle cx="92" cy="45" r="2.3" fill="#fff" opacity=".85"/>' +
      sparkle(160, 56, 5.5, "#fff", "#F2A5BF") +
      sparkle(38, 70, 4, "#FFF3C4", "#F0C050"),
  },

  // ---------------------------------------------------------------- guimauvet : guimauve cylindre, sommet doré, rayures douces
  guimauvet: {
    tint: ["#FFEAF0", "#F5BFD0"],
    cheek: "#FF9FB5",
    part: '<rect x="48" y="50" width="104" height="98" rx="32"/>',
    inner:
      `<defs>${clipDef("guimauvet", '<rect x="48" y="50" width="104" height="98" rx="32"/>')}` +
      '<linearGradient id="kg-guimauvet-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5CF8E"/><stop offset=".4" stop-color="#FADFB4" stop-opacity=".75"/><stop offset="1" stop-color="#FFEAF0" stop-opacity="0"/></linearGradient></defs>' +
      `<g ${clipRef("guimauvet")}>` +
      '<g stroke="#fff" stroke-width="9" stroke-linecap="butt" opacity=".55">'+Array.from({length:12},(_,i)=>`<path d="M${i*22-30} 160L${i*22+30} 40"/>`).join("")+'</g>' +
      '<rect x="30" y="34" width="140" height="62" fill="url(#kg-guimauvet-g)"/>' +
      '<g fill="#EDB86A" opacity=".5"><ellipse cx="84" cy="58" rx="4" ry="2.4"/><ellipse cx="118" cy="62" rx="5" ry="2.6"/><ellipse cx="102" cy="52" rx="3" ry="2"/></g></g>',
    top:
      '<path d="M62 70 Q64 58 76 54" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".85"/>' +
      sparkle(40, 56, 5, "#fff", "#F5BFD0") +
      sparkle(166, 46, 4.5, "#FFE9A0", "#F0C050") +
      sparkleDots("#FFD3E1"),
  },

  // ---------------------------------------------------------------- mochinou : mochi tout rond + brochette de dangos
  mochinou: {
    tint: ["#FFFFFF", "#E3E8F5"],
    cheek: "#FFB3C6",
    part: '<ellipse cx="100" cy="126" rx="62" ry="28"/>',
    inner:
      '<g fill="#E3E8F5" opacity=".9"><circle cx="70" cy="66" r="2.2"/><circle cx="80" cy="58" r="1.6"/><circle cx="128" cy="62" r="2"/><circle cx="52" cy="108" r="1.8"/><circle cx="148" cy="112" r="2.2"/><circle cx="60" cy="146" r="1.8"/><circle cx="140" cy="148" r="1.8"/></g>' +
      '<path d="M84 140 Q100 146 116 140" fill="none" stroke="#E3E8F5" stroke-width="2.4" stroke-linecap="round"/>',
    top:
      '<g transform="translate(96 42) rotate(-8)"><path d="M0 0 Q-14 -6 -20 4 Q-8 14 0 0Z" fill="#9BE0A8" stroke="#6FC285" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M-1 1 Q-9 1 -15 4" fill="none" stroke="#6FC285" stroke-width="1.4" stroke-linecap="round"/></g>' +
      '<g transform="translate(106 40)"><circle cx="0" cy="-5" r="5" fill="#FFB3CC" stroke="#F08FAE" stroke-width="1.6"/><circle cx="4.8" cy="-1.5" r="5" fill="#FFB3CC" stroke="#F08FAE" stroke-width="1.6"/><circle cx="3" cy="4" r="5" fill="#FFB3CC" stroke="#F08FAE" stroke-width="1.6"/><circle cx="-3" cy="4" r="5" fill="#FFB3CC" stroke="#F08FAE" stroke-width="1.6"/><circle cx="-4.8" cy="-1.5" r="5" fill="#FFB3CC" stroke="#F08FAE" stroke-width="1.6"/><circle r="3" fill="#FFE9A0"/></g>' +
      '<g transform="translate(172 100) rotate(-10)">' +
      '<rect x="-2.2" y="-66" width="4.4" height="132" rx="2.2" fill="#EBCB9A" stroke="#C9A06A" stroke-width="1.2"/>' +
      '<circle cy="-52" r="10" fill="#FFB3CC" stroke="#F08FAE" stroke-width="2.2"/><circle cx="-3.2" cy="-55" r="2.6" fill="#fff" opacity=".85"/>' +
      '<circle cy="-31" r="10" fill="#fff" stroke="#CBD4E6" stroke-width="2.2"/><circle cx="-3.2" cy="-34" r="2.6" fill="#E3E8F5"/>' +
      '<circle cy="-10" r="10" fill="#BFEBC8" stroke="#8FD0A0" stroke-width="2.2"/><circle cx="-3.2" cy="-13" r="2.6" fill="#fff" opacity=".85"/></g>',
  },

  // ---------------------------------------------------------------- fraisette : fraise, collerette de feuilles, graines
  fraisette: {
    tint: ["#FFC2CC", "#F58EA3"],
    cheek: "#FF6F90",
    inner: (() => {
      const seed = (x: number, y: number, rot: number) =>
        `<path transform="translate(${x} ${y}) rotate(${rot})" d="M0 -3.4 Q2.4 0 0 3.4 Q-2.4 0 0 -3.4Z" fill="#FFEFA8" stroke="#F0C050" stroke-width=".8"/>`;
      const pos: [number, number, number][] = [
        [60, 70, -20], [78, 64, -8], [122, 64, 8], [140, 70, 20], [52, 84, -25], [69, 82, -12], [131, 82, 12], [148, 84, 25],
        [46, 106, -20], [152, 108, 20], [44, 126, -15], [156, 128, 15], [62, 142, -10], [82, 145, -4], [100, 142, 0], [118, 145, 4], [138, 142, 10],
      ];
      return pos.map(([x, y, r]) => seed(x, y, r)).join("");
    })(),
    top:
      leaf(100, 46, -98, 1.15, "#8FDDA0", "#5CB97A") +
      leaf(100, 46, 98, 1.15, "#8FDDA0", "#5CB97A") +
      leaf(100, 46, -58, 1.2, "#A6E8B4", "#5CB97A") +
      leaf(100, 46, 58, 1.2, "#A6E8B4", "#5CB97A") +
      leaf(100, 46, 0, 1.05, "#8FDDA0", "#5CB97A") +
      '<path d="M100 44 Q100 34 105 29" fill="none" stroke="#5CB97A" stroke-width="4.2" stroke-linecap="round"/>' +
      '<circle cx="100" cy="46" r="3.4" fill="#5CB97A"/>' +
      sparkle(34, 66, 4.5, "#fff", "#F58EA3") +
      sparkle(168, 50, 4, "#FFF3C4", "#F0C050"),
  },

  // ---------------------------------------------------------------- framboisine : framboise, bosses, grande collerette + fleur
  framboisine: {
    tint: ["#F8A8C0", "#D9708F"],
    cheek: "#FF6F90",
    scale: 0.9,
    part: (() => {
      const bottom: [number, number][] = [];
      for (let x = 60; x <= 140; x += 13.3) bottom.push([r1(x), 149]);
      return dots(
        [
          ...arcPts(100, 78, 37, 196, 344, 9),
          ...arcPts(66, 96, 27, 110, 190, 4),
          ...arcPts(136, 96, 29, -15, 70, 4),
          ...bottom,
          [47, 138],
          [153, 138],
        ],
        8,
      );
    })(),
    inner: (() => {
      let s = `<defs>${clipDef("framboisine")}</defs><g ${clipRef("framboisine")}>`;
      let row = 0;
      for (let y = 52; y <= 150; y += 10.5) {
        const off = row % 2 === 0 ? 0 : 7;
        for (let x = 38 + off; x <= 166; x += 14) {
          if (x > 54 && x < 146 && y > 90 && y < 136) continue;
          s += `<circle cx="${x}" cy="${r1(y)}" r="4.8" fill="#FBBBD0" stroke="#D9708F" stroke-width="1" opacity=".75"/><circle cx="${r1(x - 1.5)}" cy="${r1(y - 1.5)}" r="1.3" fill="#fff" opacity=".8"/>`;
        }
        row++;
      }
      return s + "</g>";
    })(),
    top:
      leaf(100, 48, -100, 1.35, "#86D898", "#4FAE6E") +
      leaf(100, 48, 100, 1.35, "#86D898", "#4FAE6E") +
      leaf(100, 48, -66, 1.5, "#9BE3AB", "#4FAE6E") +
      leaf(100, 48, 66, 1.5, "#9BE3AB", "#4FAE6E") +
      leaf(100, 48, -30, 1.5, "#86D898", "#4FAE6E") +
      leaf(100, 48, 30, 1.5, "#86D898", "#4FAE6E") +
      '<circle cx="100" cy="48" r="5" fill="#4FAE6E"/>' +
      '<g transform="translate(100 38)">' +
      dots(arcPts(0, 0, 6.5, 270, 270 + 288, 5), 4.6).replace(/<circle /g, '<circle fill="#fff" stroke="#F2B4C8" stroke-width="1.5" ') +
      '<circle r="3.6" fill="#FFE27A" stroke="#F2C94C" stroke-width="1.4"/></g>' +
      sparkle(32, 62, 5, "#fff", "#D9708F") +
      sparkle(170, 46, 4.5, "#FFF3C4", "#F0C050"),
  },

  // ---------------------------------------------------------------- fraisier : gâteau aux fraises, couronne et bougie dorée
  fraisier: {
    tint: ["#FFF3E6", "#E8B7A0"],
    cheek: "#FF9FB5",
    back:
      '<ellipse cx="100" cy="153" rx="80" ry="11" fill="#FFE1E9" stroke="#F0A8BC" stroke-width="2.6"/>' +
      '<ellipse cx="100" cy="152" rx="64" ry="7" fill="none" stroke="#fff" stroke-width="2.2" opacity=".85"/>',
    inner:
      `<defs>${clipDef("fraisier")}</defs><g ${clipRef("fraisier")}>` +
      '<rect x="20" y="58" width="160" height="30" fill="#F6DDB4"/>' +
      '<path d="M20 80 Q60 75 100 80 T180 80 V90 Q140 95 100 90 T20 90Z" fill="#FF9FB5" opacity=".92"/>' +
      '<path d="M20 20 H180 V66 Q164 66 158 72 Q154 84 146 84 Q138 84 136 72 Q128 66 120 70 Q112 76 106 70 Q100 64 94 70 Q86 76 80 70 Q72 66 64 72 Q62 84 54 84 Q46 84 44 72 Q36 66 20 66Z" fill="#fff" stroke="#F0D9CC" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M20 137 H180 V143 H20Z" fill="#F6DDB4"/>' +
      '<path d="M20 142 Q60 139 100 142 T180 142 V149 H20Z" fill="#FF9FB5" opacity=".92"/>' +
      '<path d="M20 136.5 H180" stroke="#F0D9CC" stroke-width="2.4"/></g>',
    top: (() => {
      const [a, b, c, d, e] = arcPts(100, 78, 38, 205, 335, 5);
      const bed = [a, b, c, d, e].map(([x, y]) => `<circle cx="${x}" cy="${y + 1}" r="9" fill="#fff" stroke="#F0D9CC" stroke-width="2.2"/>`).join("");
      return (
        bed +
        '<circle cx="100" cy="8" r="11" fill="#FFF3C4" opacity=".7"/>' +
        '<rect x="95" y="14" width="10" height="32" rx="3" fill="#FFD76A" stroke="#D99A00" stroke-width="2"/>' +
        '<path d="M95.5 21 L104.5 17 M95.5 29 L104.5 25 M95.5 37 L104.5 33" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>' +
        sparkle(100, 6, 8.5, "#FFE27A", "#D99A00") +
        berry(r1(a[0] - 4), r1(a[1] - 5), 1.1) +
        berry(r1(b[0] - 3), r1(b[1] - 7), 1) +
        berry(r1(d[0] + 3), r1(d[1] - 7), 1) +
        berry(r1(e[0] + 4), r1(e[1] - 5), 1.1) +
        sparkle(30, 66, 4.5, "#FFC9D9", "#F0A8BC") +
        sparkle(172, 54, 4.5, "#FFF3C4", "#F0C050")
      );
    })(),
  },

  // ---------------------------------------------------------------- glacette : boule pistache, vermicelles, collerette de cornet
  glacette: {
    tint: ["#FFF6E0", "#EBD6A8"],
    cheek: "#FFA9B8",
    inner:
      `<defs>${clipDef("glacette")}</defs>` +
      '<g fill="#EBD6A8" opacity=".7"><circle cx="58" cy="108" r="1.6"/><circle cx="146" cy="104" r="1.6"/><circle cx="52" cy="124" r="1.4"/><circle cx="150" cy="120" r="1.4"/></g>' +
      waffleBand("glacette"),
    top:
      '<rect x="116" y="52" width="11" height="28" rx="5.5" fill="#DDF5E6" stroke="#A9DDBD" stroke-width="2.5"/>' +
      '<rect x="71" y="52" width="9" height="19" rx="4.5" fill="#DDF5E6" stroke="#A9DDBD" stroke-width="2.5"/>' +
      scoop(100, 58, 78, 44, "#DDF5E6", "#A9DDBD", 5, 9) +
      '<rect x="116" y="54" width="9" height="6" fill="#DDF5E6"/><rect x="73" y="54" width="5" height="6" fill="#DDF5E6"/>' +
      '<path d="M76 40 Q80 28 94 24" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".85"/>' +
      sprinkle(86, 46, 20, "#FF8FA6") +
      sprinkle(102, 32, -30, "#FFC53D") +
      sprinkle(118, 44, 60, "#8E7CFF") +
      sprinkle(124, 30, 10, "#FF6B8A") +
      sprinkle(94, 50, -50, "#6EC6FF") +
      sprinkle(110, 52, 25, "#FFC53D") +
      sprinkle(130, 46, -25, "#FF8FA6") +
      sprinkle(76, 56, 70, "#8E7CFF") +
      sparkle(36, 62, 4.5, "#fff", "#EBD6A8") +
      sparkle(168, 50, 4.5, "#DDF5E6", "#A9DDBD"),
  },

  // ---------------------------------------------------------------- triplette : trois boules, cerise, gaufrette
  triplette: {
    tint: ["#FFF6E0", "#EBD6A8"],
    cheek: "#FFA9B8",
    scale: 0.9,
    inner:
      `<defs>${clipDef("triplette")}</defs>` +
      '<g fill="#EBD6A8" opacity=".7"><circle cx="58" cy="108" r="1.6"/><circle cx="146" cy="104" r="1.6"/><circle cx="52" cy="124" r="1.4"/><circle cx="150" cy="120" r="1.4"/></g>' +
      waffleBand("triplette"),
    top: (() => {
      let wafer = "";
      for (let i = -3; i <= 3; i++) wafer += `M-6 ${i * 6 - 3}L6 ${i * 6 + 3}M6 ${i * 6 - 3}L-6 ${i * 6 + 3}`;
      return (
        '<g transform="translate(128 28) rotate(28)">' +
        '<rect x="-7" y="-44" width="14" height="56" rx="3" fill="#F6DDAA" stroke="#D9B572" stroke-width="2"/>' +
        `<path transform="translate(0 -16)" d="${wafer}" stroke="#D9B572" stroke-width="1.4" stroke-linecap="round" fill="none"/></g>` +
        '<rect x="116" y="66" width="12" height="22" rx="6" fill="#FFC9D9" stroke="#F59BB5" stroke-width="2.5"/>' +
        '<rect x="72" y="66" width="10" height="16" rx="5" fill="#FFC9D9" stroke="#F59BB5" stroke-width="2.5"/>' +
        scoop(100, 62, 84, 40, "#FFC9D9", "#F59BB5", 5, 9) +
        '<rect x="118" y="64" width="8" height="6" fill="#FFC9D9"/><rect x="74" y="64" width="6" height="6" fill="#FFC9D9"/>' +
        scoop(100, 36, 62, 30, "#CFF3E1", "#8FD9BC", 4, 8) +
        scoop(100, 14, 44, 24, "#FFF3C4", "#E8CF7A", 3, 7) +
        '<path d="M70 52 Q74 42 86 38" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/>' +
        '<path d="M84 26 Q86 19 94 17" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".85"/>' +
        sprinkle(112, 50, 20, "#8E7CFF") +
        sprinkle(94, 52, -40, "#FFC53D") +
        sprinkle(80, 56, 60, "#FF6B8A") +
        sprinkle(120, 26, -20, "#FF8FA6") +
        sprinkle(104, 28, 40, "#6EC6FF") +
        cherry(100, -16, 1.1) +
        sparkle(34, 56, 4.5, "#fff", "#EBD6A8") +
        sparkle(172, 80, 4, "#CFF3E1", "#8FD9BC")
      );
    })(),
  },

  // ---------------------------------------------------------------- bobanuage : thé au lait, perles de tapioca, paille rose
  bobanuage: {
    tint: ["#F3E3D0", "#C9A98A"],
    cheek: "#FF9FB5",
    inner: (() => {
      const pearls = [53, 67, 81, 95, 109, 123, 137, 149]
        .map(
          (x, i) =>
            `<circle cx="${x}" cy="${i % 2 ? 144 : 141}" r="7" fill="#5E4036" stroke="#3E2A24" stroke-width="1.4"/><circle cx="${x - 2.2}" cy="${(i % 2 ? 144 : 141) - 2.4}" r="1.9" fill="#B49588"/>`,
        )
        .join("");
      return (
        `<defs>${clipDef("bobanuage")}<linearGradient id="kg-bobanuage-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6EA"/><stop offset=".5" stop-color="#F3E3D0" stop-opacity="0"/><stop offset="1" stop-color="#D9B994" stop-opacity=".9"/></linearGradient></defs>` +
        `<rect x="30" y="36" width="140" height="116" fill="url(#kg-bobanuage-g)" ${clipRef("bobanuage")}/>` +
        pearls
      );
    })(),
    top:
      '<g transform="translate(112 36) rotate(16)"><rect x="-4.5" y="-42" width="9" height="56" rx="4.5" fill="#FF8FB8" stroke="#E0689A" stroke-width="1.8"/>' +
      '<path d="M-4.5 -32 L4.5 -36 M-4.5 -22 L4.5 -26 M-4.5 -12 L4.5 -16 M-4.5 -2 L4.5 -6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>' +
      '<path d="M66 56 Q66 30 100 28 Q134 30 134 56Z" fill="#fff" fill-opacity=".5" stroke="#C9A98A" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<rect x="60" y="54" width="80" height="8" rx="4" fill="#fff" stroke="#C9A98A" stroke-width="2.4"/>' +
      '<path d="M74 50 Q76 40 88 36" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" opacity=".9"/>' +
      '<g transform="translate(112 36) rotate(16)"><rect x="-4.5" y="-42" width="9" height="24" rx="4.5" fill="#FF8FB8" stroke="#E0689A" stroke-width="1.8"/>' +
      '<path d="M-4.5 -32 L4.5 -36 M-4.5 -22 L4.5 -26" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>' +
      sparkle(34, 64, 4.5, "#FFC9D9", "#E0689A") +
      sparkle(168, 70, 4, "#fff", "#C9A98A"),
  },

  // ---------------------------------------------------------------- donuage : donut, glaçage rose, vermicelles
  donuage: {
    tint: ["#F6D7A7", "#D9A864"],
    cheek: "#FF8FA6",
    part: '<ellipse cx="100" cy="130" rx="64" ry="22"/>',
    inner:
      `<defs>${clipDef("donuage", '<ellipse cx="100" cy="130" rx="64" ry="22"/>')}</defs><g ${clipRef("donuage")}>` +
      '<path d="M20 10 H180 V86 Q168 86 160 90 Q156 110 148 110 Q140 110 138 92 Q132 86 124 88 Q112 94 100 90 Q88 94 76 88 Q70 86 64 90 Q60 110 52 110 Q44 110 42 92 Q34 86 20 86Z" fill="#FFB8D0" stroke="#F08FB5" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M58 70 Q62 56 78 50" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".75"/>' +
      sprinkle(78, 62, 20, "#fff") +
      sprinkle(94, 52, -35, "#7DE0C5") +
      sprinkle(112, 62, 50, "#FFC53D") +
      sprinkle(126, 50, 10, "#8E7CFF") +
      sprinkle(140, 68, -30, "#fff") +
      sprinkle(62, 82, 60, "#FFC53D") +
      sprinkle(100, 76, -15, "#8E7CFF") +
      sprinkle(86, 78, 35, "#FF6B8A") +
      sprinkle(120, 80, -50, "#7DE0C5") +
      sprinkle(148, 94, 30, "#FFC53D") +
      sprinkle(52, 100, -20, "#7DE0C5") +
      sprinkle(150, 52, 55, "#FF6B8A") +
      "</g>" +
      '<path d="M52 145 Q60 150 70 148 M130 148 Q140 150 148 145" fill="none" stroke="#D9A864" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>',
    top: sparkle(34, 56, 4.5, "#fff", "#D9A864") + sparkle(168, 48, 4.5, "#FFF3C4", "#F0C050"),
  },

  // ---------------------------------------------------------------- sucrette : barbe à papa rose et bleue sur bâtonnet
  sucrette: {
    tint: ["#FFD6F0", "#F0A8D8"],
    cheek: "#FF7FB8",
    back:
      '<rect x="91" y="128" width="18" height="40" rx="6" fill="#F2D3A4" stroke="#C9A06A" stroke-width="2.5"/><path d="M100 150 L100 162" stroke="#D9B27C" stroke-width="2.2" stroke-linecap="round"/>' +
      '<g fill="#BFE3FF" stroke="#8FC7F0" stroke-width="2.5"><circle cx="36" cy="58" r="15"/><circle cx="74" cy="24" r="15"/><circle cx="126" cy="22" r="16"/><circle cx="166" cy="62" r="15"/><circle cx="22" cy="100" r="10"/><circle cx="178" cy="106" r="11"/><circle cx="100" cy="14" r="12"/></g>',
    part:
      '<circle cx="58" cy="52" r="15"/><circle cx="88" cy="38" r="17"/><circle cx="120" cy="40" r="17"/><circle cx="146" cy="58" r="15"/><circle cx="38" cy="92" r="12"/><circle cx="164" cy="98" r="13"/><circle cx="44" cy="134" r="13"/><circle cx="158" cy="134" r="13"/>',
    inner:
      `<defs>${clipDef("sucrette")}</defs><g ${clipRef("sucrette")} fill="none" stroke="#BFE3FF" stroke-width="5" stroke-linecap="round" opacity=".9">` +
      '<path d="M54 66 Q70 44 98 52 Q120 60 108 74"/><path d="M122 52 Q146 54 148 76"/><path d="M52 140 Q70 152 98 147 Q122 143 138 149"/><path d="M40 112 Q48 100 58 100"/></g>',
    top:
      sparkle(30, 70, 4.5, "#fff", "#F0A8D8") +
      sparkle(170, 44, 5, "#fff", "#8FC7F0") +
      sparkle(50, 26, 3.6, "#FFF3C4", "#F0C050") +
      '<g fill="#fff" opacity=".9"><circle cx="76" cy="46" r="2"/><circle cx="130" cy="36" r="1.8"/><circle cx="104" cy="30" r="1.6"/></g>',
  },
};
