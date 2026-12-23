/* The team overlay (bottom right, every page): your six Pokémon and their moves per generation, saved in localStorage["livingdex:team"],
   and who to use against each of a trainer's Pokémon. Shows up in the trainer pop-ups (popup(), called by openTeam() in walkthrough.js),
   in the walkthrough's boss tables ([data-boss]) and for any trainer or Pokémon typed into the overlay's search.
   Data: builder-gen{N}.js (stats, types, moves) and trainers-gen{3,4,5}.js (tools/battle/make.py). */
(function () {
  "use strict";
  var KEY = "livingdex:team", VER = "?v=1", HAS = { 3: 1, 4: 1, 5: 1 };   // raise VER when the trainer data changes
  var SPR = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
  // Natures in the games' own order: n / 5 is the raised stat, n % 5 the lowered one
  var NATURE = "Hardy Lonely Brave Adamant Naughty Bold Docile Relaxed Impish Lax Timid Hasty Serious Jolly Naive Modest Mild Quiet Bashful Rash Calm Gentle Sassy Careful Quirky".split(" ");
  var all = load(), gen = "", D = null, box = null, open = false, slot = 0, stack = [];

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* ignore */ } }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function fold(s) { return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’.]/g, "").replace(/[^a-z0-9♀♂]+/g, " ").trim(); }
  function T() { return all[gen] || (all[gen] = { g: 0, m: [] }); }
  function G() { return D.games[T().g] || D.games[0]; }
  function game(name) { return D.games.filter(function (g) { return g.n === name; })[0]; }
  function idx(slug) { var o = D.slugs || (D.slugs = {}); if (!D.slugs._) { D.mon.forEach(function (m, i) { o[m[11]] = i; }); o._ = 1; } return o[slug]; }
  function byId(id) { var o = D.ids || (D.ids = {}); if (!o._) { D.mon.forEach(function (m, i) { o[m[0]] = i; }); o._ = 1; } return o[id]; }
  function mv(g, name) { var o = g.byName; if (!o) { o = g.byName = {}; g.moves.forEach(function (m) { o[m[0]] = m; }); } return o[name]; }

  // ---------- data ----------
  function data(g, cb) { window.Builder.data(g, cb); }
  var waiting = {};
  function trainers(g, cb) {
    if (!HAS[g]) return cb(null);
    if (window.TRAINERS && window.TRAINERS[g]) return cb(window.TRAINERS[g]);
    if (waiting[g]) return waiting[g].push(cb);
    waiting[g] = [cb];
    var s = document.createElement("script"); s.src = "trainers-gen" + g + ".js" + VER;
    function done() { var w = waiting[g]; delete waiting[g]; w.forEach(function (f) { f((window.TRAINERS || {})[g] || null); }); }
    s.onload = done; s.onerror = function () { s.remove(); done(); }; document.head.appendChild(s);
  }
  // The four moves a Pokémon has when nobody chose them: the last ones it learned by leveling up
  function natural(g, i, level) {
    var l = window.Builder.learn(g, i), o = [];
    if (l) l.level.slice().sort(function (a, b) { return a[1] - b[1]; }).forEach(function (x) { var n = g.moves[x[0]][0]; if (x[1] <= level && o.indexOf(n) < 0) { o.push(n); if (o.length > 4) o.shift(); } });
    return o;
  }
  function known(g, i) {   // every move it can have in this game, earlier stages included
    var s = {};
    for (var j = i; j >= 0; j = D.mon[j][7]) {
      var l = window.Builder.learn(g, j); if (!l) break;
      l.level.forEach(function (x) { s[g.moves[x[0]][0]] = 1; });
      ["tm", "tutor", "egg", "rem"].forEach(function (k) { l[k].forEach(function (m) { s[g.moves[m][0]] = 1; }); });
    }
    return Object.keys(s).sort();
  }

  // ---------- one fight ----------
  // Moves whose power isn't in the data or that need a fixed amount. Anything else the data rates 0 can't be planned with (Counter, Dream Eater, one-hit KOs, Hidden Power...).
  var POWER = { "Return": 102, "Magnitude": 71, "Present": 52, "Trump Card": 40, "Wring Out": 60, "Crush Grip": 60, "Punishment": 60, "Flail": 20, "Reversal": 20 }, FIXED = { "Sonic Boom": 20, "Dragon Rage": 40 };
  var BLOCK = { "levitate": [4], "earth-eater": [4], "flash-fire": [9], "well-baked-body": [9], "water-absorb": [10], "dry-skin": [10], "volt-absorb": [12], "motor-drive": [12], "sap-sipper": [11] };
  // One use of a move: {d: share of its HP on an average roll, a: accuracy}
  function damage(A, m, B, la) {
    if (!m || m[2] === 2 || !m[3] && !POWER[m[0]] && !FIXED[m[0]] && !m[8] || /^Hits two turns/.test(m[10]) || (!m[6] && !POWER[m[0]] && !FIXED[m[0]])) return null;
    var g = +gen, ab = window.Builder.abil(gen, m, A.a, A.y), t = ab.t, e = 1, k = m[8], c = m[2], p = POWER[m[0]] || m[3], b = B.a;
    B.y.forEach(function (y) { e *= +D.chart[t][y] / 2; });
    var breaks = A.a === "mold-breaker" || A.a === "teravolt" || A.a === "turboblaze";
    if (!breaks) {
      if ((BLOCK[b] || []).indexOf(t) >= 0 || g > 4 && (b === "lightning-rod" && t === 12 || b === "storm-drain" && t === 10) || b === "wonder-guard" && e <= 1 || b === "soundproof" && m[9].indexOf("n") >= 0) e = 0;
      if (b === "thick-fat" && (t === 9 || t === 14) || b === "heatproof" && t === 9) e *= 0.5;
      if ((b === "filter" || b === "solid-rock" || b === "prism-armor") && e > 1) e *= 0.75;
    }
    if (A.a === "tinted-lens" && e < 1) e *= 2;
    if (!e) return { d: 0, a: 1 };
    if (FIXED[m[0]]) return { d: FIXED[m[0]] / B.s[0], a: ab.acc, flat: 1 };
    if (k === "level") return { d: A.l / B.s[0], a: ab.acc, flat: 1 };
    var w = B.w / 10, q = A.s[5] / B.s[5], h = A.w / B.w;
    if (k === "weight") p = w < 10 ? 20 : w < 25 ? 40 : w < 50 ? 60 : w < 100 ? 80 : w < 200 ? 100 : 120;
    if (k === "slow") p = Math.min(150, 25 * B.s[5] / A.s[5] + 1);
    if (k === "fast") p = q >= 4 ? 150 : q >= 3 ? 120 : q >= 2 ? 80 : q >= 1 ? 60 : 40;
    if (k === "heavy") p = h >= 5 ? 120 : h >= 4 ? 100 : h >= 3 ? 80 : h >= 2 ? 60 : 40;
    if (k === "best") c = A.s[1] > A.s[3] ? 0 : 1;
    if (m[6] > 1.45 && m[0] !== "Fury Cutter") p *= m[6];   // hits several times, or is sure to be a critical hit
    var x = A.s[k === "press" ? 2 : c ? 3 : 1], y = B.s[k === "def" || !c ? 2 : 4];
    if (k === "foul") x = B.s[1];
    if (!c && b === "intimidate" && k !== "foul") x /= 1.5;
    if (g < 5 && (m[0] === "Explosion" || m[0] === "Self-Destruct")) y /= 2;
    if (b === "fur-coat" && !c && !breaks) y *= 2;
    var stab = A.y.indexOf(t) >= 0 ? A.a === "adaptability" ? 2 : 1.5 : A.a === "protean" || A.a === "libero" ? 1.5 : 1;
    return { d: ((2 * A.l / 5 + 2) * p * ab.x * x / y / 50 + 2) * stab * e * 0.925 / B.s[0], a: ab.acc };
  }
  function plan(me, foe) {   // my best move against it, and what that costs me
    var hurt = 0; foe.m.forEach(function (m) { var r = damage(foe, m, me); if (r) hurt = Math.max(hurt, Math.min(1, r.d) * r.a); });
    var top = null;
    me.m.forEach(function (m) {
      var r = damage(me, m, foe); if (!r || r.d < 0.02) return;
      var lo = Math.max(1, Math.ceil(1 / (r.d * (r.flat ? 1 : 1.08)) - 1e-6)), hi = Math.ceil(1 / (r.d * (r.flat ? 1 : 0.92)) - 1e-6), n = (lo + hi) / 2 / Math.max(0.3, r.a), note = m[10] || "", late = 0;
      if (foe.a === "sturdy" && +gen > 4 && hi === 1 && me.a !== "mold-breaker") { lo = hi = 2; n = 2 / r.a; }
      if (/^(Fake Out|First Impression)$/.test(m[0]) && hi > 1) return;
      if (/^(Charges|Takes two turns)/.test(note)) n *= 2;
      if (/^Skips the next/.test(note)) { n = n * 2 - 1; }
      if (/faints$/.test(note)) late = 4;
      var first = m[9].indexOf("q") >= 0 || me.s[5] > foe.s[5], took = hurt * Math.max(0, n - (first ? 1 : 0));
      var v = n + 2 * took + (took >= 1 ? 6 : 0) + late - Math.min(10, r.d) * 0.01;   // the last bit settles ties
      if (!top || v < top.v) top = { me: me, mv: m, lo: lo, hi: hi, took: took, first: first, v: v, boom: late > 0 };
    });
    return top;
  }
  function mine() {
    var g = G(), la = g.vg === 24;
    return T().m.filter(Boolean).map(function (x) {
      var i = idx(x.i); if (i == null) return null; var m = D.mon[i];
      return { n: m[2], id: m[0], y: m[3], w: m[6], a: m[5][x.a || 0] || m[5][0] || "", l: x.l, s: window.Builder.stats(m, x.l, "Hardy", 15, la), m: x.v.map(function (n) { return n && mv(g, n); }).filter(Boolean) };
    }).filter(function (x) { return x && x.m.length; });
  }
  function foe(g, i, level, iv, nat, slotNo, moves) {
    var m = D.mon[i], ab = m[5][slotNo === 3 ? m[5].length - 1 : slotNo === 2 ? 1 : 0] || m[5][0] || "";
    return { n: m[2], id: m[0], y: m[3], w: m[6], a: ab, l: level, s: window.Builder.stats(m, level, NATURE[nat] || "Hardy", iv, g.vg === 24), names: moves || natural(g, i, level), get m() { return this.names.map(function (n) { return mv(g, n); }).filter(Boolean); } };
  }
  // The trainer's Pokémon as fighters. "Class Name (double battle): Species Lv, ..." is how the walkthrough's maps name a trainer.
  function party(text, X) {
    var hit = null, name = "";
    if (X) Object.keys(X.games).forEach(function (n) { if (!hit) { hit = X.games[n].filter(function (t) { return t[0] === text; })[0]; name = n; } });
    return hit && team(hit, name, X);
  }
  function levels(text) { return text.slice(text.indexOf(": ") + 2).split(", ").map(function (s) { return +/(\d+)$/.exec(s)[1]; }); }
  function team(t, name, X) {
    var g = game(name), lv = levels(t[0]);
    return t[3].map(function (p, k) { return foe(g, byId(p[0]), lv[k], p[1], p[2], p[3], p[4] && p[4].map(function (n) { return X.moves[n]; })); });
  }
  function strong(f) {   // types its attacks hit for double damage
    var has = {}; f.m.forEach(function (m) { if (m[2] !== 2 && !FIXED[m[0]] && m[8] !== "level" && (m[6] || POWER[m[0]])) has[window.Builder.abil(gen, m, f.a, f.y).t] = 1; });
    return D.types.filter(function (_, b) { return (b < 17 || +gen > 5) && Object.keys(has).some(function (t) { return D.chart[t][b] === "4"; }); });
  }
  function word(r) {
    var hits = r.boom && r.hi === 1 ? "1 hit, but it faints" : (r.lo === r.hi ? r.lo : r.lo + "–" + r.hi) + (r.hi === 1 ? " hit" : " hits"), t = Math.round(r.took * 20) * 5;
    return hits + (t >= 100 ? ", but it may faint" : t > 0 ? ", loses " + t + "% HP" : ", takes no damage");
  }
  function pickHtml(f, short) {
    var L = mine().map(function (me) { return plan(me, f); }).filter(Boolean).sort(function (a, b) { return a.v - b.v; });
    if (!L.length) return '<p class="bt-none">None of your moves work well on it.</p>';
    function one(r, k) { return '<p class="bt-pick' + (k ? " alt" : "") + '"><img src="' + SPR + r.me.id + '.png" alt="" width="28" height="28"><span><b>' + esc(r.me.n) + "</b> " + (k ? "" : "use ") + '<b class="bt-mv">' + esc(r.mv[0]) + "</b> <small>" + word(r) + "</small></span></p>"; }
    return L.slice(0, short ? 1 : 2).map(one).join("");
  }

  // ---------- pop-up and boss tables ----------
  var shown = null;   // {el, text, party}
  function popup(el, text, given) {
    shown = { el: el, text: text, party: given || null };
    if (given) return fill();
    var g = now();
    data(g, function (d) { if (!d) return; trainers(g, function (X) { if (!shown || shown.el !== el || shown.text !== text || shown.party) return; set(g, d); shown.party = party(text, X); fill(); }); });
  }
  function fill() {
    if (!shown || !shown.party) return;
    var have = mine().length, el = shown.el;
    el.querySelectorAll("ul > li").forEach(function (li, k) {
      var f = shown.party[k], b = li.querySelector(".bt"); if (!f) return;
      if (!b) { b = document.createElement("div"); b.className = "bt"; li.querySelector("div").appendChild(b); }
      var S = strong(f);
      b.innerHTML = '<p class="wm-weak"><span>' + (S.length ? "Strong against </span>" + S.map(function (t) { return '<i class="ty ty-' + t.toLowerCase() + '">' + t + "</i>"; }).join(" ") : "Strong against nothing</span>") + '</p><p class="bt-know">Knows: ' + f.names.map(esc).join(", ") + "</p>" + (have ? pickHtml(f) : "");
    });
    var n = el.querySelector(".bt-note"); if (!n) { n = document.createElement("p"); n.className = "bt-note"; el.appendChild(n); }
    n.innerHTML = have ? "Your best picks come first. Estimates for average IVs, no EVs and a neutral Nature." : '<button type="button" class="way-btn" data-bt="open">Add your team</button> to see who to use.';
    window.dispatchEvent(new Event("resize"));   // the pop-up places itself again
  }
  function tables() {
    var root = document.getElementById("walk"), L = root ? root.querySelectorAll("[data-boss]") : []; if (!L.length || root.closest("[hidden]")) return;
    var g = now();
    data(g, function (d) { if (d) trainers(g, function (X) {
      if (!X || now() !== g) return; set(g, d); var have = mine().length;
      L.forEach(function (w) {
        var P = party(w.dataset.boss, X); if (!P) return;
        w.querySelectorAll("tr").forEach(function (tr, k) {
          if (!tr.querySelector(".bt-strong")) { var st = document.createElement(k ? "td" : "th"); st.className = "bt-strong"; st.textContent = k ? strong(P[k - 1]).join(", ") || "Nothing" : "Strong against"; tr.appendChild(st); }
          var c = tr.querySelector(".bt-cell"); if (!have) { if (c) c.remove(); return; }
          if (!c) { c = document.createElement(k ? "td" : "th"); c.className = "bt-cell"; tr.insertBefore(c, tr.children[2]); }
          c.innerHTML = k ? pickHtml(P[k - 1], true) : "From your team";
        });
      });
    }); });
  }

  // ---------- opening a team from the search ----------
  function weak(f) {   // "Water4,Grass" in the walkthrough's format
    var o = [];
    D.types.forEach(function (n, t) {
      if (t === 17 && +gen < 6) return;
      var e = 1; f.y.forEach(function (y) { e *= +D.chart[t][y] / 2; });
      if ((BLOCK[f.a] || []).indexOf(t) >= 0 || +gen > 4 && (f.a === "lightning-rod" && t === 12 || f.a === "storm-drain" && t === 10)) e = 0;
      if (f.a === "thick-fat" && (t === 9 || t === 14) || f.a === "heatproof" && t === 9) e *= 0.5;
      if (e > 1) o.push([e, n + (e >= 4 ? "4" : "")]);
    });
    return o.sort(function (a, b) { return b[0] - a[0]; }).map(function (x) { return x[1]; }).join(",");
  }
  function evs(f, i) {
    var Y = window.YIELDS || {}, k = String(D.mon[i][1]), v = (Y[gen] || {})[f.id] || (Y[gen] || {})[k] || (Y.all || {})[k]; if (!v) return "";
    return ["HP", "Attack", "Defense", "Sp. Atk", "Sp. Def", "Speed"].map(function (n, j) { return +v[j] ? v[j] + " " + n : ""; }).filter(Boolean).join(", ");
  }
  function show(text, P) {
    var def = []; P.forEach(function (f) { def.push(f.s[2], f.s[4]); });
    window.Walkthrough.openTeam(text, P.map(function (f) { return [String(f.id), f.y.map(function (y) { return D.types[y]; }).join("/"), weak(f), evs(f, byId(f.id))]; }), def, document.documentElement);
    popup(document.querySelector(".wm-team[open]"), text, P);
  }
  function own(q) {   // "Garchomp 62, Togekiss 60": any Pokémon and its level
    var top = Math.max.apply(null, [5].concat(T().m.filter(Boolean).map(function (x) { return x.l; }))), g = G(), o = [];
    q.split(",").forEach(function (s) {
      var m = /^\s*(.*?)\s*(?:lv\.?\s*)?(\d{1,3})?\s*$/i.exec(s), n = fold(m[1]); if (!n) return;
      var hit = D.mon.map(function (_, i) { return i; }).filter(function (i) { return g.learn[i] && fold(D.mon[i][2]).indexOf(n) === 0; });
      hit.sort(function (a, b) { return D.mon[a][2].length - D.mon[b][2].length; });
      if (hit.length) o.push([hit[0], Math.min(100, Math.max(1, +m[2] || top))]);
    });
    return o;
  }
  function find(q) {
    var out = box.querySelector(".mt-hits"), words = fold(q).split(" ").filter(Boolean); if (!words.length) { out.innerHTML = ""; return; }
    var g = G(), html = "", o = own(q);
    if (o.length) html += '<li><button type="button" data-own="1"><b>' + o.map(function (x) { return esc(D.mon[x[0]][2]) + " Lv. " + x[1]; }).join(", ") + "</b><small>Any battle: its last level-up moves</small></button></li>";
    var X = (window.TRAINERS || {})[gen], L = X && X.games[g.n] || [], n = 0;
    L.some(function (t, k) {
      var f = t.f || (t.f = " " + fold(t[0] + " " + t[1] + " " + t[2]));
      if (!words.every(function (w) { return f.indexOf(" " + w) >= 0; })) return;
      html += '<li><button type="button" data-tr="' + k + '"><b>' + esc(t[0].slice(0, t[0].indexOf(": "))) + "</b><small>" + esc([t[1], t[2]].filter(Boolean).join(" · ")) + "</small><small>" + esc(t[0].slice(t[0].indexOf(": ") + 2)) + "</small></button></li>";
      return ++n >= 40;
    });
    out.innerHTML = html || "<li>Nothing found.</li>";
  }

  // ---------- the overlay ----------
  function now() { var s = document.getElementById("gen"); return s ? s.value : ""; }
  function set(g, d) { if (g !== gen) { gen = g; slot = 0; } D = d; }
  function img(id, w) { return '<img src="' + SPR + id + '.png" alt="" width="' + w + '" height="' + w + '">'; }
  function draw() {
    var g = now(); if (!g) return;
    if (!box) {
      box = document.createElement("aside"); box.className = "mt"; box.setAttribute("aria-label", "My team"); wire(); document.body.appendChild(box);
    }
    var has = all[g] && all[g].m.some(Boolean);
    if (!open && !has) { gen = g; box.className = "mt"; box.innerHTML = '<button type="button" class="mt-pill" data-bt="open">Set your team</button>'; return; }
    if (!(window.BUILD && window.BUILD[g])) box.innerHTML = '<button type="button" class="mt-pill" data-bt="open">My team</button>';
    data(g, function (d) {
      if (now() !== g) return;
      if (!d) { box.innerHTML = '<button type="button" class="mt-pill" data-bt="open">Team: no connection</button>'; return; }
      set(g, d);
      if (!open) { box.className = "mt"; box.innerHTML = '<button type="button" class="mt-pill" data-bt="open" aria-label="My team: open">' + T().m.filter(Boolean).map(function (x) { return img(D.mon[idx(x.i)][0], 30); }).join("") + "</button>"; return; }
      page();
    });
  }
  function page() {
    var t = T(), g = G(), x = t.m[slot], i = x ? idx(x.i) : null, s = "", k, q = (box.querySelector(".mt-find") || {}).value || "";
    s += '<div class="mt-h"><b>My team</b>' + (D.games.length > 1 ? '<select data-bt="game" aria-label="Game">' + D.games.map(function (y, n) { return '<option value="' + n + '"' + (y === g ? " selected" : "") + ">" + esc(y.n) + "</option>"; }).join("") + "</select>" : "<span>" + esc(g.n) + "</span>") + '<button type="button" class="iconbtn" data-bt="close" aria-label="Close my team">✕</button></div><div class="mt-row">';
    for (k = 0; k < 6; k++) { var y = t.m[k]; s += '<button type="button" class="mt-slot" data-slot="' + k + '" aria-pressed="' + (k === slot) + '" aria-label="Slot ' + (k + 1) + ": " + (y ? esc(D.mon[idx(y.i)][2]) + ", level " + y.l : "empty") + '">' + (y ? img(D.mon[idx(y.i)][0], 44) + "<small>" + y.l + "</small>" : "+") + "</button>"; }
    s += '</div><div class="mt-ed"><div class="mt-l1"><input type="search" class="mt-name" placeholder="Pokémon" aria-label="Pokémon in this slot" autocomplete="off" spellcheck="false" value="' + (x ? esc(D.mon[i][2]) : "") + '"><input type="number" class="mt-lv" min="1" max="100" inputmode="numeric" aria-label="Level" value="' + (x ? x.l : 50) + '"' + (x ? "" : " disabled") + '></div><ul class="mt-names"></ul>';
    if (x) {
      var K = known(g, i), ab = D.mon[i][5];
      s += '<div class="mt-mv">';
      for (k = 0; k < 4; k++) { var v = x.v[k] || "", M = v && mv(g, v); s += '<select data-mv="' + k + '" aria-label="Move ' + (k + 1) + '"' + (M ? ' class="ty-' + D.types[M[1]].toLowerCase() + '"' : "") + '><option value="">No move</option>' + (v && K.indexOf(v) < 0 ? [v] : []).concat(K).map(function (n) { return "<option" + (n === v ? " selected" : "") + ">" + esc(n) + "</option>"; }).join("") + "</select>"; }
      s += '</div><div class="mt-l2">' + (ab.length > 1 ? '<select data-bt="abil" aria-label="Ability">' + ab.map(function (a, n) { return '<option value="' + n + '"' + (n === (x.a || 0) ? " selected" : "") + ">" + esc(D.abil[a] || a) + "</option>"; }).join("") + "</select>" : "<span>" + esc(D.abil[ab[0]] || "") + "</span>") + '<button type="button" class="mt-del" data-bt="del">Remove</button></div>';
    }
    var tr = HAS[gen] && window.TRAINERS && window.TRAINERS[gen] ? window.TRAINERS[gen].games[g.n] : null;
    s += '</div><input type="search" class="mt-find" autocomplete="off" spellcheck="false" aria-label="Find a battle" placeholder="' + (tr ? "Trainer, place, or Pokémon and level" : "Opponent, like " + (+gen > 7 ? "Dragapult 62" : "Lucario 45")) + '"><ul class="mt-hits"></ul>';
    box.className = "mt open"; box.innerHTML = s; box.querySelector(".mt-find").value = q; if (q) find(q);
    if (HAS[gen] && !(window.TRAINERS && window.TRAINERS[gen])) trainers(gen, function (X) { if (X && open && box.querySelector(".mt-find") !== document.activeElement && box.querySelector(".mt-name") !== document.activeElement) page(); });
  }
  function names(q) {
    var out = box.querySelector(".mt-names"), n = fold(q), g = G(); if (!n) { out.innerHTML = ""; return; }
    var L = []; D.mon.forEach(function (m, i) { var p = (" " + fold(m[2])).indexOf(" " + n); if (g.learn[i] && p >= 0) L.push([p, m[2].length, i]); });
    L.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    out.innerHTML = L.slice(0, 5).map(function (x) { return '<li><button type="button" data-mon="' + x[2] + '">' + img(D.mon[x[2]][0], 32) + esc(D.mon[x[2]][2]) + "</button></li>"; }).join("") || "<li>Not in this game.</li>";
  }
  function put(i) {
    var t = T(), old = t.m[slot], l = old ? old.l : (t.m.filter(Boolean).pop() || { l: 50 }).l;
    while (t.m.length < slot) t.m.push(null);
    t.m[slot] = { i: D.mon[i][11], l: l, a: 0, v: natural(G(), i, l), auto: 1 }; changed(); page();
  }
  function changed() { save(); fill(); tables(); }
  function wire() {
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return; var d = b.dataset;
      if (d.bt === "close") { open = false; draw(); var p = box.querySelector(".mt-pill"); if (p) p.focus(); }
      if (d.slot != null) { slot = +d.slot; page(); if (!T().m[slot]) box.querySelector(".mt-name").focus(); }
      if (d.mon != null) put(+d.mon);
      if (d.bt === "del") { T().m[slot] = null; changed(); page(); }
      if (d.own || d.tr != null) {
        var P, text;
        if (d.own) { P = own(box.querySelector(".mt-find").value).map(function (x) { return foe(G(), x[0], x[1], 15, 0, 1, null); }); text = "Any battle: " + P.map(function (f) { return f.n + " " + f.l; }).join(", "); }
        else { var X = window.TRAINERS[gen], t = X.games[G().n][+d.tr]; P = team(t, G().n, X); text = t[0]; }
        var up = document.querySelector(".wm-team[open]"); if (up) { up.close(); home(); }
        if (window.innerWidth < 700) { open = false; draw(); }
        show(text, P);
      }
    });
    box.addEventListener("change", function (e) {
      var t = T(), x = t.m[slot], s = e.target;
      if (s.dataset.bt === "game") { t.g = +s.value; t.m.forEach(function (y) { if (y && y.auto) y.v = natural(G(), idx(y.i), y.l); }); changed(); page(); }
      if (s.dataset.bt === "abil") { x.a = +s.value; changed(); }
      if (s.dataset.mv != null) { var v = [0, 1, 2, 3].map(function (k) { return x.v[k] || ""; }); v[+s.dataset.mv] = s.value; x.v = v; delete x.auto; changed(); page(); }
      if (s.classList.contains("mt-lv") && x) { x.l = Math.min(100, Math.max(1, Math.round(+s.value) || x.l)); if (x.auto) x.v = natural(G(), idx(x.i), x.l); changed(); page(); }
    });
    box.addEventListener("input", function (e) { if (e.target.classList.contains("mt-name")) names(e.target.value); if (e.target.classList.contains("mt-find")) find(e.target.value); });
    box.addEventListener("focusin", function (e) { if (e.target.classList.contains("mt-name")) e.target.select(); });
    box.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.matches(".mt-name,.mt-find")) { e.preventDefault(); var f = box.querySelector(e.target.matches(".mt-name") ? ".mt-names button" : ".mt-hits button"); if (f) f.click(); }
      if (e.key === "Escape" && open) { e.preventDefault(); e.stopPropagation(); open = false; draw(); }
    });
    document.addEventListener("click", function (e) { if (e.target.closest('[data-bt="open"]')) { open = true; draw(); } });
  }
  // A modal dialog makes everything outside it unreachable, so the overlay moves into whichever dialog is on top.
  function home() {
    stack = stack.filter(function (d) { return d.open && d.isConnected; });
    document.querySelectorAll("dialog[open]").forEach(function (d) { if (stack.indexOf(d) < 0) stack.push(d); });
    var to = stack[stack.length - 1] || document.body;
    if (box && box.parentNode !== to) to.appendChild(box);
    if (shown && !shown.el.open) shown = null;
  }
  new MutationObserver(function (L) { if (L.some(function (m) { return m.type === "attributes" || Array.prototype.some.call(m.removedNodes, function (n) { return n === box; }); })) home(); })
    .observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["open"] });
  window.addEventListener("hashchange", function () { setTimeout(function () { if (now() !== gen) draw(); tables(); }, 0); });
  document.addEventListener("DOMContentLoaded", function () { draw(); tables(); });
  window.addEventListener("storage", function (e) { if (e.key === KEY) { all = load(); draw(); tables(); } });
  window.Battle = { popup: popup, tables: tables, _: { damage: damage, plan: plan, mine: mine, party: party } };
})();
