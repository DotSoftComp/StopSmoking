/* Les 10 formes d'origine du prototype, portées au format du contrat.
   Spark = niveau 1 seul (Étincelle) : queue en éclair, sans éclair frontal ni aura.
   `scale` (optionnel, voir renderer.js) : 0.78 pour Étincelle, comme le niveau 1 du prototype. */
(function () {
  var F = (window.NUAGE_FORMS = window.NUAGE_FORMS || {});
  var PINK = "#FF9FB5";

  function star(x, y, s, c) {
    return '<path d="M' + x + " " + (y - s) + " L" + (x + s * 0.3) + " " + (y - s * 0.3) + " L" + (x + s) + " " + y + " L" + (x + s * 0.3) + " " + (y + s * 0.3) + " L" + x + " " + (y + s) + " L" + (x - s * 0.3) + " " + (y + s * 0.3) + " L" + (x - s) + " " + y + " L" + (x - s * 0.3) + " " + (y - s * 0.3) + ' Z" fill="' + c + '"/>';
  }

  F["base"] = {
    tint: ["#FFFFFF", "#C9DAF0"]
  };

  F["cat"] = {
    tint: ["#E8E5F7", "#B8B2DA"],
    part: '<path d="M68 62 L72 30 L94 46 Z"/><path d="M132 62 L128 30 L106 46 Z"/>',
    inner: '<path d="M74 52 L76 40 L86 47Z" fill="' + PINK + '"/><path d="M126 52 L124 40 L114 47Z" fill="' + PINK + '"/><path d="M97 117 L103 117 L100 121Z" fill="' + PINK + '"/><path d="M60 118 L44 114 M60 124 L44 126 M140 118 L156 114 M140 124 L156 126" fill="none" stroke="#B8B2DA" stroke-width="2.5" stroke-linecap="round"/>'
  };

  F["bunny"] = {
    tint: ["#FFFFFF", "#C9DAF0"],
    part: '<ellipse cx="82" cy="26" rx="10" ry="25" transform="rotate(-8 82 26)"/><ellipse cx="118" cy="26" rx="10" ry="25" transform="rotate(8 118 26)"/>',
    inner: '<ellipse cx="82" cy="28" rx="4.5" ry="16" transform="rotate(-8 82 28)" fill="' + PINK + '"/><ellipse cx="118" cy="28" rx="4.5" ry="16" transform="rotate(8 118 28)" fill="' + PINK + '"/>'
  };

  F["bear"] = {
    tint: ["#F8E6D2", "#D3B08A"],
    part: '<circle cx="68" cy="54" r="13"/><circle cx="132" cy="54" r="13"/>',
    inner: '<circle cx="68" cy="54" r="6.5" fill="#E8B79A"/><circle cx="132" cy="54" r="6.5" fill="#E8B79A"/><ellipse cx="100" cy="118" rx="6" ry="4" fill="#B98A62"/>'
  };

  F["drop"] = {
    tint: ["#C4E5FF", "#7DB8EA"],
    top: '<path d="M100 22 Q118 44 100 54 Q82 44 100 22Z" fill="#4DA3FF" stroke="#2F7BD0" stroke-width="3"/><path d="M94 40 Q93 46 97 49" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'
  };

  F["leaf"] = {
    tint: ["#D6F6DC", "#86D09A"],
    top: '<path d="M100 42 Q100 30 102 22" stroke="#4CA86A" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M102 24 Q114 12 126 22 Q114 32 102 24Z" fill="#4CC38A"/><path d="M100 28 Q88 14 76 24 Q88 34 100 28Z" fill="#6FD9A4"/>'
  };

  F["night"] = {
    tint: ["#D3CCFF", "#9A8BFF"],
    top: star(30, 56, 7, "#FFC53D") + star(172, 48, 9, "#FFC53D") + star(160, 86, 5, "#fff") + star(40, 88, 4, "#fff")
  };

  F["spark"] = {
    tint: ["#FFF2B0", "#E8B92E"],
    cheek: "#FFB347",
    scale: 0.78,
    part: '<path d="M148 112 L178 96 L168 116 L192 112 L158 148 L166 124 Z"/>'
  };

  F["sun"] = {
    tint: ["#FFEDB8", "#F2BE45"],
    back: (function () {
      var s = "";
      for (var a = -190; a <= 10; a += 22) {
        var r = a * Math.PI / 180;
        s += '<path d="M' + (100 + 68 * Math.cos(r)).toFixed(1) + " " + (98 + 68 * Math.sin(r)).toFixed(1) + " L" + (100 + 86 * Math.cos(r)).toFixed(1) + " " + (98 + 86 * Math.sin(r)).toFixed(1) + '" stroke="#FFC53D" stroke-width="7" stroke-linecap="round"/>';
      }
      return s;
    })()
  };

  F["aurora"] = {
    tint: ["#FFFFFF", "#F6D77A"],
    back: '<circle cx="100" cy="104" r="74" fill="#FFE9A8" opacity=".5"/><g fill="none" stroke-width="7" stroke-linecap="round"><path d="M30 92Q100 -18 170 92" stroke="#FF8FA6"/><path d="M38 92Q100 4 162 92" stroke="#FFC53D"/><path d="M46 92Q100 22 154 92" stroke="#7DE0C5"/></g>',
    part: '<ellipse cx="28" cy="102" rx="16" ry="27" transform="rotate(-25 28 102)"/><ellipse cx="172" cy="102" rx="16" ry="27" transform="rotate(25 172 102)"/>'
  };
})();
