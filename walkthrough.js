/* Walkthrough tab: loads walkthrough-gen{N}.js on demand and draws its tile maps.
   window.WALK[gen] = {title, html, maps: {id: {t, w, h, g, m, p, r, l}}}; format in tools/walkthrough/README.md. */
(function () {
  "use strict";
  window.WALK = window.WALK || {};
  var HAS = { 3: 1, 4: 1, 5: 1, 6: 1 };   // Gen 3 has only the "Special Pokémon" section (special.js)
  var NS = "http://www.w3.org/2000/svg";
  var KINDS = { i: "Item", h: "Hidden item", t: "Trainer", r: "Rock Smash rock", c: "Cut tree", o: "Strength boulder", P: "Pokémon Center", M: "Poké Mart", G: "Gym", b: "Binocular spot" };
  var CLASS = { "#": "x", B: "b", g: "g", d: "d", w: "w", s: "s", n: "n", m: "m", i: "i", b: "br", D: "dr", F: "wf", C: "rc", S: "sl", O: "ho", v: "lg", "^": "lg", "<": "lg", ">": "lg" };
  var prefs = { i: 1, h: 0, t: 1 };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem("livingdex:walkmap") || "{}")); } catch (e) { /* ignore */ }

  function load(gen, cb) {
    if (+gen === 3) window.WALK[3] = window.WALK[3] || { html: '<h2>Special Pokémon of Hoenn</h2><p>Gen 3 has no full walkthrough here. These are the Pokémon that take more than a walk through the grass, step by step.</p><h3>Contents</h3><ol class="toc"></ol>', maps: {} };
    if (window.WALK[gen]) return cb(window.WALK[gen]);
    var s = document.createElement("script");
    s.src = "walkthrough-gen" + gen + ".js?v=8";   // raise when the data format changes, so a cached old file isn't used
    s.onload = function () { cb(window.WALK[gen]); };
    s.onerror = function () { cb(null); };
    document.head.appendChild(s);
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function sv(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; }

  // Tiles: one path per kind of ground, built from horizontal runs merged downwards.
  function tiles(m) {
    var s = "", re = /(\D)(\d*)/g, k;
    while ((k = re.exec(m.g))) s += k[2] ? new Array(+k[2] + 1).join(k[1]) : k[1];
    var d = {}, open = {};
    for (var y = 0; y <= m.h; y++) {
      var now = {};
      for (var x = 0; y < m.h && x < m.w;) {
        var c = s.charAt(y * m.w + x), x0 = x;
        while (x < m.w && s.charAt(y * m.w + x) === c) x++;
        if (c === ".") continue;
        var key = c + x0 + "," + x;
        now[key] = key in open ? open[key] : y;
      }
      for (var o in open) if (!(o in now)) {
        var a = o.slice(1).split(","), cc = CLASS[o.charAt(0)] || "x";
        d[cc] = (d[cc] || "") + "M" + a[0] + " " + open[o] + "H" + a[1] + "V" + y + "H" + a[0] + "z";
      }
      open = now;
    }
    // ledge direction ticks
    var L = "";
    for (var i = 0; i < s.length; i++) {
      var q = s.charAt(i), X = i % m.w, Y = Math.floor(i / m.w);
      if (q === "v") L += "M" + (X + 0.2) + " " + (Y + 0.35) + "l.3 .3l.3 -.3";
      else if (q === "^") L += "M" + (X + 0.2) + " " + (Y + 0.65) + "l.3 -.3l.3 .3";
      else if (q === "<") L += "M" + (X + 0.65) + " " + (Y + 0.2) + "l-.3 .3l.3 .3";
      else if (q === ">") L += "M" + (X + 0.35) + " " + (Y + 0.2) + "l.3 .3l-.3 .3";
    }
    if (L) d.lt = L;
    return d;
  }
  function pct(v, n) { return (v * 100 / n).toFixed(3) + "%"; }
  function draw(m, info) {
    var box = el("div", "wm-map");
    var svg = sv("svg", { viewBox: "0 0 " + m.w + " " + m.h, role: "img", "aria-label": "Tile map: " + m.t });
    var d = m._d || (m._d = tiles(m));
    svg.appendChild(sv("rect", { width: m.w, height: m.h, "class": "wt-p" }));
    Object.keys(d).forEach(function (c) { svg.appendChild(sv("path", { d: d[c], "class": "wt-" + c })); });
    m.r.forEach(function (r) {
      var pts = "";
      for (var i = 0; i < r.length; i += 2) pts += (r[i] + 0.5) + "," + (r[i + 1] + 0.5) + " ";
      svg.appendChild(sv("polyline", { points: pts, "class": "wt-case" }));
      svg.appendChild(sv("polyline", { points: pts, "class": "wt-route" }));
    });
    box.appendChild(svg);
    m.l.forEach(function (l) {
      if (!l[2]) return;
      var s = el("span", "wm-lab", l[2]); s.style.left = pct(l[0] + 0.5, m.w); s.style.top = pct(l[1] + 0.5, m.h); box.appendChild(s);
    });
    m.m.forEach(function (k) {
      var b = el("button", "wm-mk k-" + k[0], /[PMG]/.test(k[0]) ? k[0] : "");
      b.type = "button"; b.style.left = pct(k[1] + 0.5, m.w); b.style.top = pct(k[2] + 0.5, m.h);
      var t = KINDS[k[0]] + (k[3] ? ": " + k[3] : "");
      if (k[0] === "t") t = k[3];
      b.title = t; b.setAttribute("aria-label", t); b.tabIndex = -1;
      b.addEventListener("click", function (e) {
        e.stopPropagation(); pick(box, b);
        if (k[0] === "t") { info.textContent = ""; openTeam(k[3], k[4], k[5], box.parentNode); } else info.textContent = t;
      });
      box.appendChild(b);
    });
    m.p.forEach(function (p, i) {
      var no = p[3] || i + 1, b = el("button", "wm-pin" + (/^Honey Tree/.test(p[2]) ? " hny" : ""), no);
      b.type = "button"; b.style.left = pct(p[0] + 0.5, m.w); b.style.top = pct(p[1] + 0.5, m.h);
      b.title = p[2]; b.setAttribute("aria-label", no + ": " + p[2]);
      b.addEventListener("click", function (e) { e.stopPropagation(); info.textContent = no + ": " + p[2]; pick(box, b); });
      box.appendChild(b);
    });
    // Tap areas are bigger than the dots and overlap where trainers stand side by side: give the tap to the closest one.
    box.addEventListener("click", function (e) {
      if (!e.isTrusted || !e.detail || !e.target.closest(".wm-mk,.wm-pin")) return;
      var best = null, bd = 1e9;
      box.querySelectorAll(".wm-mk,.wm-pin").forEach(function (b) {
        var r = b.getBoundingClientRect(); if (!r.width) return;
        var d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) - r.width / 2;
        if (d < bd) { bd = d; best = b; }
      });
      if (best && best !== e.target) { e.stopPropagation(); e.preventDefault(); best.click(); }
    }, true);
    return box;
  }
  function pick(box, b) {
    var on = box.querySelector(".on"); if (on) on.classList.remove("on");
    b.classList.add("on");
  }
  function pinList(m) {
    var ol = el("ol", "wm-pins");
    m.p.forEach(function (p, i) { var li = el("li", "", p[2].replace(/^Honey Tree: /, "")); li.dataset.n = p[3] || i + 1; ol.appendChild(li); });
    return ol;
  }
  function has(m, k) { return m.m.some(function (x) { return x[0] === k; }); }

  // ---------- trainer's team ----------
  // A real modal dialog, so it also opens on top of the enlarged map; placed over the visible part of the map it came from.
  var team = null, dex = [];
  var SPR = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
  function openTeam(text, ids, def, over) {
    if (!team) {
      team = el("dialog", "wm-team"); team.setAttribute("aria-labelledby", "wm-team-t");
      team.addEventListener("click", function (e) { if (e.target === team) team.close(); });
      window.addEventListener("resize", function () { if (team.open) place(); });
      document.body.appendChild(team);
    }
    var cut = text.indexOf(": "), who = text.slice(0, cut), kind = / \((\w+) battle\)$/.exec(who);
    if (kind) who = who.slice(0, kind.index);
    var mons = text.slice(cut + 2).split(", ");
    team.innerHTML = "";
    var head = el("div", "wm-team-h"), name = el("strong", "", who), x = el("button", "iconbtn", "✕");
    name.id = "wm-team-t"; x.type = "button"; x.setAttribute("aria-label", "Close team");
    x.addEventListener("click", function () { team.close(); });
    head.appendChild(name); head.appendChild(x);
    var ul = el("ul"), sum = {};
    mons.forEach(function (s, i) {
      var q = /^(.+) (\d+)$/.exec(s), li = el("li"), img = el("img"), d = typeof ids[i] === "number" ? dex[ids[i]] : ids[i];   // [sprite, "Rock/Ground", "Water4,Ice"]
      img.alt = ""; img.width = img.height = 64;
      img.addEventListener("error", function () { img.style.visibility = "hidden"; });
      img.src = SPR + d[0] + ".png";
      var box = el("div"), top = el("p", "wm-mon"), weak = el("p", "wm-weak");
      top.appendChild(el("b", "", q[1])); top.appendChild(document.createTextNode(" ")); top.appendChild(el("span", "", "Lv. " + q[2] + " · " + d[1]));
      weak.appendChild(el("span", "", d[2] ? "Weak to " : "No weaknesses"));
      if (d[2]) d[2].split(",").forEach(function (t) {
        var x4 = /4$/.test(t); t = t.replace("4", "");
        weak.appendChild(el("i", "ty ty-" + t.toLowerCase(), t + (x4 ? " 4×" : ""))); weak.appendChild(document.createTextNode(" "));
      });
      box.appendChild(top); box.appendChild(el("p", "wm-def", "Def " + def[2 * i] + " · Sp. Def " + def[2 * i + 1])); if (d[3]) { box.appendChild(el("p", "wm-def", "EVs: " + d[3])); d[3].split(", ").forEach(function (e) { var n = parseInt(e, 10), k = e.replace(/^\d+ /, ""); sum[k] = (sum[k] || 0) + n; }); } box.appendChild(weak); li.appendChild(img); li.appendChild(box); ul.appendChild(li);
    });
    team.appendChild(head);
    if (kind) team.appendChild(el("p", "", kind[1].charAt(0).toUpperCase() + kind[1].slice(1) + " battle"));
    team.appendChild(ul);
    if (mons.length > 1 && Object.keys(sum).length) team.appendChild(el("p", "wm-sum", "Whole team: " + Object.keys(sum).map(function (k) { return sum[k] + " " + k; }).join(", ") + " EVs"));
    if (window.Battle) window.Battle.popup(team, text);
    if (team.showModal) team.showModal(); else team.setAttribute("open", "");
    function place() {
      var r = over.getBoundingClientRect(), W = document.documentElement.clientWidth, H = window.innerHeight, w = team.offsetWidth, h = team.offsetHeight;
      var cx = (Math.max(r.left, 0) + Math.min(r.right, W)) / 2, cy = (Math.max(r.top, 0) + Math.min(r.bottom, H)) / 2;
      team.style.left = Math.max(8, Math.min(W - w - 8, cx - w / 2)) + "px";
      team.style.top = Math.max(8, Math.min(H - h - 8, cy - h / 2)) + "px";
    }
    openTeam.place = place; place();
  }
  function place() { openTeam.place(); }

  // ---------- enlarged view ----------
  var dlg = null, cur = null, zoom = 12;
  function openBig(m, fx, fy) {
    if (!dlg) {
      dlg = el("dialog", "wm-dlg");
      var bar = el("div", "wm-bar"), t = el("strong", "wm-dt"), out = el("button", "iconbtn", "−"), inn = el("button", "iconbtn", "+"), x = el("button", "iconbtn", "✕");
      out.type = inn.type = x.type = "button";
      out.setAttribute("aria-label", "Zoom out"); inn.setAttribute("aria-label", "Zoom in"); x.setAttribute("aria-label", "Close map");
      out.addEventListener("click", function () { setZoom(zoom / 1.4); }); inn.addEventListener("click", function () { setZoom(zoom * 1.4); });
      x.addEventListener("click", function () { dlg.close(); });
      [t, out, inn, x].forEach(function (n) { bar.appendChild(n); });
      dlg.appendChild(bar);
      dlg.appendChild(el("div", "wm-scroll"));
      dlg.appendChild(el("p", "wm-info"));
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
      document.body.appendChild(dlg);
    }
    cur = m;
    var sc = dlg.querySelector(".wm-scroll"), info = dlg.querySelector(".wm-info");
    dlg.querySelector(".wm-dt").textContent = m.t;
    info.textContent = "Tap a number or a dot to see what it is, or a trainer to see their team.";
    sc.innerHTML = ""; sc.appendChild(draw(m, info));
    setMode(dlg);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    zoom = Math.max(12, Math.min(28, sc.clientWidth / m.w)); setZoom(zoom, fx == null ? 0.5 : fx, fy == null ? 0.5 : fy);
  }
  function setZoom(z, fx, fy) {
    var sc = dlg.querySelector(".wm-scroll"), map = sc.firstChild;
    if (fx == null) { fx = (sc.scrollLeft + sc.clientWidth / 2) / map.offsetWidth; fy = (sc.scrollTop + sc.clientHeight / 2) / map.offsetHeight; }
    zoom = Math.max(4, Math.min(40, z));
    map.style.width = cur.w * zoom + "px";
    sc.scrollLeft = fx * map.offsetWidth - sc.clientWidth / 2; sc.scrollTop = fy * map.offsetHeight - sc.clientHeight / 2;
  }

  // ---------- marker switches ----------
  function setMode(root) { ["i", "h", "t"].forEach(function (k) { root.classList.toggle("hide-" + k, !prefs[k]); }); }
  function switches(root, short) {   // short: only the kinds this map can have, no trainers
    var f = el("div", "wm-key");
    [["i", "Items"], ["h", "Hidden items"], ["t", "Trainers"]].forEach(function (k) {
      var l = el("label"), c = el("input"); c.type = "checkbox"; c.checked = !!prefs[k[0]];
      c.addEventListener("change", function () {
        prefs[k[0]] = c.checked ? 1 : 0;
        try { localStorage.setItem("livingdex:walkmap", JSON.stringify(prefs)); } catch (e) { /* ignore */ }
        setMode(root);
      });
      l.appendChild(c); l.appendChild(el("i", "wm-dot k-" + k[0])); l.appendChild(document.createTextNode(k[1])); if (!short || k[0] !== "t") f.appendChild(l);
    });
    var key = el("div", "wm-colors");
    [["p", "Path"], ["g", "Tall grass"], ["d", "Dark or very tall grass"], ["w", "Water"], ["s", "Sand"], ["n", "Snow"], ["m", "Mud"], ["i", "Ice"], ["br", "Bridge"], ["b", "Building"], ["x", "Trees, walls, cliffs"], ["lg", "Ledge (one way)"], ["rc", "Rock Climb"], ["wf", "Waterfall"], ["sl", "Bike slope"], ["ho", "Hole for a boulder"]].forEach(function (k) {
      var s = el("span"); s.appendChild(el("i", "sw wt-" + k[0])); s.appendChild(document.createTextNode(k[1])); key.appendChild(s);
    });
    [["r", "Rock Smash rock"], ["c", "Cut tree"], ["o", "Strength boulder"]].forEach(function (k) {
      var s = el("span"); s.appendChild(el("i", "wm-dot k-" + k[0])); s.appendChild(document.createTextNode(k[1])); key.appendChild(s);
    });
    var det = el("details"); det.appendChild(el("summary", "", "Map colors")); det.appendChild(key); f.appendChild(det);
    return f;
  }

  // ---------- Munchlax trees ----------
  // The game picks four trees from the bytes of the full 32-bit ID, each modulo 21, moving on by one on a clash.
  // Players only see the lower half (the Trainer ID), which gives the last two; the other two come from the hidden secret ID.
  function honey(box) {
    var trees = JSON.parse(box.dataset.honey), by = {};
    trees.forEach(function (t) { by[t[0]] = t; });
    var lab = el("label", "", "Your Trainer ID "), inp = el("input"), out = el("p", "small");
    inp.type = "text"; inp.inputMode = "numeric"; inp.maxLength = 5; inp.placeholder = "e.g. 04821"; inp.size = 8; inp.autocomplete = "off";
    try { inp.value = localStorage.getItem("livingdex:honeyid") || ""; } catch (e) { /* ignore */ }
    lab.appendChild(inp);
    box.appendChild(el("strong", "", "Find two of your Munchlax trees")); box.appendChild(lab); box.appendChild(out);
    out.setAttribute("aria-live", "polite");
    function show() {
      var v = inp.value.replace(/\D/g, ""), id = +v;
      try { localStorage.setItem("livingdex:honeyid", v); } catch (e) { /* ignore */ }
      if (!v || id > 65535) { out.textContent = v ? "A Trainer ID is at most 65535." : "Enter the ID No. from your Trainer Case."; return; }
      var a = (id >> 8) % 21, b = (id & 255) % 21; if (a === b) b = (b + 1) % 21;
      out.textContent = "Tree " + by[a][1] + " (" + by[a][2] + ") and tree " + by[b][1] + " (" + by[b][2] + "). The other two depend on a hidden number the game never shows. "
        + "About 1 time in 5, one of these two is a tree further along instead, because the hidden number already took it.";
    }
    inp.addEventListener("input", show); show();
  }

  // Great Marsh, Area 1: the day's number is x * 1812433253 + 1, and Area 1 only uses its lowest 5 bits, so its special Pokémon repeat every 32 days in this order.
  var CAL = {
    1: "Toxicroak,Kecleon,Quagsire,Tangela,Skorupi,Drapion,Kecleon,Kangaskhan,Gulpin,Tropius,Croagunk,Kangaskhan,Yanma,Croagunk,Gulpin,Carnivine,Skorupi,Croagunk,Paras,Exeggcute,Paras,Carnivine,Skorupi,Shroomish,Skorupi,Croagunk,Exeggcute,Drapion,Skorupi,Shroomish,Quagsire,Carnivine".split(","),
    0: "Wooper,Wooper,Quagsire,Tangela,Skorupi,Wooper,Wooper,Wooper,Wooper,Tropius,Croagunk,Wooper,Yanma,Croagunk,Wooper,Carnivine,Skorupi,Croagunk,Wooper,Wooper,Wooper,Carnivine,Skorupi,Wooper,Skorupi,Croagunk,Wooper,Wooper,Skorupi,Wooper,Quagsire,Carnivine".split(",")
  };
  function marshCal(box) {
    box.innerHTML = '<strong>Area 1 calendar</strong><label>National Dex <select data-n><option value="1">I have it</option><option value="0">Not yet</option></select></label> <label>Special in Area 1 today <select data-t></select></label><div class="mc-out" aria-live="polite"></div>';
    var n = box.querySelector("[data-n]"), t = box.querySelector("[data-t]"), out = box.querySelector(".mc-out"), WANT = ["Skorupi", "Croagunk", "Carnivine"];
    function fill() {
      t.innerHTML = '<option value="">Choose…</option>' + CAL[n.value].filter(function (x, i, a) { return a.indexOf(x) === i; }).sort().map(function (x) { return "<option>" + x + "</option>"; }).join("");
      show();
    }
    function days(L, i, mon) { for (var r = [], d = 0; d < 32; d++) if (L[(i + d) % 32] === mon) r.push(d || "today"); return r.slice(0, 3).join(", "); }
    function show() {
      var L = CAL[n.value], at = []; if (!t.value) { out.innerHTML = '<p class="small">Pick what you saw there today.</p>'; return; }
      L.forEach(function (x, i) { if (x === t.value) at.push(i); });
      out.innerHTML = (at.length > 1 ? '<p class="small">It comes ' + at.length + " times in the 32 days. The day before or after tells you which row is yours.</p>" : "") + '<p class="small">The numbers are the days until it comes.</p>' +
        '<div class="tablewrap"><table><tr><th>Yesterday, then tomorrow</th>' + WANT.map(function (w) { return "<th>" + w + "</th>"; }).join("") + "</tr>" +
        at.map(function (i) { return "<tr><td>" + L[(i + 31) % 32] + ", then " + L[(i + 1) % 32] + "</td>" + WANT.map(function (w) { return "<td>" + days(L, i, w) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>";
    }
    n.addEventListener("change", fill); t.addEventListener("change", show); fill();
  }

  // ---------- special Pokémon (special.js) ----------
  function rich(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); }
  // The entry for a tracker row, or null.
  function special(gen, mon, form) {
    return ((window.SPECIAL || {})[gen] || []).filter(function (e) { return e.mon.indexOf(mon) >= 0 && (!e.form || String(form).toLowerCase().indexOf(e.form) >= 0); })[0] || null;
  }
  // route(mon) gives [text, steps] when the tracker has a drawn route for it.
  function specialHtml(gen, route) {
    var L = (window.SPECIAL || {})[gen]; if (!L) return "";
    var id = "w" + gen + "-";
    return '<h2 id="' + id + 'special">Special Pokémon</h2><p>Pokémon with a method of their own. Each one links from its row in the Tracker.</p><p class="sp-jump">' +
      L.map(function (e) { return '<a href="#gen' + gen + "/walkthrough/" + e.id + '" data-to="' + id + e.id + '">' + rich(e.t) + "</a>"; }).join("") + "</p>" +
      L.map(function (e) {
        var ways = [], seen = {};
        e.mon.forEach(function (m) { var w = route(m, e.form); if (w && !seen[w[0]]) { seen[w[0]] = 1; ways.push([m, w]); } });
        return '<h3 id="' + id + e.id + '">' + rich(e.t) + '</h3><p class="sp-need"><b>You need:</b> ' + rich(e.need) + ".</p><ol>" + e.steps.map(function (s) { return "<li>" + rich(s) + "</li>"; }).join("") + "</ol>" +
          (e.tips ? '<p class="sp-tip">' + rich(e.tips) + "</p>" : "") +
          (ways.length || e.see ? '<p class="sp-links">' + ways.map(function (w) { return '<button type="button" class="way-btn" data-way="' + w[0] + '" data-form="' + (e.form || "") + '">Show route' + (ways.length > 1 ? ": " + w[0] : "") + "</button>"; }).join("") +
            (e.see || []).map(function (s) { return s[0].charAt(0) === "#" ? '<a href="' + s[0] + '">' + rich(s[1]) + "</a>" : '<a href="#gen' + gen + "/walkthrough/" + s[0].replace(/^w\d-/, "") + '" data-to="' + s[0] + '">' + rich(s[1]) + "</a>"; }).join("") + "</p>" : "");
      }).join("");
  }

  function build(root, w, gen, route) {
    root.innerHTML = w.html; dex = w.mon || [];
    var sp = specialHtml(gen, route), toc = root.querySelector(".toc");
    if (sp) {
      // before the sources at the very end
      var src = Array.prototype.filter.call(root.querySelectorAll("h3"), function (h) { return h.textContent === "Sources"; }).pop(), t = el("div"); t.innerHTML = sp;
      if (+gen === 3) { t.querySelector("h2").nextElementSibling.remove(); t.querySelector("h2").remove(); toc.previousElementSibling.remove(); toc.remove(); }
      else toc.insertAdjacentHTML("beforeend", '<li><a href="#w' + gen + '-special" data-to="w' + gen + '-special">Special Pokémon</a></li>');
      while (t.firstChild) if (src) src.parentNode.insertBefore(t.firstChild, src); else root.appendChild(t.firstChild);
    }
    var slot = root.querySelector("[data-switches]");
    if (slot) slot.appendChild(switches(root));
    root.querySelectorAll("[data-honey]").forEach(honey); root.querySelectorAll("[data-marshcal]").forEach(marshCal);
    setMode(root);
    var jobs = [];
    root.querySelectorAll("figure[data-map]").forEach(function (f) {
      var m = w.maps[f.dataset.map]; if (!m) { f.remove(); return; }
      f.className = "wm";
      f.style.setProperty("--mw", Math.round(m.w * Math.min(14, Math.max(5, 900 / m.w))) + "px");
      var head = el("figcaption", "wm-head"); head.appendChild(el("strong", "", m.t));
      var b = el("button", "iconbtn", "Enlarge"); b.type = "button"; b.setAttribute("aria-label", "Enlarge map: " + m.t);
      b.addEventListener("click", function () { openBig(m); });
      head.appendChild(b); f.appendChild(head);
      var hold = el("div", "wm-hold"); hold.style.aspectRatio = m.w + " / " + m.h; f.appendChild(hold);
      var info = el("p", "wm-info"); info.setAttribute("aria-live", "polite"); f.appendChild(info);
      if (m.p.length) f.appendChild(pinList(m));
      jobs.push(function () {
        var map = draw(m, info); hold.appendChild(map);
        map.addEventListener("click", function (e) { var r = map.getBoundingClientRect(); openBig(m, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
      });
      hold._job = jobs[jobs.length - 1];
    });
    // Draw each map just before it scrolls into view; everything is drawn before printing.
    var holds = Array.prototype.slice.call(root.querySelectorAll(".wm-hold"));
    if (window.Battle) window.Battle.tables();
    function run(h) { if (h._job) { var j = h._job; h._job = null; j(); } }
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } }); }, { rootMargin: "900px 0px" });
      holds.forEach(function (h) { io.observe(h); });
      window.addEventListener("beforeprint", function () { holds.forEach(run); });
    } else holds.forEach(run);
  }
  // ---------- drawn routes for the tracker's "Get there" lines (routes.js, routes-gen{N}.js; made by tools/travel/routes.py) ----------
  function hid(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = (Math.imul(h, 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }
  function hasRoute(gen, text) { var s = (window.ROUTE_IDS || {})[gen]; return !!s && (" " + s + " ").indexOf(" " + hid(text) + " ") >= 0; }
  var rdlg = null;
  // Routes to TMs and EV training places (routes-tm.js, routes-tm-gen{N}.js; made by tools/tms/routes.py). key: list_TM_place or game_ev:place.
  function hasSpot(gen, key) { return key.slice(0, 5) === "seen:" || ("|" + ((window.TM_ROUTE_IDS || {})[gen] || "") + "|").indexOf("|" + key + "|") >= 0; }
  function spotBtn(gen, key, title, place, label) {
    var q = function (s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); };
    return hasSpot(gen, key) ? '<button type="button" class="way-btn" data-spot="' + q(key) + '" data-title="' + q(title) + '" data-place="' + q(place) + '" aria-label="' + q("Show the route: " + title + ", " + place) + '">' + (label || "Show route") + "</button>" : "";
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-spot]"); if (!b) return;
    var g = /gen(\d)/.exec(location.hash); if (g) openRoute(g[1], b.dataset.title, b.dataset.place, "", b.dataset.spot);
  });
  // Trainer buttons of the walkthroughs without maps (Gen 6): the team opens in the same pop-up
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-team]"); if (b && window.Battle) window.Battle.open(b.dataset.team);
  });
  // One map with its Enlarge button and numbered pins, for the Places tab.
  function figure(m) {
    var f = el("figure", "wm"), head = el("figcaption", "wm-head"), b = el("button", "iconbtn", "Enlarge"), info = el("p", "wm-info"), hold = el("div", "wm-hold");
    head.appendChild(el("strong", "", m.t)); b.type = "button"; b.setAttribute("aria-label", "Enlarge map: " + m.t); b.addEventListener("click", function () { openBig(m); }); head.appendChild(b); f.appendChild(head);
    hold.style.maxWidth = Math.round(Math.min(m.w * 16, window.innerHeight * 0.62 * m.w / m.h)) + "px"; hold.style.margin = "0";
    var map = draw(m, info); hold.appendChild(map); f.appendChild(hold); info.setAttribute("aria-live", "polite"); f.appendChild(info);
    map.addEventListener("click", function (e) { var r = map.getBoundingClientRect(); openBig(m, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
    if (m.p.length) f.appendChild(pinList(m));
    return f;
  }

  function openRoute(gen, title, text, foot, spot) {
    if (!rdlg) {
      rdlg = el("dialog", "wm-dlg rt-dlg");
      var bar = el("div", "wm-bar"), x = el("button", "iconbtn", "✕");
      x.type = "button"; x.setAttribute("aria-label", "Close route"); x.addEventListener("click", function () { rdlg.close(); });
      bar.appendChild(el("strong", "wm-dt")); bar.appendChild(x); rdlg.appendChild(bar); rdlg.appendChild(el("div", "rt-body"));
      rdlg.addEventListener("click", function (e) { if (e.target === rdlg) rdlg.close(); });
      document.body.appendChild(rdlg);
    }
    var body = rdlg.querySelector(".rt-body"), key = spot || hid(text), SEEN = !!spot && spot.slice(0, 5) === "seen:", STORE = SEEN ? "SEENROUTES" : spot ? "TMROUTES" : "ROUTES";   // seen:<n>: the Seen tab's routes (tools/seen)
    rdlg.querySelector(".wm-dt").textContent = title; rdlg.setAttribute("aria-label", title);
    body.innerHTML = ""; body.appendChild(el("p", "rt-text", text + "." + (foot ? " " + foot : "")));
    var wait = el("p", "small", "Loading the map…"); body.appendChild(wait);
    rdlg._key = key; if (!rdlg.open) rdlg.showModal(); body.scrollTop = 0;
    function fail() { wait.textContent = "The map didn't load. Check your connection and try again."; }
    function show() {
      if (rdlg._key !== key) return;
      var R = window[STORE][gen], ids = R.way[SEEN ? key.slice(5) : key], maps;
      if (spot) {   // [Fly spot, steps, maps, note]
        body.firstChild.textContent = "Fly to " + ids[0] + ". Goal: " + text + "." + (ids[1] >= 10 ? " About " + Math.round(ids[1] / 5) * 5 + " steps." : "") + (ids[3] ? " " + ids[3] : ""); ids = ids[2];
      }
      function put() {
        if (rdlg._key !== key) return;
        wait.remove();
        maps = ids.map(function (i) { return typeof i === "string" ? window.WALK[gen].maps[i.slice(1)] : R.maps[i]; }).filter(Boolean);
        var wide = 0, hi = window.innerHeight * 0.68;
        maps.forEach(function (m) { wide = Math.max(wide, Math.min(m.w * 16, hi * m.w / m.h)); });
        rdlg.style.setProperty("--rw", Math.round(Math.max(480, wide) + 24) + "px");
        maps.forEach(function (m, i) {
          var f = el("figure", "wm"), head = el("figcaption", "wm-head"), b = el("button", "iconbtn", "Enlarge"), info = el("p", "wm-info"), hold = el("div", "wm-hold");
          head.appendChild(el("strong", "", (maps.length > 1 ? i + 1 + ". " : "") + m.t)); b.type = "button"; b.setAttribute("aria-label", "Enlarge map: " + m.t);
          b.addEventListener("click", function () { openBig(m); }); head.appendChild(b); f.appendChild(head);
          hold.style.maxWidth = Math.round(Math.min(m.w * 16, hi * m.w / m.h)) + "px";
          var map = draw(m, info); hold.appendChild(map); f.appendChild(hold); info.setAttribute("aria-live", "polite"); f.appendChild(info);
          map.addEventListener("click", function (e) { var r = map.getBoundingClientRect(); openBig(m, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
          if (m.p.length) f.appendChild(pinList(m));
          if (!m.r.length && m.p.length > 2) f.appendChild(el("p", "small", "No line on this one: find the place by its number."));
          body.appendChild(f);
        });
        var kinds = {}; maps.forEach(function (m) { m.m.forEach(function (k) { kinds[k[0]] = 1; }); });
        var marks = [["c", "small tree (Cut)"], ["r", "rock (Rock Smash)"], ["o", "boulder (Strength)"]].filter(function (k) { return kinds[k[0]]; });
        if (marks.length) { var kp = el("p", "rt-key"); marks.forEach(function (k) { var s = el("span"); s.appendChild(el("i", "wm-dot k-" + k[0])); s.appendChild(document.createTextNode(k[1])); kp.appendChild(s); }); body.insertBefore(kp, body.children[1]); }
        setMode(rdlg);
      }
      if (ids.some(function (i) { return typeof i === "string"; })) load(gen, function (w) { if (!w) return fail(); dex = w.mon || []; put(); }); else put();
    }
    if (window[STORE] && window[STORE][gen]) return show();
    var s = document.createElement("script"); s.src = (SEEN ? "routes-seen-gen" : spot ? "routes-tm-gen" : "routes-gen") + gen + ".js?v=4";   // raise when the maps change
    s.onload = show; s.onerror = fail; document.head.appendChild(s);
  }
  window.Walkthrough = { openTeam: openTeam, figure: figure, switches: function (r, s) { setMode(r); return switches(r, s); }, spotBtn: spotBtn, special: special, hasRoute: hasRoute, openRoute: openRoute, has: function (g) { return !!HAS[g]; }, load: load, build: build };
})();
