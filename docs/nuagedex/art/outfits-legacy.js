/* Les 13 tenues d'origine du prototype, portées au format du contrat. */
(function () {
  var O = (window.NUAGE_OUTFITS = window.NUAGE_OUTFITS || {});

  // ---- chapeaux ----
  O["cap"] = { slot: "hat", front: '<path d="M68 64 Q68 30 100 30 Q132 30 132 64 Z" fill="#2EC4A6" stroke="#1B9A82" stroke-width="3" stroke-linejoin="round"/><path d="M124 58 Q154 54 164 66 Q142 72 122 66 Z" fill="#1B9A82"/><circle cx="100" cy="31" r="4" fill="#1B9A82"/><circle cx="100" cy="50" r="7" fill="#FFC53D"/>' };

  O["beanie"] = { slot: "hat", front: '<path d="M66 62 Q66 24 100 24 Q134 24 134 62 Z" fill="#8E7CFF" stroke="#6657D6" stroke-width="3" stroke-linejoin="round"/><rect x="64" y="54" width="72" height="13" rx="6" fill="#6657D6"/><circle cx="100" cy="18" r="9" fill="#fff" stroke="#D8E3F2" stroke-width="2"/>' };

  O["party"] = { slot: "hat", front: '<g transform="rotate(-12 100 48)"><path d="M84 50 L100 4 L116 50 Z" fill="#FF8FA6" stroke="#E05F7C" stroke-width="3" stroke-linejoin="round"/><path d="M90 36 L110 36 M86 46 L114 46" stroke="#fff" stroke-width="4"/><circle cx="100" cy="4" r="6" fill="#FFC53D"/></g>' };

  O["flower"] = {
    slot: "hat",
    front: (function () {
      var s = "";
      [[0, -8], [7.6, -2.5], [4.7, 6.5], [-4.7, 6.5], [-7.6, -2.5]].forEach(function (p) {
        s += '<circle cx="' + (122 + p[0]) + '" cy="' + (44 + p[1]) + '" r="6" fill="#FF9FB5"/>';
      });
      return s + '<circle cx="122" cy="44" r="5" fill="#FFC53D"/>';
    })()
  };

  O["headband"] = { slot: "hat", front: '<path d="M58 84 Q100 72 142 84 L142 93 Q100 81 58 93 Z" fill="#FF8A3D"/><path d="M60 88 Q100 76 140 88" stroke="#fff" stroke-width="2" fill="none" stroke-dasharray="4 4"/>' };

  O["headphones"] = { slot: "hat", front: '<path d="M62 98 Q60 30 100 30 Q140 30 138 98" fill="none" stroke="#1B2B4B" stroke-width="7" stroke-linecap="round"/><rect x="50" y="92" width="16" height="30" rx="8" fill="#8E7CFF" stroke="#1B2B4B" stroke-width="3"/><rect x="134" y="92" width="16" height="30" rx="8" fill="#8E7CFF" stroke="#1B2B4B" stroke-width="3"/>' };

  O["wizard"] = { slot: "hat", front: '<path d="M74 58 L102 -4 L128 58 Z" fill="#5B4BDB" stroke="#4636B8" stroke-width="3" stroke-linejoin="round"/><ellipse cx="101" cy="58" rx="42" ry="8" fill="#4636B8"/><path d="M106 22l2 5 5 1-4 3 1 5-4-3-5 2 2-5-3-4 5 0z" fill="#FFC53D"/><circle cx="92" cy="44" r="2.5" fill="#FFC53D"/>' };

  O["crown"] = { slot: "hat", front: '<path d="M72 56 L76 28 L90 44 L100 22 L110 44 L124 28 L128 56 Z" fill="#FFC53D" stroke="#D99A00" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="47" r="4" fill="#FF8FA6"/><circle cx="82" cy="50" r="3" fill="#7DE0C5"/><circle cx="118" cy="50" r="3" fill="#7DE0C5"/>' };

  // ---- visage ----
  O["round"] = { slot: "face", front: '<circle cx="80" cy="108" r="14" fill="#fff" fill-opacity=".3" stroke="#1B2B4B" stroke-width="3"/><circle cx="120" cy="108" r="14" fill="#fff" fill-opacity=".3" stroke="#1B2B4B" stroke-width="3"/><path d="M94 106 Q100 102 106 106" stroke="#1B2B4B" stroke-width="3" fill="none"/>' };

  O["sunglasses"] = { slot: "face", front: '<ellipse cx="80" cy="108" rx="15" ry="11" fill="#1B2B4B"/><ellipse cx="120" cy="108" rx="15" ry="11" fill="#1B2B4B"/><path d="M95 106 Q100 102 105 106" stroke="#1B2B4B" stroke-width="4" fill="none"/><path d="M72 102 l8 -3 M112 102 l8 -3" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>' };

  // ---- cou et dos ----
  O["bowtie"] = { slot: "neck", front: '<path d="M100 142 L82 133 L82 151 Z M100 142 L118 133 L118 151 Z" fill="#FF6B8A"/><circle cx="100" cy="142" r="5" fill="#E0456A"/>' };

  O["scarf"] = { slot: "neck", front: '<path d="M52 134 Q100 156 148 134 L150 148 Q100 170 50 148 Z" fill="#8E7CFF"/><path d="M70 143 l4 14 M92 148 l2 15 M114 148 l-2 15 M136 142 l-4 14" stroke="#6657D6" stroke-width="4" stroke-linecap="round" opacity=".7"/><path d="M128 150 L146 150 L150 166 L130 164 Z" fill="#8E7CFF" stroke="#6657D6" stroke-width="2"/>' };

  O["cape"] = {
    slot: "neck",
    back: '<path d="M46 112 L26 162 Q100 174 174 162 L154 112 Z" fill="#FF6B8A" stroke="#E0456A" stroke-width="3" stroke-linejoin="round"/>',
    front: '<circle cx="62" cy="134" r="5" fill="#FFC53D"/><circle cx="138" cy="134" r="5" fill="#FFC53D"/>'
  };
})();
