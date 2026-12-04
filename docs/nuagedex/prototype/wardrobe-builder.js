  // ===== garde-robe =====
  var RAR = ["Commun", "Rare", "Épique", "Légendaire"];
  var RC = ["#2EC4A6", "#4DA3FF", "#8E7CFF", "#FFC53D"];
  var LISTS = {
    hat:  [["none", "Aucune", 0], ["cap", "Casquette", 0], ["beanie", "Bonnet", 0], ["party", "Chapeau de fête", 0], ["flower", "Fleur", 1], ["headband", "Bandeau sport", 1], ["headphones", "Casque audio", 1], ["wizard", "Chapeau de magicien", 2], ["crown", "Couronne", 3]],
    face: [["none", "Aucun", 0], ["round", "Lunettes rondes", 0], ["sunglasses", "Lunettes de soleil", 1]],
    neck: [["none", "Aucun", 0], ["bowtie", "Nœud papillon", 0], ["scarf", "Écharpe", 1], ["cape", "Cape de héros", 2]]
  };
  var MOODS_LIST = [["happy", "Content"], ["cheer", "Fête"], ["calm", "Calme"], ["comfort", "Réconfort"], ["sleepy", "Endormi"]];
  var formKeys = Object.keys(FORMS);
  var st = { form: "base", hat: "cap", face: "none", neck: "none", mood: "happy" };

  function rar(i) { return '<span class="rar" style="--c:' + RC[i] + '">' + RAR[i] + "</span>"; }
  function labelOf(list, k) { for (var i = 0; i < list.length; i++) if (list[i][0] === k) return list[i][1]; return ""; }

  function seeded(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6D2B79F5;
      var t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function dateKey(d) { return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function lookFor(d) {
    var r = seeded("souffle:" + dateKey(d));
    function pick(a) { return a[Math.floor(r() * a.length)]; }
    return {
      form: pick(formKeys),
      hat: pick(LISTS.hat)[0],
      face: r() < 0.5 ? "none" : pick(LISTS.face)[0],
      neck: r() < 0.5 ? "none" : pick(LISTS.neck)[0],
      mood: "happy"
    };
  }
  function lookText(l) {
    var bits = [labelOf(LISTS.hat, l.hat), labelOf(LISTS.face, l.face), labelOf(LISTS.neck, l.neck)].filter(function (x) { return x && x !== "Aucune" && x !== "Aucun"; });
    return FORMS[l.form].name + (bits.length ? " · " + bits.join(", ").toLowerCase() : "");
  }

  var ctl = document.getElementById("wd-controls");
  function chip(k, v, label, extra, on) {
    return '<button type="button" class="chip-btn" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + on + '">' + (extra || "") + label + "</button>";
  }
  function renderWardrobe(tag) {
    var F = FORMS[st.form];
    document.getElementById("wd-svg").innerHTML = mascot(st.mood, 2, st);
    document.getElementById("wd-name").textContent = F.name;
    document.getElementById("wd-meta").innerHTML =
      '<span class="tp">' + F.type + "</span>" + rar(F.rare) + (tag ? '<span class="tp">' + tag + "</span>" : "");
    document.getElementById("wd-flavor").textContent = F.flavor;

    var h = '<div class="grp"><h4>Forme</h4><div class="chips">' + formKeys.map(function (k) {
      return chip("form", k, FORMS[k].name, mascot("happy", 2, { form: k }), st.form === k);
    }).join("") + "</div></div>";
    [["hat", "Tête"], ["face", "Visage"], ["neck", "Cou et dos"]].forEach(function (g) {
      h += '<div class="grp"><h4>' + g[1] + '</h4><div class="chips">' + LISTS[g[0]].map(function (it) {
        return chip(g[0], it[0], it[1] + (it[2] ? ' <span class="rdot" style="--c:' + RC[it[2]] + '"></span>' : ""), "", st[g[0]] === it[0]);
      }).join("") + "</div></div>";
    });
    h += '<div class="grp"><h4>Humeur</h4><div class="chips">' + MOODS_LIST.map(function (m) { return chip("mood", m[0], m[1], "", st.mood === m[0]); }).join("") + "</div></div>";
    ctl.innerHTML = h;
  }
  ctl.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-k]");
    if (!b) return;
    st[b.getAttribute("data-k")] = b.getAttribute("data-v");
    renderWardrobe();
    var again = ctl.querySelector('button[aria-pressed="true"][data-k="' + b.getAttribute("data-k") + '"]');
    if (again) again.focus();
  });
  document.getElementById("wd-today").addEventListener("click", function () {
    var l = lookFor(new Date()); for (var k in l) st[k] = l[k]; renderWardrobe("Souffle du jour");
  });
  document.getElementById("wd-random").addEventListener("click", function () {
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    st.form = pick(formKeys); st.hat = pick(LISTS.hat)[0]; st.face = pick(LISTS.face)[0]; st.neck = pick(LISTS.neck)[0];
    renderWardrobe("Tirage au sort");
  });
  st = lookFor(new Date());
  renderWardrobe("Souffle du jour");

  // les 7 prochains jours
  var DAYS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
  var wk = "";
  for (var i = 0; i < 7; i++) {
    var d = new Date(); d.setDate(d.getDate() + i);
    var L = lookFor(d);
    wk += '<div class="wcard' + (i === 0 ? " today" : "") + '"><b>' + (i === 0 ? "Aujourd'hui" : DAYS[d.getDay()] + " " + d.getDate()) + "</b>" + mascot("happy", 2, L) + "<span>" + lookText(L) + "</span></div>";
  }
  document.getElementById("week").innerHTML = wk;

  // Nuagédex : 10 formes, 2 cachées
  var dex = formKeys.map(function (k) {
    var F = FORMS[k];
    return '<div class="dcard"><span class="mono dnum">#' + F.num + '</span><div class="dart">' + mascot("happy", 2, { form: k }) + '</div><b class="dname">' + F.name + '</b><div class="dmeta"><span class="tp">' + F.type + "</span>" + rar(F.rare) + "</div></div>";
  }).join("");
  ["011", "012"].forEach(function (n) {
    dex += '<div class="dcard locked"><span class="mono dnum">#' + n + '</span><div class="dart">' + mascot("sleepy", 2, { form: "cat" }) + '</div><b class="dname">???</b><div class="dmeta"><span class="tp">À découvrir</span></div></div>';
  });
  document.getElementById("dex").innerHTML = dex;

  // évolution
  document.getElementById("evo").innerHTML = [1, 2, 3].map(function (n, i) {
    return (i ? '<span class="arrow" aria-hidden="true">→</span>' : "") +
      '<div class="dcard"><span class="mono dnum">Niveau ' + n + '</span><div class="dart">' + mascot(n === 3 ? "cheer" : "happy", 2, { form: "spark", lvl: n }) + '</div><b class="dname">' + EVO[i] + "</b></div>";
  }).join("");

  // cohérence cardiaque : 5 s d'inspiration, 5 s d'expiration
  var cc = document.getElementById("cc-label");
  var tick = 0;
  function ccTick() {
    var p = tick % 10;
    cc.textContent = p < 5 ? "Inspire… " + (5 - p) : "Expire… " + (10 - p);
    tick++;
  }
  ccTick();
  setInterval(ccTick, 1000);

