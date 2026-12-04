/* Créatures 011 à 029 du Nuagédex (lot A) : Cumulet, Cumulon, Rayonnet, Éclairon, Foudroyant,
   Lunule, Constellou, Matouage, Sphinuage, Lièvrage, Alizélan, Pelotou, Édredon, Rosée, Ondée,
   Graine, Canopée, Givrelet, Frimas.
   `scale` (optionnel, lu par renderer.js) : 0.78 / 0.9 / 1 selon le niveau indiqué dans le brief. */
(function () {
  var F = (window.NUAGE_FORMS = window.NUAGE_FORMS || {});
  var PINK = "#FF9FB5";

  function n(v) { return Math.round(v * 10) / 10; }
  function rad(d) { return d * Math.PI / 180; }

  // étoile à quatre branches (même dessin que le prototype), contour facultatif
  function star(x, y, s, c, edge) {
    return '<path d="M' + x + " " + (y - s) + " L" + n(x + s * 0.3) + " " + n(y - s * 0.3) + " L" + (x + s) + " " + y + " L" + n(x + s * 0.3) + " " + n(y + s * 0.3) + " L" + x + " " + (y + s) + " L" + n(x - s * 0.3) + " " + n(y + s * 0.3) + " L" + (x - s) + " " + y + " L" + n(x - s * 0.3) + " " + n(y - s * 0.3) +
      ' Z" fill="' + c + '"' + (edge ? ' stroke="' + edge + '" stroke-width="1.2" stroke-linejoin="round"' : "") + "/>";
  }

  // flocon à six branches : trois traits + petites barbes
  function snow(x, y, r, c, w) {
    var d = "";
    for (var i = 0; i < 3; i++) {
      var a = rad(i * 60 - 90), ca = Math.cos(a), sa = Math.sin(a);
      d += "M" + n(x - r * ca) + " " + n(y - r * sa) + " L" + n(x + r * ca) + " " + n(y + r * sa) + " ";
    }
    for (var k = 0; k < 6; k++) {
      var b = rad(k * 60 - 90), bx = x + r * 0.62 * Math.cos(b), by = y + r * 0.62 * Math.sin(b);
      var l = rad(k * 60 - 90 - 55), m = rad(k * 60 - 90 + 55), t = r * 0.3;
      d += "M" + n(bx) + " " + n(by) + " L" + n(bx + t * Math.cos(l)) + " " + n(by + t * Math.sin(l)) + " M" + n(bx) + " " + n(by) + " L" + n(bx + t * Math.cos(m)) + " " + n(by + t * Math.sin(m)) + " ";
    }
    return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 2.2) + '" stroke-linecap="round"/><circle cx="' + x + '" cy="' + y + '" r="' + n(r * 0.18) + '" fill="#fff"/>';
  }

  // croissant (cercle 1 moins cercle 2), en polygone pour rester sans arcs
  function crescent(cx, cy, r1, dx, dy, r2, fill, edge) {
    var c2x = cx + dx, c2y = cy + dy, pts = [], i, a, px, py;
    var N = 40;
    for (i = 0; i < N; i++) {
      a = i / N * 2 * Math.PI; px = cx + r1 * Math.cos(a); py = cy + r1 * Math.sin(a);
      if (Math.hypot(px - c2x, py - c2y) >= r2) pts.push([px, py]);
    }
    var inner = [];
    for (i = 0; i < N; i++) {
      a = i / N * 2 * Math.PI; px = c2x + r2 * Math.cos(a); py = c2y + r2 * Math.sin(a);
      if (Math.hypot(px - cx, py - cy) <= r1) inner.push([px, py]);
    }
    // ordre : arc extérieur dans le sens croissant, puis arc intérieur dans le sens utile pour fermer
    var first = pts[0], last = pts[pts.length - 1];
    var d0 = Math.hypot(inner[0][0] - last[0], inner[0][1] - last[1]);
    var d1 = Math.hypot(inner[inner.length - 1][0] - last[0], inner[inner.length - 1][1] - last[1]);
    if (d1 < d0) inner.reverse();
    var all = pts.concat(inner);
    var d = "M" + all.map(function (p) { return n(p[0]) + " " + n(p[1]); }).join(" L") + " Z";
    return '<path d="' + d + '" fill="' + fill + '"' + (edge ? ' stroke="' + edge + '" stroke-width="2" stroke-linejoin="round"' : "") + "/>";
  }

  /* ---------- 011 Cumulet : Souffle gonflé de deux bosses ---------- */
  var SKY_BELLY = '<path d="M52 134 Q100 146 148 134 Q146 144 132 147 L68 147 Q54 144 52 134 Z" fill="#DDEBFA"/>';
  F["cumulet"] = {
    tint: ["#FFFFFF", "#B7CCE8"],
    part: '<circle cx="76" cy="50" r="18"/><circle cx="126" cy="54" r="15"/>',
    inner: SKY_BELLY
  };

  /* ---------- 012 Cumulon : couronne de trois lobes, halo doré, grand gabarit ---------- */
  F["cumulon"] = {
    tint: ["#FFFFFF", "#A9C4E6"],
    back: '<circle cx="100" cy="52" r="58" fill="#FFE9A8" opacity=".5"/>',
    part: '<circle cx="100" cy="34" r="22"/><circle cx="72" cy="42" r="16"/><circle cx="128" cy="42" r="16"/><circle cx="46" cy="86" r="14"/><circle cx="154" cy="88" r="14"/>',
    inner: SKY_BELLY,
    top: star(100, 30, 8, "#FFE9A8", "#E8B92E")
  };

  /* ---------- 013 Rayonnet : trois petits rayons au sommet ---------- */
  F["rayonnet"] = {
    tint: ["#FFF7E0", "#F6D77A"],
    cheek: "#FFB7A8",
    scale: 0.78,
    back: '<g stroke="#FFC53D" stroke-width="7" stroke-linecap="round" fill="none"><path d="M86 52 L76 28"/><path d="M100 46 L100 20"/><path d="M114 52 L124 28"/></g>'
  };

  /* ---------- 014 Éclairon : queue en éclair + éclair au front ---------- */
  var BOLT = '<path d="M101 50 L92 66 L100 66 L96 80 L109 62 L101 62 Z" fill="#FFC53D" stroke="#D99A00" stroke-width="2" stroke-linejoin="round"/>';
  F["eclairon"] = {
    tint: ["#FFF2B0", "#E8B92E"],
    cheek: "#FFB347",
    scale: 0.9,
    part: '<path d="M148 112 L178 96 L168 116 L192 112 L158 148 L166 124 Z"/>',
    top: BOLT
  };

  /* ---------- 015 Foudroyant : queue plus grande, aura, étoiles ---------- */
  F["foudroyant"] = {
    tint: ["#FFF2B0", "#E8B92E"],
    cheek: "#FFB347",
    scale: 1,
    back: '<circle cx="100" cy="100" r="76" fill="#FFE27A" opacity=".45"/>',
    part: '<path d="M146 106 L178 88 L168 112 L192 106 L156 152 L164 122 Z"/>',
    top: BOLT + star(26, 60, 8, "#FFC53D") + star(176, 56, 6, "#FFC53D") + star(30, 130, 5, "#fff", "#E8B92E")
  };

  /* ---------- 016 Lunule : croissant sur le côté, étoile blanche ---------- */
  F["lunule"] = {
    tint: ["#E3DEFF", "#A99BFF"],
    scale: 0.78,
    top: crescent(132, 48, 13, 5, -3.5, 10.5, "#FFC53D", "#D99A00") + star(150, 64, 4.5, "#FFFFFF", "#A99BFF")
  };

  /* ---------- 017 Constellou : constellation, satellites, queue de comète ---------- */
  var CONSTEL = [[40, 70, 5, "#FFD76A"], [54, 44, 7, "#FFFFFF"], [78, 26, 5, "#FFD76A"], [102, 17, 9, "#FFD76A"], [128, 27, 4, "#FFFFFF"], [150, 46, 7, "#FFD76A"], [162, 72, 5, "#FFFFFF"]];
  var cLine = "M" + CONSTEL.map(function (s) { return s[0] + " " + s[1]; }).join(" L");
  var cStars = CONSTEL.map(function (s) { return star(s[0], s[1], s[2], s[3], s[3] === "#FFFFFF" ? "#8D7DFA" : "#E8B92E"); }).join("");
  F["constellou"] = {
    tint: ["#CFC6FF", "#8D7DFA"],
    cheek: "#FF9FC0",
    back:
      '<defs><linearGradient id="nuage-comet" gradientUnits="userSpaceOnUse" x1="56" y1="96" x2="-4" y2="66"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".95"/><stop offset="1" stop-color="#B9ADFF" stop-opacity="0"/></linearGradient></defs>' +
      '<path d="M58 88 Q26 76 -4 62 Q22 92 56 112 Z" fill="url(#nuage-comet)"/>' +
      '<path d="' + cLine + '" fill="none" stroke="#8D7DFA" stroke-opacity=".35" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<path d="' + cLine + '" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>',
    top: cStars + star(172, 104, 5, "#FFD76A", "#E8B92E") + star(24, 134, 4, "#FFFFFF", "#8D7DFA")
  };

  /* ---------- 018 Matouage : gros matou de brume, joues touffues, queue panache ---------- */
  var CAT_EARS = '<path d="M66 64 L70 22 L98 44 Z"/><path d="M134 64 L130 22 L102 44 Z"/>';
  F["matouage"] = {
    tint: ["#E8E5F7", "#B8B2DA"],
    part: CAT_EARS +
      '<circle cx="50" cy="118" r="10"/><circle cx="45" cy="129" r="7"/><circle cx="150" cy="118" r="10"/><circle cx="155" cy="129" r="7"/>' +
      '<circle cx="166" cy="142" r="11"/><circle cx="177" cy="131" r="10"/><circle cx="182" cy="117" r="9"/><circle cx="177" cy="105" r="8"/><circle cx="167" cy="101" r="6"/>',
    inner:
      '<path d="M74 56 L75 34 L90 46 Z" fill="' + PINK + '"/><path d="M126 56 L125 34 L110 46 Z" fill="' + PINK + '"/>' +
      '<path d="M69 30 L70 12 L77 27 Z" fill="#B8B2DA"/><path d="M131 30 L130 12 L123 27 Z" fill="#B8B2DA"/>' +
      '<path d="M97 117 L103 117 L100 121 Z" fill="' + PINK + '"/>' +
      '<path d="M62 118 L38 113 M62 124 L38 126 M138 118 L162 113 M138 124 L162 126" fill="none" stroke="#B8B2DA" stroke-width="2.5" stroke-linecap="round"/>' +
      '<circle cx="167" cy="102" r="3.5" fill="#CFC9EE"/><circle cx="178" cy="132" r="4" fill="#CFC9EE"/>'
  };

  /* ---------- 019 Sphinuage : couché, collerette, croissant sur le front ---------- */
  var MANE = "";
  for (var ang = -180; ang <= 0; ang += 30) {
    MANE += '<circle cx="' + n(100 + 41 * Math.cos(rad(ang))) + '" cy="' + n(78 + 41 * Math.sin(rad(ang))) + '" r="11"/>';
  }
  F["sphinuage"] = {
    tint: ["#DAD6F3", "#A9A2D6"],
    part: '<path d="M64 66 L66 16 L100 46 Z"/><path d="M136 66 L134 16 L100 46 Z"/>' + MANE +
      '<ellipse cx="84" cy="150" rx="14" ry="9"/><ellipse cx="116" cy="150" rx="14" ry="9"/>' +
      '<circle cx="158" cy="148" r="9"/><circle cx="168" cy="142" r="8"/><circle cx="171" cy="132" r="7"/><circle cx="164" cy="125" r="6"/>',
    inner:
      '<path d="M72 58 L72 32 L90 46 Z" fill="' + PINK + '"/><path d="M128 58 L128 32 L110 46 Z" fill="' + PINK + '"/>' +
      '<path d="M78 153 L78 158 M85 154 L85 159 M91 153 L91 158 M109 153 L109 158 M115 154 L115 159 M122 153 L122 158" fill="none" stroke="#8E86C9" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M165 146 Q171 140 169 133" fill="none" stroke="#8E86C9" stroke-width="2.5" stroke-linecap="round"/>',
    top: crescent(100, 55, 8.5, 3.5, -2.5, 7, "#FFFFFF", "#8E86C9")
  };

  /* ---------- 020 Lièvrage : grandes oreilles repliées, pattes, pompon, traînées de vent ---------- */
  F["lievrage"] = {
    tint: ["#FFFFFF", "#BFD3EC"],
    back: '<g fill="none" stroke="#A5D8FF" stroke-width="5" stroke-linecap="round"><path d="M40 90 Q20 82 -4 88"/><path d="M38 108 Q18 100 -2 108"/><path d="M42 124 Q28 120 14 124" stroke-width="4"/></g>',
    part:
      '<ellipse cx="78" cy="30" rx="9" ry="30" transform="rotate(-20 78 30)"/><ellipse cx="122" cy="30" rx="9" ry="30" transform="rotate(20 122 30)"/>' +
      '<ellipse cx="62" cy="8" rx="8" ry="12" transform="rotate(-60 62 8)"/><ellipse cx="138" cy="8" rx="8" ry="12" transform="rotate(60 138 8)"/>' +
      '<ellipse cx="70" cy="146" rx="14" ry="8"/><ellipse cx="130" cy="146" rx="14" ry="8"/><circle cx="162" cy="140" r="8"/>',
    inner:
      '<ellipse cx="79" cy="32" rx="4" ry="18" transform="rotate(-20 79 32)" fill="' + PINK + '"/><ellipse cx="121" cy="32" rx="4" ry="18" transform="rotate(20 121 32)" fill="' + PINK + '"/>'
  };

  /* ---------- 021 Alizélan : oreilles à rubans de vent, écharpe menthe, pattes fines ---------- */
  F["alizelan"] = {
    tint: ["#F4FAFF", "#9FC4EA"],
    back:
      '<g fill="none" stroke="#A5D8FF" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M78 8 C66 -2 58 14 46 6 S32 4 22 12" stroke-width="5"/><path d="M80 14 C68 12 62 24 50 20 S40 16 34 22" stroke-width="3"/>' +
      '<path d="M122 8 C134 -2 142 14 154 6 S168 4 178 12" stroke-width="5"/><path d="M120 14 C132 12 138 24 150 20 S160 16 166 22" stroke-width="3"/></g>',
    part:
      '<ellipse cx="86" cy="28" rx="7" ry="27" transform="rotate(-10 86 28)"/><ellipse cx="114" cy="28" rx="7" ry="27" transform="rotate(10 114 28)"/>' +
      '<ellipse cx="82" cy="153" rx="5" ry="10"/><ellipse cx="118" cy="153" rx="5" ry="10"/>',
    inner: '<ellipse cx="86" cy="30" rx="3" ry="17" transform="rotate(-10 86 30)" fill="#FFC9D6"/><ellipse cx="114" cy="30" rx="3" ry="17" transform="rotate(10 114 30)" fill="#FFC9D6"/>',
    top:
      '<g fill="none" stroke="#7DE0C5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M54 138 Q70 128 84 140 T116 140 T148 136" stroke-width="3.5"/>' +
      '<path d="M58 148 Q80 156 100 148 T146 146" stroke-width="3"/>' +
      '<path d="M148 136 Q168 126 180 138 Q188 150 176 154 Q168 156 168 148" stroke-width="3"/></g>'
  };

  /* ---------- 022 Pelotou : petite pelote aux bras croisés ---------- */
  F["pelotou"] = {
    tint: ["#FBEBDD", "#E3C3A4"],
    scale: 0.78,
    part: '<circle cx="70" cy="52" r="9"/><circle cx="130" cy="52" r="9"/>',
    inner:
      '<circle cx="70" cy="52" r="4.5" fill="#F3C9A6"/><circle cx="130" cy="52" r="4.5" fill="#F3C9A6"/>' +
      '<g fill="#FBEBDD" stroke="#E3C3A4" stroke-width="3"><ellipse cx="100" cy="138" rx="19" ry="7.5" transform="rotate(35 100 138)"/><ellipse cx="100" cy="138" rx="19" ry="7.5" transform="rotate(-35 100 138)"/></g>' +
      '<circle cx="86" cy="127" r="5" fill="#F3C9A6" stroke="#E3C3A4" stroke-width="2"/><circle cx="114" cy="127" r="5" fill="#F3C9A6" stroke="#E3C3A4" stroke-width="2"/>'
  };

  /* ---------- 023 Édredon : grand câlin sous un édredon matelassé rose ---------- */
  var STITCH = "";
  [55, 73, 91, 109, 127, 145].forEach(function (x) { STITCH += "M" + (x - 3) + " 144 L" + (x + 3) + " 150 M" + (x + 3) + " 144 L" + (x - 3) + " 150 "; });
  F["edredon"] = {
    tint: ["#FFF1E3", "#DDB38A"],
    cheek: "#F7A9BC",
    back: '<rect x="36" y="108" width="128" height="48" rx="22" fill="#F7C6D3" stroke="#E49AB0" stroke-width="3"/>',
    part: '<circle cx="66" cy="54" r="15"/><circle cx="134" cy="54" r="15"/>',
    inner:
      '<circle cx="66" cy="54" r="8" fill="#E8B79A"/><circle cx="134" cy="54" r="8" fill="#E8B79A"/><ellipse cx="100" cy="118" rx="6" ry="4" fill="#B98A62"/>' +
      '<rect x="42" y="133" width="116" height="24" rx="11" fill="#F7C6D3" stroke="#E49AB0" stroke-width="3"/>' +
      '<path d="M48 141 Q100 148 152 141" fill="none" stroke="#FFFFFF" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="' + STITCH + '" fill="none" stroke="#E49AB0" stroke-width="2.2" stroke-linecap="round"/>'
  };

  /* ---------- 024 Rosée : trois perles d'eau ---------- */
  function pearl(x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#A9D8F6" stroke="#5FA6DC" stroke-width="1.6"/>' +
      '<circle cx="' + n(x - r * 0.35) + '" cy="' + n(y - r * 0.35) + '" r="' + n(r * 0.32) + '" fill="#fff"/>';
  }
  F["rosee"] = {
    tint: ["#EAF7FF", "#A9D6F2"],
    scale: 0.78,
    top: pearl(81, 44, 6.5) + pearl(102, 35, 8) + pearl(124, 46, 6.5) + star(142, 30, 4, "#FFFFFF", "#7DB8EA")
  };

  /* ---------- 025 Ondée : trois gouttes au sommet, deux qui tombent ---------- */
  function drop(tx, ty, rot, s) {
    return '<g transform="translate(' + tx + " " + ty + ") rotate(" + rot + ") scale(" + s + ')">' +
      '<path d="M0 -16 Q18 6 0 16 Q-18 6 0 -16Z" fill="#4DA3FF" stroke="#2F7BD0" stroke-width="' + n(3 / s) + '" stroke-linejoin="round"/>' +
      '<path d="M-6 0 Q-7 7 -2 10" stroke="#fff" stroke-width="' + n(3 / s) + '" fill="none" stroke-linecap="round"/></g>';
  }
  F["ondee"] = {
    tint: ["#B5DBFB", "#6FA8E3"],
    top: drop(68, 40, -25, 0.62) + drop(132, 40, 25, 0.62) + drop(100, 38, 0, 1) + drop(34, 148, 0, 0.5) + drop(166, 148, 0, 0.5)
  };

  /* ---------- 026 Graine : graine ailée sur la tête ---------- */
  F["graine"] = {
    tint: ["#EAF8E4", "#A9D9A0"],
    scale: 0.78,
    top:
      '<path d="M94 32 Q78 20 66 28 Q78 40 94 38 Z" fill="#6FD9A4" stroke="#4CB887" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M106 32 Q122 20 134 28 Q122 40 106 38 Z" fill="#6FD9A4" stroke="#4CB887" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<ellipse cx="100" cy="35" rx="8" ry="11" fill="#B98A62" stroke="#8A6444" stroke-width="2"/>' +
      '<path d="M100 26 L100 44" stroke="#8A6444" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="97" cy="31" rx="2" ry="3.5" fill="#D9B08C"/>'
  };

  /* ---------- 027 Canopée : couronne de cinq grandes feuilles, liane, fleurs ---------- */
  var LEAVES = "";
  [-50, -25, 0, 25, 50].forEach(function (a, i) {
    var c = i % 2 === 0 ? "#4CC38A" : "#6FD9A4";
    LEAVES += '<g transform="rotate(' + a + ' 100 50)"><ellipse cx="100" cy="26" rx="14" ry="26" fill="' + c + '" stroke="#3FA773" stroke-width="2.5"/><path d="M100 48 L100 8" stroke="#3FA773" stroke-width="2" stroke-linecap="round" fill="none"/></g>';
  });
  F["canopee"] = {
    tint: ["#CFF2D3", "#6FBF86"],
    back: LEAVES,
    top:
      '<g fill="none" stroke="#3FA773" stroke-width="3.2" stroke-linecap="round"><path d="M28 116 C46 110 54 124 44 132 C36 138 28 132 34 126"/></g>' +
      '<path d="M44 132 Q52 134 54 128 Q47 124 44 132Z" fill="#4CC38A"/><path d="M28 116 Q24 108 32 106 Q36 112 28 116Z" fill="#6FD9A4"/>' +
      '<circle cx="73" cy="22" r="4.5" fill="#FF9FB5"/><circle cx="73" cy="22" r="1.8" fill="#FFE27A"/>' +
      '<circle cx="116" cy="15" r="4.5" fill="#FF9FB5"/><circle cx="116" cy="15" r="1.8" fill="#FFE27A"/>'
  };

  /* ---------- 028 Givrelet : flocons, franges de givre ---------- */
  var FRINGE = "";
  [[66, 9, 9], [76, 8, 13], [88, 9, 8], [100, 10, 14], [112, 9, 9], [124, 8, 13], [134, 9, 9]].forEach(function (f) {
    FRINGE += '<path d="M' + (f[0] - f[1] / 2) + " 146 L" + f[0] + " " + (146 + f[2]) + " L" + (f[0] + f[1] / 2) + ' 146 Z"/>';
  });
  F["givrelet"] = {
    tint: ["#F0FAFF", "#A9DDF2"],
    scale: 0.78,
    part: FRINGE,
    top: snow(100, 62, 9.5, "#7FCBEA") + snow(55, 111, 7, "#7FCBEA") + star(148, 74, 4, "#FFFFFF", "#7FCBEA") + star(46, 74, 3.5, "#FFFFFF", "#7FCBEA")
  };

  /* ---------- 029 Frimas : bonnet d'aiguilles de glace, grands cristaux ---------- */
  var NEEDLES = "";
  [[-132, 17, 10], [-117, 22, 11], [-102, 16, 9], [-90, 24, 11], [-78, 16, 9], [-63, 22, 11], [-48, 17, 10]].forEach(function (s) {
    var a = rad(s[0]), p = rad(90);
    var bx = 100 + 36 * Math.cos(a), by = 78 + 36 * Math.sin(a), tx = 100 + (36 + s[1]) * Math.cos(a), ty = 78 + (36 + s[1]) * Math.sin(a);
    var nx = -Math.sin(a) * s[2] / 2, ny = Math.cos(a) * s[2] / 2;
    NEEDLES += '<path d="M' + n(bx + nx) + " " + n(by + ny) + " L" + n(tx) + " " + n(ty) + " L" + n(bx - nx) + " " + n(by - ny) + ' Z"/>';
  });
  F["frimas"] = {
    tint: ["#E4F5FF", "#8FD0EC"],
    scale: 0.9,
    part: NEEDLES + FRINGE.replace(/ 146/g, " 146"),
    top: snow(60, 58, 11, "#5FBFE3", 2.6) + snow(140, 62, 11, "#5FBFE3", 2.6) + snow(55, 111, 7, "#5FBFE3") + star(100, 56, 4, "#FFFFFF", "#5FBFE3")
  };
})();
