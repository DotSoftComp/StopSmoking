/* Nuagédex : tenues supplémentaires (34), format de art/CONTRACT.md.
   Repère de la mascotte : viewBox="0 -8 200 178". Dessins à la main, sans dépendance. */
(function () {
  var O = (window.NUAGE_OUTFITS = window.NUAGE_OUTFITS || {});
  var INK = "#1B2B4B";

  function n(v) { return Math.round(v * 10) / 10; }
  function rad(d) { return d * Math.PI / 180; }
  // étoile à k branches (R extérieur, r intérieur), rot en degrés (-90 = pointe en haut)
  function starPath(cx, cy, R, r, k, rot) {
    var d = "", i, a, rr;
    for (i = 0; i < k * 2; i++) {
      a = rad((rot == null ? -90 : rot) + i * 180 / k);
      rr = i % 2 ? r : R;
      d += (i ? "L" : "M") + n(cx + rr * Math.cos(a)) + " " + n(cy + rr * Math.sin(a));
    }
    return d + "Z";
  }
  // petit éclat à quatre pointes
  function spark(x, y, s, c) {
    return '<path d="M' + x + ' ' + (y - s) + ' Q' + x + ' ' + y + ' ' + (x + s) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y + s) +
      ' Q' + x + ' ' + y + ' ' + (x - s) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y - s) + 'Z" fill="' + c + '"/>';
  }
  // point d'une courbe de Bézier quadratique, et sa tangente (degrés)
  function qpt(p0, p1, p2, t) {
    var u = 1 - t;
    return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
  }
  function qang(p0, p1, p2, t) {
    var dx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    var dy = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    return Math.atan2(dy, dx) * 180 / Math.PI;
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ------------------------------------------------------------------ CHAPEAUX */

  O["beret"] = {
    slot: "hat",
    front: '<g transform="rotate(-9 100 48)">' +
      '<rect x="96" y="26" width="8" height="11" rx="3.5" fill="#34457F"/>' +
      '<path d="M60 58 Q56 36 96 34 Q140 32 142 52 Q142 66 100 65 Q64 66 60 58Z" fill="#4A5FA8" stroke="#34457F" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M76 45 Q94 53 116 43" fill="none" stroke="#34457F" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>' +
      '<path d="M68 52 Q74 41 88 39" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".28"/></g>'
  };

  O["raincap"] = {
    slot: "hat",
    front: '<ellipse cx="100" cy="59" rx="46" ry="9" fill="#FFD84D" stroke="#E0AE1E" stroke-width="3"/>' +
      '<path d="M72 58 Q70 26 100 26 Q130 26 128 58 Q100 65 72 58Z" fill="#FFD84D" stroke="#E0AE1E" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M71 50 Q100 58 129 50 L128.5 57 Q100 65 71.5 57Z" fill="#fff" stroke="#E0AE1E" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M82 37 Q86 30 95 29" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>' +
      '<path d="M84 33 Q89.5 41 84 45 Q78.5 41 84 33Z" fill="#6EC6FF" stroke="#4DA3FF" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M116 40 Q120.5 46 116 49.5 Q111.5 46 116 40Z" fill="#6EC6FF" stroke="#4DA3FF" stroke-width="1.2" stroke-linejoin="round"/>'
  };

  O["nightcap"] = {
    slot: "hat",
    front: '<path d="M67 60 C64 36 88 26 112 30 C142 34 162 56 178 90 C154 82 140 72 133 62Z" fill="#B9B0FF" stroke="#8A7FE0" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="64" y="54" width="72" height="12" rx="6" fill="#8A7FE0"/>' +
      '<path d="' + starPath(96, 42, 7, 3, 5) + '" fill="#FFC53D" stroke="#D99A00" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="' + starPath(122, 47, 4, 1.8, 5) + '" fill="#FFC53D" stroke="#D99A00" stroke-width="1" stroke-linejoin="round"/>' +
      '<circle cx="178" cy="92" r="8.5" fill="#fff" stroke="#8A7FE0" stroke-width="2.5"/>'
  };

  O["captain"] = {
    slot: "hat",
    front: '<path d="M64 60 C60 40 76 31 100 31 C124 31 140 40 136 60Z" fill="#fff" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="63" y="50" width="74" height="12" rx="3" fill="' + INK + '"/>' +
      '<path d="M74 62 Q100 78 126 62Z" fill="#2B3B63" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M82 66 Q100 73 118 66" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".25"/>' +
      '<circle cx="100" cy="53" r="1.7" fill="none" stroke="#FFC53D" stroke-width="1.2"/>' +
      '<path d="M100 54.7 V61 M97 57 H103 M95.5 58.5 Q100 64 104.5 58.5" fill="none" stroke="#FFC53D" stroke-width="1.4" stroke-linecap="round"/>' +
      '<circle cx="100" cy="31.5" r="2.6" fill="#FFC53D"/>'
  };

  O["explorer"] = {
    slot: "hat",
    front: '<ellipse cx="100" cy="60" rx="46" ry="9.5" fill="#D9B27C" stroke="#A87D45" stroke-width="3"/>' +
      '<path d="M72 60 Q68 30 100 30 Q132 30 128 60 Q100 66 72 60Z" fill="#D9B27C" stroke="#A87D45" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M71 51 Q100 59 129 51 L128.5 58 Q100 66 71.5 58Z" fill="#7FB77E" stroke="#5E9A5D" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M86 33 Q100 40 114 33" fill="none" stroke="#A87D45" stroke-width="2.5" stroke-linecap="round"/>' +
      '<circle cx="117" cy="57" r="5.8" fill="#F6E8CF" stroke="#A87D45" stroke-width="1.8"/>' +
      '<path d="M117 52.6 L118.9 57 L115.1 57Z" fill="#FF6B8A"/><path d="M117 61.4 L118.9 57 L115.1 57Z" fill="' + INK + '"/>'
  };

  O["laurel"] = (function () {
    var s = '<path d="M64.8 68.7 A36 36 0 0 1 135.2 68.7" fill="none" stroke="#4F9E62" stroke-width="2.2" stroke-linecap="round"/>';
    var a, i, px, py, dir, side, rot, cx, cy, nx, ny;
    for (a = 195; a <= 345; a += 12) {
      px = 100 + 36 * Math.cos(rad(a)); py = 78 + 36 * Math.sin(rad(a));
      nx = Math.cos(rad(a)); ny = Math.sin(rad(a));
      dir = a < 270 ? a + 90 : a - 90;
      for (i = 0; i < 2; i++) {
        side = i ? -1 : 1;
        rot = dir - 32 * side * (a < 270 ? 1 : -1);
        cx = px + nx * side * 2.5 + Math.cos(rad(rot)) * 5.5;
        cy = py + ny * side * 2.5 + Math.sin(rad(rot)) * 5.5;
        s += '<ellipse cx="' + n(cx) + '" cy="' + n(cy) + '" rx="6.5" ry="3" transform="rotate(' + n(rot) + ' ' + n(cx) + ' ' + n(cy) + ')" fill="#7FC98B" stroke="#4F9E62" stroke-width="1.3"/>';
      }
    }
    s += '<circle cx="94" cy="43" r="3.3" fill="#FFC53D" stroke="#D99A00" stroke-width="1.4"/><circle cx="106" cy="43" r="3.3" fill="#FFC53D" stroke="#D99A00" stroke-width="1.4"/>';
    return { slot: "hat", front: s };
  })();

  O["halo"] = (function () {
    var s = '<ellipse cx="100" cy="21" rx="42" ry="12" fill="#FFE27A" opacity=".35"/>' +
      '<ellipse cx="100" cy="21" rx="34" ry="8" fill="none" stroke="#FFC53D" stroke-width="2" opacity=".55"/>';
    var i, a;
    for (i = 0; i < 7; i++) {
      a = rad(-90 + i * 360 / 7 + 180 / 7);
      s += '<path d="' + 'M' + starPath(100 + 34 * Math.cos(a), 21 + 8 * Math.sin(a), 6, 2.7, 5).slice(1) + '" fill="#FFE27A" stroke="#FFC53D" stroke-width="1.6" stroke-linejoin="round"/>';
    }
    s += spark(62, 6, 4, "#FFC53D") + spark(140, 8, 3.2, "#FFC53D") + spark(100, 4, 2.6, "#fff");
    return { slot: "hat", front: s };
  })();

  O["tophat"] = {
    slot: "hat",
    front: '<ellipse cx="100" cy="58" rx="40" ry="8" fill="#1B1E4A"/>' +
      '<path d="M76 58 L78 12 Q78 5 85 5 L115 5 Q122 5 122 12 L124 58Z" fill="#2B2F6B" stroke="#1B1E4A" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M76.6 44 L123.4 44 L123.8 54 L76.2 54Z" fill="#FFC53D"/>' +
      '<path d="M83 14 L84 40" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".18"/>' +
      '<path d="' + starPath(92, 27, 5, 2.2, 5) + '" fill="#FFC53D"/>' +
      '<path d="' + starPath(108, 20, 4, 1.8, 5) + '" fill="#FFC53D"/>' +
      '<circle cx="106" cy="34" r="2" fill="#FF8FA6"/><circle cx="94" cy="15" r="2" fill="#7DE0C5"/><circle cx="111" cy="9" r="1.6" fill="#8E7CFF"/>' +
      '<path d="M60 63 Q100 70 140 63" fill="none" stroke="#1B1E4A" stroke-width="3" stroke-linecap="round"/>'
  };

  O["flowercrown"] = (function () {
    function bloom(x, y, petal, mid, edge) {
      var s = "", i, a;
      for (i = 0; i < 5; i++) {
        a = rad(-90 + i * 72);
        s += '<circle cx="' + n(x + 4.4 * Math.cos(a)) + '" cy="' + n(y + 4.4 * Math.sin(a)) + '" r="3.7" fill="' + petal + '" stroke="' + edge + '" stroke-width="1"/>';
      }
      return s + '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="3" fill="' + mid + '"/>';
    }
    var cx0 = 100, cy0 = 92, R = 38, s = '<path d="M66 75 A38 38 0 0 1 134 75" fill="none" stroke="#6BBF7E" stroke-width="2.4" stroke-linecap="round"/>', i, a, x, y;
    for (i = 0; i < 6; i++) {
      a = 217.5 + i * 21;
      x = cx0 + R * Math.cos(rad(a)); y = cy0 + R * Math.sin(rad(a));
      s += '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="6" ry="2.8" transform="rotate(' + n(a + 90 - 30) + ' ' + n(x) + ' ' + n(y) + ')" fill="#9BE0A8" stroke="#6BBF7E" stroke-width="1.2"/>';
      s += '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="6" ry="2.8" transform="rotate(' + n(a + 90 + 30) + ' ' + n(x) + ' ' + n(y) + ')" fill="#9BE0A8" stroke="#6BBF7E" stroke-width="1.2"/>';
    }
    var cols = [["#FF9FB5", "#FFE27A", "#E8809A"], ["#fff", "#FFC53D", "#D9C7E0"], ["#FFE27A", "#FF8FA6", "#E2B93E"], ["#FF9FB5", "#FFE27A", "#E8809A"], ["#FFE27A", "#FF8FA6", "#E2B93E"], ["#fff", "#FFC53D", "#D9C7E0"], ["#FF9FB5", "#FFE27A", "#E8809A"]];
    for (i = 0; i < 7; i++) {
      a = 207 + i * 21;
      s += bloom(n(cx0 + R * Math.cos(rad(a))), n(cy0 + R * Math.sin(rad(a))), cols[i][0], cols[i][1], cols[i][2]);
    }
    return { slot: "hat", front: s };
  })();

  O["straw"] = {
    slot: "hat",
    front: '<ellipse cx="100" cy="59" rx="48" ry="10.5" fill="#F2D08A" stroke="#D2A94E" stroke-width="3"/>' +
      '<ellipse cx="100" cy="59" rx="40" ry="7.5" fill="none" stroke="#D2A94E" stroke-width="1.2" opacity=".6" stroke-dasharray="5 3"/>' +
      '<path d="M72 58 Q69 27 100 27 Q131 27 128 58 Q100 65 72 58Z" fill="#F2D08A" stroke="#D2A94E" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M71 49 Q100 57 129 49 L128.5 57 Q100 65 71.5 57Z" fill="#FF8FA6" stroke="#E05F7C" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M84 36 Q100 41 116 36 M82 42 Q100 47 118 42" fill="none" stroke="#D2A94E" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="4 3"/>' +
      '<ellipse cx="90" cy="33" rx="3.2" ry="2.2" fill="#B98A36"/><ellipse cx="110" cy="33" rx="3.2" ry="2.2" fill="#B98A36"/>'
  };

  /* ------------------------------------------------------------------ VISAGE */

  O["freckles"] = {
    slot: "face",
    front: [[58, 124], [64, 120.5], [67, 127.5], [142, 124], [136, 120.5], [133, 127.5]].map(function (p) {
      return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.9" fill="#D98E6A"/>';
    }).join("")
  };

  O["sleepmask"] = {
    slot: "face",
    front: '<path d="M62 76 L49 84 M138 76 L151 84" fill="none" stroke="#6657D6" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M62 74 Q62 60 78 60 Q90 60 100 66 Q110 60 122 60 Q138 60 138 74 Q138 88 122 88 Q110 88 100 82 Q90 88 78 88 Q62 88 62 74Z" fill="#8E7CFF" stroke="#6657D6" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M70 75 Q78 82 86 75 M114 75 Q122 82 130 75" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M72 78 L70 81 M78 80 L78 83.5 M84 78 L86 81 M116 78 L114 81 M122 80 L122 83.5 M128 78 L130 81" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M70 66 Q76 62 84 64" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".4"/>'
  };

  O["starglasses"] = {
    slot: "face",
    front: '<path d="M97 102.4 Q100 99.4 103 102.4" fill="none" stroke="#FF8FA6" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="' + starPath(80, 108, 18, 10.5, 5) + '" fill="#fff" fill-opacity=".12" stroke="#FF8FA6" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="' + starPath(120, 108, 18, 10.5, 5) + '" fill="#fff" fill-opacity=".12" stroke="#FF8FA6" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M66 99 L70 96 M106 99 L110 96" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>' +
      spark(58, 90, 5, "#FFC53D") + spark(145, 92, 4, "#FFC53D") + spark(140, 126, 3, "#FFC53D")
  };

  O["monocle"] = {
    slot: "face",
    front: '<path d="M131 117 Q145 124 140 148" fill="none" stroke="#D99A00" stroke-width="2.2" stroke-dasharray="0.1 3.6" stroke-linecap="round"/>' +
      '<circle cx="120" cy="108" r="14" fill="#fff" fill-opacity=".1" stroke="#D99A00" stroke-width="3.4"/>' +
      '<circle cx="120" cy="108" r="11.6" fill="none" stroke="#FFC53D" stroke-width="1" opacity=".8"/>' +
      '<path d="M110 102 Q113 97 119 96" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>' +
      '<circle cx="132.5" cy="116.5" r="2.4" fill="#D99A00"/>'
  };

  O["snowgoggles"] = {
    slot: "face",
    front: '<path d="M60 101 L42 99 L42 114 L60 112Z" fill="#fff" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M140 101 L158 99 L158 114 L140 112Z" fill="#fff" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M46 106 H57 M143 106 H154" stroke="#7FCBEA" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="94.5" y="102" width="11" height="9" rx="3" fill="#7FCBEA" stroke="' + INK + '" stroke-width="2.2"/>' +
      '<path fill-rule="evenodd" d="M56.5 107.5 a20.5 15 0 1 0 41 0 a20.5 15 0 1 0 -41 0Z M60.5 107.5 a16.5 12 0 1 0 33 0 a16.5 12 0 1 0 -33 0Z M102.5 107.5 a20.5 15 0 1 0 41 0 a20.5 15 0 1 0 -41 0Z M106.5 107.5 a16.5 12 0 1 0 33 0 a16.5 12 0 1 0 -33 0Z" fill="#7FCBEA" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<ellipse cx="77" cy="107.5" rx="16.5" ry="12" fill="#DDF4FC" fill-opacity=".14"/><ellipse cx="123" cy="107.5" rx="16.5" ry="12" fill="#DDF4FC" fill-opacity=".14"/>' +
      '<path d="M64 99 L69 96.5 M104 99 L109 96.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>' +
      '<path d="M72 97 L66 109 M78 96 L72 110" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".5"/>' +
      spark(61, 94, 3.4, "#fff")
  };

  O["divemask"] = {
    slot: "face",
    front: '<path d="M58 101 L42 99 L42 114 L58 112Z" fill="#3FB8C9" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M142 101 L158 99 L158 114 L142 112Z" fill="#3FB8C9" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path fill-rule="evenodd" d="M58 100 Q58 89 70 89 L130 89 Q142 89 142 100 L142 112 Q142 123 131 123 L114 123 Q108 123 106.5 116 Q100 108 93.5 116 Q92 123 86 123 L69 123 Q58 123 58 112Z M63 100 Q63 94 71 94 L129 94 Q137 94 137 100 L137 112 Q137 119.5 129 119.5 L115 119.5 Q111 119.5 109.5 114 Q100 105 90.5 114 Q89 119.5 85 119.5 L71 119.5 Q63 119.5 63 112Z" fill="#3FB8C9" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M63 100 Q63 94 71 94 L129 94 Q137 94 137 100 L137 112 Q137 119.5 129 119.5 L115 119.5 Q111 119.5 109.5 114 Q100 105 90.5 114 Q89 119.5 85 119.5 L71 119.5 Q63 119.5 63 112Z" fill="#DDF6FA" fill-opacity=".14"/>' +
      '<path d="M68 100 Q69 97 75 97" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>' +
      '<path d="M126 97 L131 98" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>' +
      '<circle cx="153" cy="86" r="4.6" fill="#fff" fill-opacity=".55" stroke="#3FB8C9" stroke-width="1.6"/><circle cx="151.6" cy="84.6" r="1.1" fill="#fff"/>' +
      '<circle cx="160" cy="72" r="3" fill="#fff" fill-opacity=".55" stroke="#3FB8C9" stroke-width="1.4"/>'
  };

  /* ------------------------------------------------------------------ COU ET DOS */

  O["bandana"] = {
    slot: "neck",
    front: '<path d="M54 132 Q100 150 146 132 L102 166 Q100 168 98 166Z" fill="#4DA3FF" stroke="#2F7BD0" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M57 135 Q100 153 143 135" fill="none" stroke="#2F7BD0" stroke-width="3" opacity=".45"/>' +
      [[86, 149], [100, 143], [114, 149], [100, 155.5], [72, 140.5], [128, 140.5], [93, 160], [107, 160]].map(function (p, i) {
        return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i > 5 ? 1.6 : 2.3) + '" fill="#fff"/>';
      }).join("") +
      '<path d="M54 132 L47 127 L50 138Z" fill="#4DA3FF" stroke="#2F7BD0" stroke-width="2" stroke-linejoin="round"/>'
  };

  O["bell"] = {
    slot: "neck",
    front: '<path d="M56 132 Q100 150 144 132" fill="none" stroke="#E05F7C" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M56 132 Q100 150 144 132" fill="none" stroke="#FF8FA6" stroke-width="4.2" stroke-linecap="round"/>' +
      '<path d="M92.5 156 Q92.5 142.5 100 142.5 Q107.5 142.5 107.5 156 Q100 158.5 92.5 156Z" fill="#FFC53D" stroke="#D99A00" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M94 151 H106" stroke="#D99A00" stroke-width="1.6" stroke-linecap="round"/>' +
      '<circle cx="100" cy="157" r="2.4" fill="#D99A00"/>' +
      '<path d="M96.5 147.5 Q97 144.8 99.5 144.6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>'
  };

  O["shells"] = (function () {
    var p0 = [58, 132], p1 = [100, 162], p2 = [142, 132];
    var s = '<path d="M58 132 Q100 162 142 132" fill="none" stroke="#3FB8C9" stroke-width="2.4" stroke-linecap="round"/>';
    [0.14, 0.32, 0.5, 0.68, 0.86].forEach(function (t) {
      var p = qpt(p0, p1, p2, t), a = qang(p0, p1, p2, t), r = rad(a);
      var x = p[0] - Math.sin(r) * 6, y = p[1] + Math.cos(r) * 6;
      s += '<g transform="translate(' + n(x) + ' ' + n(y) + ') rotate(' + n(a) + ')">' +
        '<path d="M0 -6 L-6.5 1 Q-6.5 7 0 7.5 Q6.5 7 6.5 1Z" fill="#FFE3D3" stroke="#E89C84" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M0 -5 V6.5 M0 -5 L-3.8 5 M0 -5 L3.8 5" fill="none" stroke="#F5B9A2" stroke-width="1"/>' +
        '<rect x="-2.2" y="-8.2" width="4.4" height="3.2" rx="1.4" fill="#3FB8C9"/></g>';
    });
    return { slot: "neck", front: s };
  })();

  O["lei"] = (function () {
    var A = [60, 133], B = [100, 157], C = [140, 133], s = "", i, t, x, y;
    function bloom(x, y, petal, mid, edge) {
      var o = "", k, a;
      for (k = 0; k < 5; k++) {
        a = rad(-90 + k * 72);
        o += '<circle cx="' + n(x + 4.6 * Math.cos(a)) + '" cy="' + n(y + 4.6 * Math.sin(a)) + '" r="3.9" fill="' + petal + '" stroke="' + edge + '" stroke-width="1"/>';
      }
      return o + '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="3.1" fill="' + mid + '"/>';
    }
    s += '<path d="M60 133 L100 157 L140 133" fill="none" stroke="#6BBF7E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
    var pts = [], k;
    for (k = 0; k < 4; k++) { t = 0.06 + k * 0.25; pts.push([lerp(A[0], B[0], t), lerp(A[1], B[1], t)]); }
    pts.push(B);
    for (k = 3; k >= 0; k--) { t = 0.06 + k * 0.25; pts.push([lerp(C[0], B[0], t), lerp(C[1], B[1], t)]); }
    for (i = 0; i < pts.length - 1; i++) {
      x = (pts[i][0] + pts[i + 1][0]) / 2; y = (pts[i][1] + pts[i + 1][1]) / 2;
      var ang = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]) * 180 / Math.PI;
      [-1, 1].forEach(function (sd) {
        s += '<ellipse cx="' + n(x + sd * 1) + '" cy="' + n(y + sd * 5) + '" rx="6" ry="2.8" transform="rotate(' + n(ang + sd * 35) + ' ' + n(x + sd * 1) + ' ' + n(y + sd * 5) + ')" fill="#9BE0A8" stroke="#6BBF7E" stroke-width="1.2"/>';
      });
    }
    for (i = 0; i < pts.length; i++) {
      s += i % 2 ? bloom(n(pts[i][0]), n(pts[i][1]), "#FFE27A", "#FF8FA6", "#E2B93E") : bloom(n(pts[i][0]), n(pts[i][1]), "#FF9FB5", "#FFE27A", "#E8809A");
    }
    return { slot: "neck", front: s };
  })();

  O["medal"] = {
    slot: "neck",
    front: '<path d="M58 130 L71 130 L106 150 L95 155Z" fill="#FF6B8A" stroke="#E0456A" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M142 130 L129 130 L94 150 L105 155Z" fill="#FF6B8A" stroke="#E0456A" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="100" cy="156" r="11" fill="#FFC53D" stroke="#D99A00" stroke-width="2.6"/>' +
      '<circle cx="100" cy="156" r="7.6" fill="none" stroke="#D99A00" stroke-width="1.2"/>' +
      '<path d="' + starPath(100, 156, 6, 2.7, 5) + '" fill="#FF6B8A" stroke="#E0456A" stroke-width="1" stroke-linejoin="round"/>' +
      '<path d="M91.5 152 Q93 148.5 97 147.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>'
  };

  O["rainbowscarf"] = (function () {
    var cols = ["#FF8FA6", "#FFC53D", "#7DE0C5", "#8E7CFF"], s = "", i, k, sf, dy;
    for (k = 0; k < 4; k++) {
      dy = (k - 1.5) * 3.8;
      s += '<path d="M140 ' + n(144 + dy) + ' C154 ' + n(152 + dy) + ' 162 ' + n(130 + dy) + ' 184 ' + n(138 + dy) + '" fill="none" stroke="' + cols[k] + '" stroke-width="4.2"/>';
    }
    for (i = 0; i < 4; i++) {
      sf = (i + 0.5) / 4;
      s += '<path d="M' + n(lerp(52, 50, sf)) + ' ' + n(lerp(134, 148, sf)) + ' Q100 ' + n(lerp(156, 170, sf)) + ' ' + n(lerp(148, 150, sf)) + ' ' + n(lerp(134, 148, sf)) + '" fill="none" stroke="' + cols[i] + '" stroke-width="3.9"/>';
    }
    s += '<path d="M52 134 Q100 156 148 134 L150 148 Q100 170 50 148Z" fill="none" stroke="' + INK + '" stroke-opacity=".35" stroke-width="1.4" stroke-linejoin="round"/>';
    return { slot: "neck", front: s };
  })();

  O["starcape"] = (function () {
    var back = '<path d="M42 108 L14 162 Q100 175 186 162 L158 108Z" fill="#3A2E8F" stroke="#2A2070" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M18 160 Q100 172 182 160" fill="none" stroke="#8E7CFF" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round" opacity=".8"/>';
    [[31, 148, 5], [35, 139, 3.4], [43, 157, 3.6], [58, 161.5, 4.2], [80, 165, 3.4], [100, 161, 5], [120, 165, 3.4], [142, 161.5, 4.2], [157, 157, 3.6], [165, 139, 3.4], [169, 148, 5]].forEach(function (p) {
      back += '<path d="' + starPath(p[0], p[1], p[2], p[2] * 0.45, 5) + '" fill="#FFC53D"/>';
    });
    return {
      slot: "neck",
      back: back,
      front: '<path d="M52 133 Q100 156 148 133 L150 146 Q100 168 50 146Z" fill="#8E7CFF" stroke="#6657D6" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M58 140 Q100 160 142 140" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1 5" opacity=".7"/>' +
        '<circle cx="62" cy="136" r="4.6" fill="#FFC53D" stroke="#D99A00" stroke-width="1.4"/><circle cx="138" cy="136" r="4.6" fill="#FFC53D" stroke="#D99A00" stroke-width="1.4"/>' +
        '<path d="' + starPath(100, 152, 7, 3.1, 5) + '" fill="#FFC53D" stroke="#D99A00" stroke-width="1.4" stroke-linejoin="round"/>'
    };
  })();

  O["plaid"] = (function () {
    var s = '<path d="M44 128 Q100 144 156 128 L160 152 Q100 164 40 152Z" fill="#E2AE86" stroke="#C96F3B" stroke-width="2.4" stroke-linejoin="round"/>', i, t, f, a, b;
    [0.33, 0.66].forEach(function (sf) {
      s += '<path d="M' + n(lerp(44, 40, sf)) + ' ' + n(lerp(128, 152, sf)) + ' Q100 ' + n(lerp(144, 164, sf)) + ' ' + n(lerp(156, 160, sf)) + ' ' + n(lerp(128, 152, sf)) + '" fill="none" stroke="#C96F3B" stroke-width="3.6" opacity=".5"/>';
    });
    s += '<path d="M' + n(lerp(44, 40, .5)) + ' ' + n(lerp(128, 152, .5)) + ' Q100 154 ' + n(lerp(156, 160, .5)) + ' ' + n(lerp(128, 152, .5)) + '" fill="none" stroke="#FFF1E3" stroke-width="1.6" opacity=".95"/>';
    [0.14, 0.3, 0.5, 0.7, 0.86].forEach(function (tt, idx) {
      var tx = 44 + 112 * tt, ty = 128 + 32 * tt * (1 - tt), bx = 40 + 120 * tt, by = 152 + 24 * tt * (1 - tt);
      s += '<path d="M' + n(tx) + ' ' + n(ty + 1) + ' L' + n(bx) + ' ' + n(by - 1) + '" stroke="' + (idx % 2 ? "#FFF1E3" : "#C96F3B") + '" stroke-width="' + (idx % 2 ? 1.6 : 3.4) + '" opacity="' + (idx % 2 ? 0.95 : 0.5) + '"/>';
    });
    for (i = 0; i <= 12; i++) {
      t = i / 12; a = 40 + 120 * t; b = 152 + 24 * t * (1 - t);
      s += '<path d="M' + n(a) + ' ' + n(b) + ' L' + n(a) + ' ' + n(b + 5.5) + '" stroke="#C96F3B" stroke-width="2" stroke-linecap="round"/>';
    }
    return { slot: "neck", front: s };
  })();

  /* ------------------------------------------------------------------ OBJETS TENUS (ancre de la main : 160,124) */

  O["balloon"] = {
    slot: "held",
    front: '<path d="M178 90 Q172 104 166 112 Q160 118 160 125" fill="none" stroke="#5A6C8F" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M178 88 L173.5 95 L182.5 95Z" fill="#E05F7C" stroke="#E05F7C" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<ellipse cx="178" cy="68" rx="15" ry="19" fill="#FF8FA6" stroke="#E05F7C" stroke-width="2.6"/>' +
      '<ellipse cx="171.5" cy="60" rx="3.6" ry="6.5" transform="rotate(18 171.5 60)" fill="#fff" opacity=".75"/>'
  };

  O["pinwheel"] = (function () {
    var cols = ["#FF8FA6", "#FFC53D", "#4DA3FF", "#FF8FA6"], s = '<path d="M160 126 L172 58" fill="none" stroke="#B98A62" stroke-width="3.6" stroke-linecap="round"/>', i;
    for (i = 0; i < 4; i++) {
      s += '<path d="M0 0 L0 -19 Q12 -18 18 -7Z" transform="translate(172 54) rotate(' + (i * 90) + ')" fill="' + cols[i] + '" stroke="' + INK + '" stroke-opacity=".3" stroke-width="1.3" stroke-linejoin="round"/>';
    }
    s += '<circle cx="172" cy="54" r="3.4" fill="#fff" stroke="#B98A62" stroke-width="1.6"/>';
    return { slot: "held", front: s };
  })();

  O["umbrella"] = {
    slot: "held",
    front: '<g transform="translate(160 124) rotate(14) scale(0.86) translate(0 -52)">' +
      '<path d="M0 -2 L0 54 Q0 62 -7 62 Q-12 62 -12 56" fill="none" stroke="' + INK + '" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M0 -28 L0 -34" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M-30 0 Q-30 -26 0 -28 Q30 -26 30 0 Q20 7 10 0 Q0 7 -10 0 Q-20 7 -30 0Z" fill="#4DA3FF" stroke="#2F7BD0" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M0 -28 Q6 -14 10 0 M0 -28 Q-6 -14 -10 0" fill="none" stroke="#2F7BD0" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M-21 -11 Q-16 -20 -7 -23" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>' +
      '<circle cx="20" cy="-8" r="1.8" fill="#fff" opacity=".8"/><circle cx="14" cy="-15" r="1.5" fill="#fff" opacity=".8"/></g>'
  };

  O["bubblewand"] = {
    slot: "held",
    front: '<path d="M160 125 L172 97" fill="none" stroke="#8E7CFF" stroke-width="3.6" stroke-linecap="round"/>' +
      '<circle cx="176" cy="86" r="11.5" fill="#BFE8FF" fill-opacity=".4" stroke="#8E7CFF" stroke-width="3"/>' +
      '<path d="M169 82 Q171 77 176 76" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>' +
      [[179, 56, 7.5], [160, 44, 5.8], [194, 42, 4.6]].map(function (b) {
        return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '" fill="#BFE8FF" fill-opacity=".38" stroke="#7FCBEA" stroke-width="1.8"/>' +
          '<path d="M' + n(b[0] - b[2] * 0.55) + ' ' + n(b[1] - b[2] * 0.1) + ' Q' + n(b[0] - b[2] * 0.5) + ' ' + n(b[1] - b[2] * 0.6) + ' ' + n(b[0] + b[2] * 0.05) + ' ' + n(b[1] - b[2] * 0.62) + '" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>' +
          '<path d="M' + n(b[0] + b[2] * 0.3) + ' ' + n(b[1] + b[2] * 0.6) + ' Q' + n(b[0] + b[2] * 0.62) + ' ' + n(b[1] + b[2] * 0.3) + ' ' + n(b[0] + b[2] * 0.62) + ' ' + n(b[1] - b[2] * 0.1) + '" fill="none" stroke="#FFC9E6" stroke-width="1.8" stroke-linecap="round"/>';
      }).join("")
  };

  O["teacup"] = {
    slot: "held",
    front: '<g transform="translate(-6 0)"><ellipse cx="173" cy="122" rx="21" ry="4.5" fill="#fff" stroke="#8E7CFF" stroke-width="2.2"/>' +
      '<path d="M189 98 Q202 97 200 107 Q198 115 188 112" fill="none" stroke="#8E7CFF" stroke-width="3.6" stroke-linecap="round"/>' +
      '<path d="M156 93 L190 93 Q190 118 173 120.5 Q156 118 156 93Z" fill="#fff" stroke="#8E7CFF" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<ellipse cx="173" cy="93" rx="17" ry="4.6" fill="#9BE0A8" stroke="#8E7CFF" stroke-width="2.4"/>' +
      '<path d="M156.8 99 Q173 104 189.2 99" fill="none" stroke="#8E7CFF" stroke-width="2" stroke-linecap="round" opacity=".8"/>' +
      '<path d="M178 94 Q181 98 181 102" fill="none" stroke="#6BBF7E" stroke-width="1.2" stroke-linecap="round"/>' +
      '<rect x="176.5" y="102" width="9" height="10" rx="2" transform="rotate(-8 181 107)" fill="#9BE0A8" stroke="#4CA86A" stroke-width="1.4"/>' +
      '<path d="M160 104 Q160 111 164 114" fill="none" stroke="#8E7CFF" stroke-width="1.6" stroke-linecap="round" opacity=".35"/></g>'
  };

  O["notebook"] = {
    slot: "held",
    front: '<g transform="translate(176 98) rotate(10)">' +
      '<path d="M0 -19 L0 -29 L7 -29 L7 -19Z" fill="#FFC53D" stroke="#D99A00" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<rect x="-15" y="-20" width="30" height="40" rx="4" fill="#8E7CFF" stroke="#6657D6" stroke-width="2.6"/>' +
      '<rect x="-15" y="-20" width="7" height="40" rx="3" fill="#6657D6"/>' +
      '<rect x="7" y="-20" width="3.4" height="40" fill="#fff" opacity=".92"/>' +
      '<path d="' + starPath(-1, -5, 6, 2.6, 5) + '" fill="#FFC53D" stroke="#D99A00" stroke-width="1" stroke-linejoin="round"/>' +
      '<rect x="-7" y="8" width="13" height="5" rx="2" fill="#fff" opacity=".85"/></g>'
  };

  O["kite"] = {
    slot: "held",
    front: '<path d="M155 66 Q156 96 160 125" fill="none" stroke="#5A6C8F" stroke-width="1.6" stroke-linecap="round"/>' +
      '<g transform="translate(-14 0)"><path d="M180 86 Q194 94 186 104 Q178 114 192 124 Q200 130 194 140" fill="none" stroke="#5A6C8F" stroke-width="1.6" stroke-linecap="round"/>' +
      [[188.5, 94.5, 25], [183.5, 114, -20], [196.5, 130.5, 60]].map(function (b) {
        return '<g transform="translate(' + b[0] + ' ' + b[1] + ') rotate(' + b[2] + ')"><path d="M0 0 L-6 -3.8 L-6 3.8Z M0 0 L6 -3.8 L6 3.8Z" fill="#FFC53D" stroke="#D99A00" stroke-width="1.2" stroke-linejoin="round"/></g>';
      }).join("") +
      '<path d="M180 10 L180 44 L158 44Z" fill="#FF8A3D"/><path d="M180 10 L202 44 L180 44Z" fill="#4DA3FF"/>' +
      '<path d="M158 44 L180 44 L180 86Z" fill="#4DA3FF"/><path d="M180 44 L202 44 L180 86Z" fill="#FF8A3D"/>' +
      '<path d="M180 10 L202 44 L180 86 L158 44Z M180 10 L180 86 M158 44 L202 44" fill="none" stroke="#2B4F85" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<path d="M168 30 L172 24" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".6"/></g>'
  };

  O["muguet"] = (function () {
    var P = [[160, 124], [156, 76], [172, 44], [190, 60]];
    function cub(t) {
      var u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      return [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]];
    }
    var s = '<path d="M161 124 Q167 102 187 102 Q183 122 161 124Z" fill="#6FD9A4" stroke="#4CC38A" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M163 122 Q173 112 184 104" fill="none" stroke="#4CC38A" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M160 124 C156 76 172 44 190 60" fill="none" stroke="#4CC38A" stroke-width="3.2" stroke-linecap="round"/>';
    [[0.5, 5.8], [0.62, 5.6], [0.74, 5.2], [0.86, 4.6], [0.97, 3.8]].forEach(function (b) {
      var p = cub(b[0]), r = b[1], x = n(p[0]), y = n(p[1]);
      s += '<path d="M' + x + ' ' + y + ' L' + x + ' ' + n(y + 3) + '" stroke="#4CC38A" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M' + n(x - r * 0.8) + ' ' + n(y + 5) + ' Q' + n(x - r * 0.9) + ' ' + n(y + 2.4) + ' ' + x + ' ' + n(y + 2.6) + ' Q' + n(x + r * 0.9) + ' ' + n(y + 2.4) + ' ' + n(x + r * 0.8) + ' ' + n(y + 5) + ' Q' + n(x + r) + ' ' + n(y + 6.4 + r * 0.4) + ' ' + n(x + r * 0.55) + ' ' + n(y + 7 + r * 0.8) + ' Q' + x + ' ' + n(y + 8.6 + r) + ' ' + n(x - r * 0.55) + ' ' + n(y + 7 + r * 0.8) + ' Q' + n(x - r) + ' ' + n(y + 6.4 + r * 0.4) + ' ' + n(x - r * 0.8) + ' ' + n(y + 5) + 'Z" fill="#fff" stroke="#4CC38A" stroke-width="1.3" stroke-linejoin="round"/>';
    });
    return { slot: "held", front: s };
  })();

  O["starwand"] = {
    slot: "held",
    front: '<path d="M160 125 L177 68" fill="none" stroke="#E05F7C" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M160 125 L177 68" fill="none" stroke="#FF8FA6" stroke-width="4.2" stroke-linecap="round"/>' +
      '<path d="' + starPath(180, 52, 16, 7.8, 8) + '" fill="#FFC53D" stroke="#D99A00" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<circle cx="180" cy="52" r="3.8" fill="#FFE27A"/>' +
      '<path d="M173 43 L176 39" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>' +
      spark(158, 40, 5, "#FF8FA6") + spark(194, 78, 4.4, "#FFC53D") + spark(190, 24, 3.6, "#FF8FA6")
  };

  O["flag"] = (function () {
    var s = '<path d="M160 127 L168 22" fill="none" stroke="#8A5A3C" stroke-width="3.6" stroke-linecap="round"/>' +
      '<circle cx="168.2" cy="18.5" r="3.3" fill="#FFC53D" stroke="#D99A00" stroke-width="1.4"/>' +
      '<path d="M167.4 24 L198 35 L166.4 50Z" fill="#FFC53D" stroke="#D99A00" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<circle cx="179" cy="36.5" r="3.4" fill="#FF8FA6"/>', i, a;
    for (i = 0; i < 8; i++) {
      a = rad(i * 45);
      s += '<path d="M' + n(179 + 5 * Math.cos(a)) + ' ' + n(36.5 + 5 * Math.sin(a)) + ' L' + n(179 + 6.4 * Math.cos(a)) + ' ' + n(36.5 + 6.4 * Math.sin(a)) + '" stroke="#FF8FA6" stroke-width="1.5" stroke-linecap="round"/>';
    }
    return { slot: "held", front: s };
  })();
})();
