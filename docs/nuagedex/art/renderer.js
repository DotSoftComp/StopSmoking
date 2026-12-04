/*
 * NuageArt : rendu SVG du Nuagédex (porté de ../prototype/mascot-renderer.js).
 *
 *   NuageArt.render(mood, { form, hat, face, neck, held }) -> chaîne SVG
 *   NuageArt.formIds()    -> ids des créatures enregistrées dans NUAGE_FORMS
 *   NuageArt.outfitIds()  -> ids des tenues enregistrées dans NUAGE_OUTFITS
 *   NuageArt.hasForm(id) / hasOutfit(id) / moods
 *
 * Les formes se lisent dans root.NUAGE_FORMS, les tenues dans root.NUAGE_OUTFITS
 * (voir CONTRACT.md). Aucune dépendance. Navigateur sans bundler ou Node
 * (root = window si présent, sinon globalThis).
 *
 * Choix pris là où le contrat est muet (à signaler) :
 *  - Échelle : le catalogue prévoit une échelle par niveau (0.78 / 0.9 / 1) mais le
 *    format de forme ne la porte pas. Le renderer accepte donc une propriété OPTIONNELLE
 *    `scale` (nombre) dans une forme ; absente, l'échelle est 1. L'échelle s'applique au
 *    groupe créature (corps, tenues, extras d'humeur) autour de (100,154), l'ombre au sol
 *    ne change pas, comme dans le prototype.
 *  - Forme absente, ou tint invalide : dessin de Souffle de base (blanc / #C9DAF0).
 *    Tenue absente : ignorée. Humeur inconnue : happy.
 *  - Le `back` d'une tenue (tous slots) est dessiné juste après le `back` de la forme,
 *    dans l'ordre cou, visage, tête, objet tenu.
 *  - Un id de tenue est utilisé tel quel dans le slot demandé, même si son `slot` déclaré
 *    diffère (check-art.mjs signale ces écarts).
 */
