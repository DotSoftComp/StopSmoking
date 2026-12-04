  var PINK = "#FF9FB5";
  var FORMS = {
    base:   { name: "Souffle",     num: "001", type: "Air",         rare: 0, tint: null,                   flavor: "Le petit nuage d'origine. Toujours de bonne humeur." },
    cat:    { name: "Minouage",    num: "002", type: "Brume",       rare: 0, tint: ["#E8E5F7", "#B8B2DA"], flavor: "Ronronne quand elle tient bon. Fuit l'odeur du tabac." },
    bunny:  { name: "Lapinuage",   num: "003", type: "Vent",        rare: 0, tint: ["#FFFFFF", "#C9DAF0"], flavor: "Bondit de joie à chaque envie résistée." },
    bear:   { name: "Nounouage",   num: "004", type: "Câlin",       rare: 1, tint: ["#F8E6D2", "#D3B08A"], flavor: "Offre un câlin virtuel les jours difficiles." },
    drop:   { name: "Gouttelette", num: "005", type: "Pluie",       rare: 1, tint: ["#C4E5FF", "#7DB8EA"], flavor: "Arrose ses progrès pour les voir grandir." },
    leaf:   { name: "Pousse",      num: "006", type: "Plante",      rare: 1, tint: ["#D6F6DC", "#86D09A"], flavor: "Pousse un peu plus chaque jour sans fumée." },
    night:  { name: "Étoilou",     num: "007", type: "Nuit",        rare: 2, tint: ["#D3CCFF", "#9A8BFF"], flavor: "Veille sur ses soirées. Expert du bilan du soir." },
    spark:  { name: "Étincelle",   num: "008", type: "Éclair",      rare: 2, tint: ["#FFF2B0", "#E8B92E"], flavor: "Pleine d'énergie, elle évolue à chaque palier." },
    sun:    { name: "Solaris",     num: "009", type: "Soleil",      rare: 2, tint: ["#FFEDB8", "#F2BE45"], flavor: "Apparaît quand une série de 30 jours est tenue." },
    aurora: { name: "Aurore",      num: "010", type: "Arc-en-ciel", rare: 3, tint: ["#FFFFFF", "#F6D77A"], flavor: "Forme légendaire, offerte à l'objectif atteint." }
  };
  var EVO = ["Étincelle", "Éclairon", "Foudroyant"];

  var HATS = {
    none: "",
    cap: '<path d="M68 64 Q68 30 100 30 Q132 30 132 64 Z" fill="#2EC4A6" stroke="#1B9A82" stroke-width="3" stroke-linejoin="round"/><path d="M124 58 Q154 54 164 66 Q142 72 122 66 Z" fill="#1B9A82"/><circle cx="100" cy="31" r="4" fill="#1B9A82"/><circle cx="100" cy="50" r="7" fill="#FFC53D"/>',
    beanie: '<path d="M66 62 Q66 24 100 24 Q134 24 134 62 Z" fill="#8E7CFF" stroke="#6657D6" stroke-width="3" stroke-linejoin="round"/><rect x="64" y="54" width="72" height="13" rx="6" fill="#6657D6"/><circle cx="100" cy="18" r="9" fill="#fff" stroke="#D8E3F2" stroke-width="2"/>',
    crown: '<path d="M72 56 L76 28 L90 44 L100 22 L110 44 L124 28 L128 56 Z" fill="#FFC53D" stroke="#D99A00" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="47" r="4" fill="#FF8FA6"/><circle cx="82" cy="50" r="3" fill="#7DE0C5"/><circle cx="118" cy="50" r="3" fill="#7DE0C5"/>',
    wizard: '<path d="M74 58 L102 -4 L128 58 Z" fill="#5B4BDB" stroke="#4636B8" stroke-width="3" stroke-linejoin="round"/><ellipse cx="101" cy="58" rx="42" ry="8" fill="#4636B8"/><path d="M106 22l2 5 5 1-4 3 1 5-4-3-5 2 2-5-3-4 5 0z" fill="#FFC53D"/><circle cx="92" cy="44" r="2.5" fill="#FFC53D"/>',
    party: '<g transform="rotate(-12 100 48)"><path d="M84 50 L100 4 L116 50 Z" fill="#FF8FA6" stroke="#E05F7C" stroke-width="3" stroke-linejoin="round"/><path d="M90 36 L110 36 M86 46 L114 46" stroke="#fff" stroke-width="4"/><circle cx="100" cy="4" r="6" fill="#FFC53D"/></g>',
    flower: (function () {
      var s = "";
      [[0, -8], [7.6, -2.5], [4.7, 6.5], [-4.7, 6.5], [-7.6, -2.5]].forEach(function (p) {
        s += '<circle cx="' + (122 + p[0]) + '" cy="' + (44 + p[1]) + '" r="6" fill="#FF9FB5"/>';
      });
      return s + '<circle cx="122" cy="44" r="5" fill="#FFC53D"/>';
    })(),
    headband: '<path d="M58 84 Q100 72 142 84 L142 93 Q100 81 58 93 Z" fill="#FF8A3D"/><path d="M60 88 Q100 76 140 88" stroke="#fff" stroke-width="2" fill="none" stroke-dasharray="4 4"/>',
    headphones: '<path d="M62 98 Q60 30 100 30 Q140 30 138 98" fill="none" stroke="#1B2B4B" stroke-width="7" stroke-linecap="round"/><rect x="50" y="92" width="16" height="30" rx="8" fill="#8E7CFF" stroke="#1B2B4B" stroke-width="3"/><rect x="134" y="92" width="16" height="30" rx="8" fill="#8E7CFF" stroke="#1B2B4B" stroke-width="3"/>'
  };
  var FACES = {
    none: "",
    round: '<circle cx="80" cy="108" r="14" fill="#fff" fill-opacity=".3" stroke="#1B2B4B" stroke-width="3"/><circle cx="120" cy="108" r="14" fill="#fff" fill-opacity=".3" stroke="#1B2B4B" stroke-width="3"/><path d="M94 106 Q100 102 106 106" stroke="#1B2B4B" stroke-width="3" fill="none"/>',
    sunglasses: '<ellipse cx="80" cy="108" rx="15" ry="11" fill="#1B2B4B"/><ellipse cx="120" cy="108" rx="15" ry="11" fill="#1B2B4B"/><path d="M95 106 Q100 102 105 106" stroke="#1B2B4B" stroke-width="4" fill="none"/><path d="M72 102 l8 -3 M112 102 l8 -3" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>'
  };
  var NECKS = {
    none: { back: "", front: "" },
    bowtie: { back: "", front: '<path d="M100 142 L82 133 L82 151 Z M100 142 L118 133 L118 151 Z" fill="#FF6B8A"/><circle cx="100" cy="142" r="5" fill="#E0456A"/>' },
    scarf: { back: "", front: '<path d="M52 134 Q100 156 148 134 L150 148 Q100 170 50 148 Z" fill="#8E7CFF"/><path d="M70 143 l4 14 M92 148 l2 15 M114 148 l-2 15 M136 142 l-4 14" stroke="#6657D6" stroke-width="4" stroke-linecap="round" opacity=".7"/><path d="M128 150 L146 150 L150 166 L130 164 Z" fill="#8E7CFF" stroke="#6657D6" stroke-width="2"/>' },
    cape: { back: '<path d="M46 112 L26 162 Q100 174 174 162 L154 112 Z" fill="#FF6B8A" stroke="#E0456A" stroke-width="3" stroke-linejoin="round"/>', front: '<circle cx="62" cy="134" r="5" fill="#FFC53D"/><circle cx="138" cy="134" r="5" fill="#FFC53D"/>' }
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
  function star(x, y, s, c) {
    return '<path d="M' + x + ' ' + (y - s) + ' L' + (x + s * .3) + ' ' + (y - s * .3) + ' L' + (x + s) + ' ' + y + ' L' + (x + s * .3) + ' ' + (y + s * .3) + ' L' + x + ' ' + (y + s) + ' L' + (x - s * .3) + ' ' + (y + s * .3) + ' L' + (x - s) + ' ' + y + ' L' + (x - s * .3) + ' ' + (y - s * .3) + ' Z" fill="' + c + '"/>';
  }

  function mascot(mood, tone, o) {
    o = o || {};
    var f = o.form || "base";
    var form = FORMS[f];
    var t = form.tint ? { fill: form.tint[0], line: form.tint[1] } : TONES[tone];
    var lvl = o.lvl || 0;
    var shapes = '<circle cx="66" cy="96" r="28"/><circle cx="100" cy="78" r="38"/><circle cx="136" cy="96" r="30"/><rect x="44" y="100" width="112" height="48" rx="24"/>';

    var part = "";
    if (f === "cat") part = '<path d="M68 62 L72 30 L94 46 Z"/><path d="M132 62 L128 30 L106 46 Z"/>';
    if (f === "bunny") part = '<ellipse cx="82" cy="26" rx="10" ry="25" transform="rotate(-8 82 26)"/><ellipse cx="118" cy="26" rx="10" ry="25" transform="rotate(8 118 26)"/>';
    if (f === "bear") part = '<circle cx="68" cy="54" r="13"/><circle cx="132" cy="54" r="13"/>';
    if (f === "spark") part = '<path d="M148 112 L178 96 L168 116 L192 112 L158 148 L166 124 Z"/>';
    if (f === "aurora") part = '<ellipse cx="28" cy="102" rx="16" ry="27" transform="rotate(-25 28 102)"/><ellipse cx="172" cy="102" rx="16" ry="27" transform="rotate(25 172 102)"/>';

    var arms = {
      happy:   '<ellipse cx="40" cy="126" rx="10" ry="7" transform="rotate(25 40 126)"/><ellipse cx="160" cy="126" rx="10" ry="7" transform="rotate(-25 160 126)"/>',
      cheer:   '<ellipse cx="38" cy="96" rx="10" ry="7" transform="rotate(-60 38 96)"/><ellipse cx="162" cy="96" rx="10" ry="7" transform="rotate(60 162 96)"/>',
      calm:    '<ellipse cx="44" cy="130" rx="10" ry="7" transform="rotate(10 44 130)"/><ellipse cx="156" cy="130" rx="10" ry="7" transform="rotate(-10 156 130)"/>',
      comfort: '<ellipse cx="42" cy="128" rx="10" ry="7" transform="rotate(35 42 128)"/><ellipse cx="158" cy="128" rx="10" ry="7" transform="rotate(-35 158 128)"/>',
      sleepy:  '<ellipse cx="44" cy="130" rx="10" ry="7" transform="rotate(10 44 130)"/><ellipse cx="156" cy="130" rx="10" ry="7" transform="rotate(-10 156 130)"/>'
    }[mood];
    var eyes = { happy: eyesOpen(), cheer: eyesArc(true), calm: eyesArc(false), comfort: eyesOpen(), sleepy: eyesArc(false) }[mood];
    var mouth = {
      happy:   '<path d="M90 123 Q100 134 110 123" fill="none" stroke="' + INK + '" stroke-width="4.5" stroke-linecap="round"/>',
      cheer:   '<path d="M87 121 Q100 146 113 121 Z" fill="#7A2E4A"/><path d="M93 133 Q100 140 107 133 Q100 130 93 133Z" fill="#FF8FA6"/>',
      calm:    '<path d="M93 125 Q100 130 107 125" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>',
      comfort: '<path d="M92 126 Q100 132 108 126" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><path d="M70 97 L88 92 M130 97 L112 92" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>',
      sleepy:  '<ellipse cx="100" cy="127" rx="5" ry="4" fill="' + INK + '"/>'
    }[mood];
    var moodExtra = {
      happy: "",
      cheer: '<path d="M176 52l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#FFC53D"/><path d="M22 46l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#FF8A3D"/>',
      calm: '<path d="M170 60q6-8 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M18 70q6-8 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
      comfort: '<path d="M176 40q8 12 0 18q-8-6 0-18z" fill="#6EC6FF"/>',
      sleepy: '<text x="158" y="58" font-family="Fredoka, sans-serif" font-weight="700" font-size="24" fill="#5A6C8F">z</text><text x="174" y="40" font-family="Fredoka, sans-serif" font-weight="700" font-size="16" fill="#5A6C8F">z</text>'
    }[mood];

    // décor derrière le corps
    var back = "";
    var showRainbow = (!o.form && tone === 3) || f === "aurora";
    if (showRainbow) back += '<circle cx="100" cy="104" r="74" fill="#FFE9A8" opacity=".5"/><g fill="none" stroke-width="7" stroke-linecap="round"><path d="M30 92Q100 -18 170 92" stroke="#FF8FA6"/><path d="M38 92Q100 4 162 92" stroke="#FFC53D"/><path d="M46 92Q100 22 154 92" stroke="#7DE0C5"/></g>';
    if (f === "sun") {
      for (var a = -190; a <= 10; a += 22) {
        var r1 = a * Math.PI / 180;
        back += '<path d="M' + (100 + 68 * Math.cos(r1)).toFixed(1) + ' ' + (98 + 68 * Math.sin(r1)).toFixed(1) + ' L' + (100 + 86 * Math.cos(r1)).toFixed(1) + ' ' + (98 + 86 * Math.sin(r1)).toFixed(1) + '" stroke="#FFC53D" stroke-width="7" stroke-linecap="round"/>';
      }
    }
    if (f === "spark" && lvl === 3) back += '<circle cx="100" cy="100" r="76" fill="#FFE27A" opacity=".45"/>';
    back += (NECKS[o.neck || "none"] || NECKS.none).back;

    // détails du visage propres à la forme
    var inner = "";
    if (f === "cat") inner = '<path d="M74 52 L76 40 L86 47Z" fill="' + PINK + '"/><path d="M126 52 L124 40 L114 47Z" fill="' + PINK + '"/><path d="M97 117 L103 117 L100 121Z" fill="' + PINK + '"/><path d="M60 118 L44 114 M60 124 L44 126 M140 118 L156 114 M140 124 L156 126" stroke="' + t.line + '" stroke-width="2.5" stroke-linecap="round"/>';
    if (f === "bunny") inner = '<ellipse cx="82" cy="28" rx="4.5" ry="16" transform="rotate(-8 82 28)" fill="' + PINK + '"/><ellipse cx="118" cy="28" rx="4.5" ry="16" transform="rotate(8 118 28)" fill="' + PINK + '"/>';
    if (f === "bear") inner = '<circle cx="68" cy="54" r="6.5" fill="#E8B79A"/><circle cx="132" cy="54" r="6.5" fill="#E8B79A"/><ellipse cx="100" cy="118" rx="6" ry="4" fill="#B98A62"/>';
    var cheek = f === "spark" ? "#FFB347" : PINK;

    // éléments posés par-dessus
    var top = "";
    if (f === "drop") top += '<path d="M100 22 Q118 44 100 54 Q82 44 100 22Z" fill="#4DA3FF" stroke="#2F7BD0" stroke-width="3"/><path d="M94 40 Q93 46 97 49" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>';
    if (f === "leaf") top += '<path d="M100 42 Q100 30 102 22" stroke="#4CA86A" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M102 24 Q114 12 126 22 Q114 32 102 24Z" fill="#4CC38A"/><path d="M100 28 Q88 14 76 24 Q88 34 100 28Z" fill="#6FD9A4"/>';
    if (f === "night") top += star(30, 56, 7, "#FFC53D") + star(172, 48, 9, "#FFC53D") + star(160, 86, 5, "#fff") + star(40, 88, 4, "#fff");
    if (f === "spark" && lvl >= 2) top += '<path d="M101 50 L92 66 L100 66 L96 80 L109 62 L101 62 Z" fill="#FFC53D" stroke="#D99A00" stroke-width="2" stroke-linejoin="round"/>';
    if (f === "spark" && lvl === 3) top += star(26, 60, 8, "#FFC53D") + star(176, 56, 6, "#FFC53D") + star(30, 130, 5, "#fff");

    var neck = (NECKS[o.neck || "none"] || NECKS.none).front;
    var scale = lvl === 1 ? 0.78 : lvl === 2 ? 0.9 : 1;
    var group = '<g fill="' + t.line + '" stroke="' + t.line + '" stroke-width="9" stroke-linejoin="round">' + shapes + part + arms + '</g>' +
      '<g fill="' + t.fill + '">' + shapes + part + arms + '</g>' + inner +
      '<ellipse cx="64" cy="124" rx="9" ry="6" fill="' + cheek + '" opacity=".7"/><ellipse cx="136" cy="124" rx="9" ry="6" fill="' + cheek + '" opacity=".7"/>' +
      eyes + mouth + (FACES[o.face || "none"] || "") + neck + (HATS[o.hat || "none"] || "") + top + moodExtra;
    return '<svg class="mascot" viewBox="0 -8 200 178" role="img" aria-hidden="true">' +
      '<ellipse cx="100" cy="158" rx="52" ry="6" fill="#1B2B4B" opacity=".14"/>' +
      '<g transform="translate(100 154) scale(' + scale + ') translate(-100 -154)">' + back + group + '</g></svg>';
  }

