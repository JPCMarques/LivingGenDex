/* Walkthrough tab: loads walkthrough-gen{N}.js on demand and draws its tile maps.
   window.WALK[gen] = {title, html, maps: {id: {t, w, h, g, m, p, r, l}}}; format in tools/walkthrough/README.md. */
(function () {
  "use strict";
  window.WALK = window.WALK || {};
  var HAS = { 4: 1, 5: 1 };
  var NS = "http://www.w3.org/2000/svg";
  var KINDS = { i: "Item", h: "Hidden item", t: "Trainer", r: "Rock Smash rock", c: "Cut tree", o: "Strength boulder", P: "Pokémon Center", M: "Poké Mart", G: "Gym" };
  var CLASS = { "#": "x", B: "b", g: "g", d: "d", w: "w", s: "s", n: "n", m: "m", i: "i", b: "br", D: "dr", F: "wf", C: "rc", S: "sl", O: "ho", v: "lg", "^": "lg", "<": "lg", ">": "lg" };
  var prefs = { i: 1, h: 0, t: 1 };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem("livingdex:walkmap") || "{}")); } catch (e) { /* ignore */ }

  function load(gen, cb) {
    if (window.WALK[gen]) return cb(window.WALK[gen]);
    var s = document.createElement("script");
    s.src = "walkthrough-gen" + gen + ".js";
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
      b.addEventListener("click", function (e) { e.stopPropagation(); info.textContent = t; pick(box, b); });
      box.appendChild(b);
    });
    m.p.forEach(function (p, i) {
      var no = p[3] || i + 1, b = el("button", "wm-pin" + (/^Honey Tree/.test(p[2]) ? " hny" : ""), no);
      b.type = "button"; b.style.left = pct(p[0] + 0.5, m.w); b.style.top = pct(p[1] + 0.5, m.h);
      b.title = p[2]; b.setAttribute("aria-label", no + ": " + p[2]);
      b.addEventListener("click", function (e) { e.stopPropagation(); info.textContent = no + ": " + p[2]; pick(box, b); });
      box.appendChild(b);
    });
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
    info.textContent = "Tap a number or a dot to see what it is.";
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
  function switches(root) {
    var f = el("div", "wm-key");
    [["i", "Items"], ["h", "Hidden items"], ["t", "Trainers"]].forEach(function (k) {
      var l = el("label"), c = el("input"); c.type = "checkbox"; c.checked = !!prefs[k[0]];
      c.addEventListener("change", function () {
        prefs[k[0]] = c.checked ? 1 : 0;
        try { localStorage.setItem("livingdex:walkmap", JSON.stringify(prefs)); } catch (e) { /* ignore */ }
        setMode(root);
      });
      l.appendChild(c); l.appendChild(el("i", "wm-dot k-" + k[0])); l.appendChild(document.createTextNode(k[1])); f.appendChild(l);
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

  function build(root, w) {
    root.innerHTML = w.html;
    var slot = root.querySelector("[data-switches]");
    if (slot) slot.appendChild(switches(root));
    root.querySelectorAll("[data-honey]").forEach(honey);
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
    function run(h) { if (h._job) { var j = h._job; h._job = null; j(); } }
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } }); }, { rootMargin: "900px 0px" });
      holds.forEach(function (h) { io.observe(h); });
      window.addEventListener("beforeprint", function () { holds.forEach(run); });
    } else holds.forEach(run);
  }
  window.Walkthrough = { has: function (g) { return !!HAS[g]; }, load: load, build: build };
})();