(function () {
  "use strict";
  var root = typeof window !== "undefined" ? window : globalThis;

  var INK = "#1B2B4B";
  var PINK = "#FF9FB5";
  var BASE_TINT = ["#FFFFFF", "#C9DAF0"];
  var MOODS = ["happy", "cheer", "calm", "comfort", "sleepy"];
  var SHAPES = '<circle cx="66" cy="96" r="28"/><circle cx="100" cy="78" r="38"/><circle cx="136" cy="96" r="30"/><rect x="44" y="100" width="112" height="48" rx="24"/>';

  var ARMS = {
    happy:   '<ellipse cx="40" cy="126" rx="10" ry="7" transform="rotate(25 40 126)"/><ellipse cx="160" cy="126" rx="10" ry="7" transform="rotate(-25 160 126)"/>',
    cheer:   '<ellipse cx="38" cy="96" rx="10" ry="7" transform="rotate(-60 38 96)"/><ellipse cx="162" cy="96" rx="10" ry="7" transform="rotate(60 162 96)"/>',
    calm:    '<ellipse cx="44" cy="130" rx="10" ry="7" transform="rotate(10 44 130)"/><ellipse cx="156" cy="130" rx="10" ry="7" transform="rotate(-10 156 130)"/>',
    comfort: '<ellipse cx="42" cy="128" rx="10" ry="7" transform="rotate(35 42 128)"/><ellipse cx="158" cy="128" rx="10" ry="7" transform="rotate(-35 158 128)"/>',
    sleepy:  '<ellipse cx="44" cy="130" rx="10" ry="7" transform="rotate(10 44 130)"/><ellipse cx="156" cy="130" rx="10" ry="7" transform="rotate(-10 156 130)"/>'
  };

  function eyesOpen() {
    return [80, 120].map(function (x) {
      return '<ellipse cx="' + x + '" cy="108" rx="8" ry="11" fill="' + INK + '"/><circle cx="' + (x - 2.5) + '" cy="103.5" r="3.2" fill="#fff"/>';
    }).join("");
  }
  function eyesArc(up) {
    var d = up ? "Q80 98 88 110" : "Q80 116 88 108";
    var d2 = up ? "Q120 98 128 110" : "Q120 116 128 108";
    var y = up ? 110 : 108;
    return '<path d="M72 ' + y + ' ' + d + '" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' +
           '<path d="M112 ' + y + ' ' + d2 + '" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>';
  }
  var EYES = { happy: eyesOpen(), cheer: eyesArc(true), calm: eyesArc(false), comfort: eyesOpen(), sleepy: eyesArc(false) };

  var MOUTH = {
    happy:   '<path d="M90 123 Q100 134 110 123" fill="none" stroke="' + INK + '" stroke-width="4.5" stroke-linecap="round"/>',
    cheer:   '<path d="M87 121 Q100 146 113 121 Z" fill="#7A2E4A"/><path d="M93 133 Q100 140 107 133 Q100 130 93 133Z" fill="#FF8FA6"/>',
    calm:    '<path d="M93 125 Q100 130 107 125" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>',
    comfort: '<path d="M92 126 Q100 132 108 126" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><path d="M70 97 L88 92 M130 97 L112 92" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>',
    sleepy:  '<ellipse cx="100" cy="127" rx="5" ry="4" fill="' + INK + '"/>'
  };

  var MOOD_EXTRA = {
    happy: "",
    cheer: '<path d="M176 52l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#FFC53D"/><path d="M22 46l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#FF8A3D"/>',
    calm: '<path d="M170 60q6-8 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M18 70q6-8 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
    comfort: '<path d="M176 40q8 12 0 18q-8-6 0-18z" fill="#6EC6FF"/>',
    sleepy: '<text x="158" y="58" font-family="Fredoka, sans-serif" font-weight="700" font-size="24" fill="#5A6C8F">z</text><text x="174" y="40" font-family="Fredoka, sans-serif" font-weight="700" font-size="16" fill="#5A6C8F">z</text>'
  };

  var has = Object.prototype.hasOwnProperty;
  function table(name) {
    var t = root[name];
    return t && typeof t === "object" ? t : {};
  }
  function lookup(tbl, id) {
    return typeof id === "string" && has.call(tbl, id) && tbl[id] && typeof tbl[id] === "object" ? tbl[id] : null;
  }
  function str(v) { return typeof v === "string" ? v : ""; }

  function render(mood, opts) {
    opts = opts || {};
    if (!has.call(ARMS, mood)) mood = "happy";

    var form = lookup(table("NUAGE_FORMS"), opts.form) || {};
    var outfits = table("NUAGE_OUTFITS");
    var tint = Array.isArray(form.tint) && typeof form.tint[0] === "string" && typeof form.tint[1] === "string" ? form.tint : BASE_TINT;
    var fill = tint[0], line = tint[1];
    var cheek = typeof form.cheek === "string" && form.cheek ? form.cheek : PINK;
    var scale = typeof form.scale === "number" && isFinite(form.scale) && form.scale > 0.3 && form.scale < 1.5 ? form.scale : 1;

    var slots = ["neck", "face", "hat", "held"];
    var worn = {};
    var outfitBack = "";
    slots.forEach(function (s) {
      var o = lookup(outfits, opts[s]);
      worn[s] = o;
      if (o) outfitBack += str(o.back);
    });
    function front(s) { return worn[s] ? str(worn[s].front) : ""; }

    var part = str(form.part);
    var arms = ARMS[mood];

    var body =
      '<g fill="' + line + '" stroke="' + line + '" stroke-width="9" stroke-linejoin="round">' + SHAPES + part + arms + "</g>" +
      '<g fill="' + fill + '">' + SHAPES + part + arms + "</g>";

    var inner =
      str(form.inner) +
      '<ellipse cx="64" cy="124" rx="9" ry="6" fill="' + cheek + '" opacity=".7"/><ellipse cx="136" cy="124" rx="9" ry="6" fill="' + cheek + '" opacity=".7"/>' +
      EYES[mood] + MOUTH[mood];

    var scene =
      str(form.back) + outfitBack + body + inner +
      front("face") + front("neck") + front("held") + front("hat") +
      str(form.top) + MOOD_EXTRA[mood];

    return '<svg class="mascot" xmlns="http://www.w3.org/2000/svg" viewBox="0 -8 200 178" role="img" aria-hidden="true">' +
      '<ellipse cx="100" cy="158" rx="52" ry="6" fill="#1B2B4B" opacity=".14"/>' +
      '<g transform="translate(100 154) scale(' + scale + ') translate(-100 -154)">' + scene + "</g></svg>";
  }

  var NuageArt = {
    moods: MOODS.slice(),
    render: render,
    formIds: function () { return Object.keys(table("NUAGE_FORMS")); },
    outfitIds: function () { return Object.keys(table("NUAGE_OUTFITS")); },
    hasForm: function (id) { return !!lookup(table("NUAGE_FORMS"), id); },
    hasOutfit: function (id) { return !!lookup(table("NUAGE_OUTFITS"), id); }
  };

  root.NuageArt = NuageArt;
  if (typeof module !== "undefined" && module.exports) module.exports = NuageArt;
})();
