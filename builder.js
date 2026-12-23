/* Builder tab: suggests four moves for one Pokémon, or a team of six from the ticked slots.
   Data: builder-gen{N}.js (tools/builder/make.py), loaded on first visit. Move sources link to the lists in tms.js.
   How it scores: every candidate move is "used" on every likely opponent of that game at the same level with the real damage
   formula; a set is worth the average of its best hit per opponent, plus a small value for status moves (rules.py). */
(function () {
  "use strict";
  var KEY = "livingdex:builder", VER = "?v=3";   // raise VER when the data format changes
  var NAT = { Hardy: [0, 0], Lonely: [1, 2], Adamant: [1, 3], Naughty: [1, 4], Brave: [1, 5], Bold: [2, 1], Docile: [0, 0], Impish: [2, 3], Lax: [2, 4], Relaxed: [2, 5],
    Modest: [3, 1], Mild: [3, 2], Bashful: [0, 0], Rash: [3, 4], Quiet: [3, 5], Calm: [4, 1], Gentle: [4, 2], Careful: [4, 3], Quirky: [0, 0], Sassy: [4, 5],
    Timid: [5, 1], Hasty: [5, 2], Jolly: [5, 3], Naive: [5, 4], Serious: [0, 0] };
  var SN = ["HP", "Attack", "Defense", "Sp. Atk", "Sp. Def", "Speed"], SPR = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
  var opt = load(), D = null, G = null, gen = "", root = null, rows = [], run = 0;

  function load() {
    var o; try { o = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { o = {}; }
    return Object.assign({ mode: "one", goal: "story", pool: "mine", src: {}, game: {}, mon: {}, level: 50, tlevel: 50, nature: "Hardy", legends: false, sure: false, badges: {}, start: {}, ban: {} }, o);
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(opt)); } catch (e) { /* ignore */ } }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function fold(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9♀♂%]+/g, " ").trim(); }
  function $(q) { return root.querySelector(q); }

  // "Good for" and the starter only count for a team: one Pokémon always gets a story set, whoever your starter was.
  function goal() { return opt.mode === "one" ? "story" : opt.goal; }
  function starts() { return opt.mode === "one" ? [] : opt.start[key()] || []; }
  // ---------- data ----------
  // Places you can only reach after the League, by game. A TM with an earlier place too ("X; also Y") doesn't count as late.
  var LATE = { "Emerald": /Battle Frontier|S\.S\. Tidal|after the League/, "Ruby, Sapphire": /S\.S\. Tidal/, "FireRed": /Four Island|Five Island|Seven Island/,
    "Platinum": /Battle Frontier|Survival Area|Stark Mountain|Route 22[4-9]/, "Diamond, Pearl": /Battle Park|Survival Area|Stark Mountain|Route 22[4-9]/,
    "Black 2, White 2": /Striaton|Nacrene|Pinwheel|Dreamyard|Wellspring|Icirrus|Twist Mountain|Dragonspiral|Route 8\b|Route 1[58]\b|after the League/,
    "Black, White": /Route 1[1-5]\b|Giant Chasm|Abundant Shrine|Challenger|Sage/, "X, Y": /Battle Maison|Kiloude/, "Ultra Sun, Ultra Moon": /Battle Tree|after the League/,
    "Sword, Shield": /Battle Tower|Champion/, "Scarlet, Violet": /Blueberry|^Area Zero/ };
  function late(g, where) { var r = LATE[g.n]; return !!r && where.split(/; (?:also )?/).every(function (p) { return r.test(p); }); }
  function src(k) {   // which kinds of moves are allowed; one-of-a-kind TMs break in Gens 3 and 4, so they start off there
    var s = opt.src[gen] || {}, def = { level: true, pre: true, tm: true, once: +gen > 4, tutor: true, egg: false, late: goal() === "comp" };
    if (k === "late" && cap() != null) return true;   // the badge filter already decides
    if (k === "late") { s = opt.late || {}; k = goal(); def[k] = def.late; }
    return k in s ? s[k] : def[k];
  }
  // ---------- progress: badges, starter, level ----------
  function key() { return gen + ":" + (G ? D.games.indexOf(G) : 0); }
  function cap() { var b = opt.badges[key()]; return b == null || b === "" ? null : +b; }   // badges held; null = no limit
  function within(st) { var c = cap(); return c == null || (st && st.length ? Math.min.apply(null, st) : st || 0) <= c; }
  function reachable(s) {   // the places of a TM or tutor you can get to now, and its price if that's one of them
    var st = G.tm[s.link], w = s.where.split("; "), k = st && st.length && cap() != null ? w.filter(function (_, i) { return within(st[i]); }) : w;
    return { where: k.join("; ").replace(/^also (from )?/, "$1"), how: k[0] === w[0] ? s.how : null };
  }
  function root0(i) { while (D.mon[i][7] >= 0) i = D.mon[i][7]; return i; }
  function isStarter(r) { return G.start.some(function (L) { return L.indexOf(r) >= 0; }); }
  function lockedStarter(r) {   // a starter line you didn't pick
    var pick = starts();
    return G.start.some(function (L, k) { return pick[k] != null && pick[k] !== "" && L.indexOf(r) >= 0 && r !== +pick[k]; });
  }
  function evoLevel(i) {   // lowest level at which it can have evolved from its previous stage
    var t = D.mon[i][8], l = /Lv\. (\d+)/.exec(t), k = /knowing ([A-Z][A-Za-z' -]+?)(?:,|$| in )/.exec(t), best = 101, L;
    if (l) return +l[1];
    if (k && (L = learn(G, D.mon[i][7]))) L.level.forEach(function (x) { if (G.moves[x[0]][0] === k[1] && x[1] < best) best = Math.max(2, x[1]); });
    return best < 101 ? best : /^Level up|Raise/.test(t) ? 2 : 1;
  }
  // Lowest level you can have this Pokémon at with your badges and starter, or Infinity if you can't have it yet.
  function minLevel(i) {
    var k = cap() + "/" + JSON.stringify(starts()), c = G.min && G.min.k === k ? G.min : (G.min = { k: k, v: {} });
    if (i in c.v) return c.v[i];
    var r = root0(i), line = [];
    D.mon.forEach(function (_, j) { if (G.learn[j] && root0(j) === r) line.push(j); });
    function own(j) {   // caught, given or evolved, not bred
      var b = Infinity, m = D.mon[j], p;
      (G.src[j] || []).forEach(function (x) { if (within(x[0]) && x[1] < b) b = x[1]; });
      if (m[7] < 0 && isStarter(j) && !lockedStarter(j)) b = Math.min(b, 5);
      if (evolves(j) && (p = own(m[7])) < Infinity) b = Math.min(b, Math.max(p, evoLevel(j)));
      return b;
    }
    function evolves(j) { var m = D.mon[j]; return m[7] >= 0 && m[9] & 16 && within(G.evo[j]); }
    // Eggs: any grown member of the line gives you the first stage at a low level
    var bred = within(G.egg) && G.egg < 99 && line.some(function (j) { return !(D.mon[j][9] & 3) && D.mon[j][10].indexOf(15) < 0 && own(j) < Infinity; });
    // not in this game at all: only by trading, so only without a badge limit
    var traded = cap() == null && !lockedStarter(r) && !isStarter(r) && !line.some(function (j) { return G.src[j]; });
    function low(j) {
      var m = D.mon[j], b = own(j);
      if (m[7] < 0) return bred || traded ? 1 : b;
      if (evolves(j)) b = Math.min(b, Math.max(low(m[7]), evoLevel(j)));
      return !(m[9] & 16) && traded ? 1 : b;
    }
    return (c.v[i] = low(i));
  }
  function unit() { return gen === "7" ? "trial" : G.vg === 24 ? "noble" : "badge"; }
  function when() { var c = cap(); return c == null ? "" : c > G.badges.length ? "after the League" : c ? "with " + c + " " + unit() + (c > 1 ? "s" : "") : "before the first " + unit(); }
  function dec(s) { return parseInt(s, 36); }
  function sources(g) {   // move name -> where the Moves tab lists it, for this game
    if (g.at) return g.at;
    g.at = { tm: {}, tutor: {} };
    window.TMS[gen].forEach(function (L, i) {
      if (L.n !== g.n && L.n.indexOf(g.n + ":") !== 0) return;
      L.rows.forEach(function (r) {
        var t = L.use === "tutor" ? "tutor" : "tm", h = Moves.how(r[6]);
        g.at[t][r[1]] = { id: r[0], where: r[5], how: h, link: i + "_" + Moves.slug(r[1]), once: h[0] === "once", late: late(g, r[5]), breaks: h[0] === "once" && (L.use === "used" || L.use === "tutor") };
      });
    });
    return g.at;
  }
  function learn(g, i) {   // decoded learnset
    var c = g.cache || (g.cache = {}), l = g.learn[i], k;
    if (c[i] || !l) return c[i];
    var o = { level: [], tm: [], tutor: [], egg: [], rem: [] };
    for (k = 0; k < l[0].length; k += 4) o.level.push([dec(l[0].substr(k, 2)), dec(l[0].substr(k + 2, 2))]);
    ["tm", "tutor", "egg", "rem"].forEach(function (n, j) { var s = l[j + 1] || ""; for (k = 0; k < s.length; k += 2) o[n].push(dec(s.substr(k, 2))); });
    return (c[i] = o);
  }
  function parent(g, i, m) {   // easiest Pokémon to breed an Egg Move from
    var eg = D.mon[i][10], best = null;
    Object.keys(g.learn).forEach(function (j) {
      j = +j; if (!D.mon[j][10].some(function (e) { return e < 13 && eg.indexOf(e) >= 0; })) return;
      learn(g, j).level.forEach(function (x) { if (x[0] === m && x[1] > 0 && (!best || x[1] < best[1])) best = [j, x[1]]; });
    });
    return best;
  }
  // Every allowed way to get each move: {moveIndex: [{t, text, href, cost, one}]}, easiest first.
  function pool(g, i, level, taken) {
    var at = sources(g), out = {}, M = g.moves, j = i, first = true, mon = D.mon;
    function add(m, s) { (out[m] = out[m] || []).push(s); }
    var me = learn(g, i);
    if (src("level")) {
      me.level.forEach(function (x) {
        if (x[1] === 1 && mon[i][7] >= 0 && !within(g.rem) && !(G.src[i] || []).length) return;   // evolved forms only get these from the Move Reminder
        if (x[1] <= level) add(x[0], { t: "level", text: x[1] === 0 ? "When it evolves" : x[1] === 1 ? within(g.rem) ? "Lv. 1: from the start, or the Move Reminder" : "Lv. 1: from the start" : "Lv. " + x[1], cost: x[1] < level ? 1 : 0, rem: x[1] < level && x[1] !== 1 && within(g.rem), href: x[1] === 1 && g.vg !== 24 && g.vg !== 25 && within(g.rem) ? "reminder" : "" });
      });
      me.rem.forEach(function (m) { add(m, mon[i][1] === 479 ? { t: "level", text: "Learned when it changes form", cost: 0 } : { t: "level", text: "Change Moves in its summary", href: "reminder", cost: 1 }); });
      var up = i;
      while ((j = mon[j][7]) >= 0) {
        var p = learn(g, j); if (!p) break;
        var by = evoLevel(up), fixed = /Lv\. /.test(mon[up][8]);
        p.level.forEach(function (x) {
          if (x[1] > level || (out[x[0]] || []).some(function (s) { return s.t === "level" || s.t === "pre"; })) return;
          var wait = x[1] > 1 && (fixed ? x[1] > by : x[1] > Math.max(by, minLevel(j)));   // only by holding the evolution back
          if (wait && !src("pre")) return;
          add(x[0], { t: "pre", text: "As " + mon[j][2] + (x[1] > 1 ? ", Lv. " + x[1] : "") + (wait ? ": delay its evolution" : ", before it evolves"), cost: wait ? 14 : x[1] > 1 ? 3 : 5 });
        });
        up = j;
      }
    }
    me.tm.forEach(function (m) {
      var s = at.tm[M[m][0]]; if (!s || !src(s.once ? "once" : "tm") || !within(g.tm[s.link]) || s.late && !src("late") || taken && taken[s.link]) return;
      add(m, { t: s.once ? "once" : "tm", text: s.id + ": " + reachable(s).where, icon: reachable(s).how, href: s.link, cost: s.breaks ? 8 : 2, one: s.breaks && s.link });
    });
    if (src("tutor")) me.tutor.forEach(function (m) {
      var s = at.tutor[M[m][0]]; if (!s || !within(g.tm[s.link]) || s.late && !src("late") || taken && taken[s.link]) return;
      add(m, { t: "tutor", text: "Tutor: " + reachable(s).where, icon: reachable(s).how, href: s.link, cost: s.breaks ? 6 : 3, one: s.breaks && s.link });
    });
    if (src("egg") && within(g.egg)) for (j = i; j >= 0; j = mon[j][7]) {
      var e = learn(g, j); if (!e) break;
      e.egg.forEach(function (m) { if (!(out[m] || []).some(function (s) { return s.t === "egg"; })) add(m, { t: "egg", text: "Egg Move", href: "egg", cost: 9, egg: j }); });
    }
    Object.keys(out).forEach(function (m) { out[m].sort(function (a, b) { return a.cost - b.cost; }); });
    return out;
  }

  // ---------- stats and damage ----------
  function stats(m, level, nature, iv, la) {
    var n = NAT[nature] || [0, 0];
    return m[4].map(function (b, k) {
      var f = k && n[0] !== n[1] ? (n[0] === k ? 1.1 : n[1] === k ? 0.9 : 1) : 1;
      if (b === 1 && !k) return 1;   // Shedinja
      if (la) return k ? Math.floor(Math.floor((level / 50 + 1) * b / 1.5) * f) : Math.floor((level / 100 + 1) * b + level);
      return k ? Math.floor((Math.floor((2 * b + iv) * level / 100) + 5) * f) : Math.floor((2 * b + iv) * level / 100) + level + 10;
    });
  }
  function targets(g, level) {   // likely opponents: finished Pokémon, or young ones at low levels
    var k = level + goal(); if (g.tk === k) return g.t;
    var evolves = {}, la = g.vg === 24, all;
    Object.keys(g.learn).forEach(function (i) { if (D.mon[i][7] >= 0) evolves[D.mon[i][7]] = 1; });
    all = Object.keys(g.learn).map(function (i) { return D.mon[i]; }).filter(function (m) {
      var bst = m[4].reduce(function (a, b) { return a + b; }), done = !evolves[D.mon.indexOf(m)];
      if (goal() === "comp") return done && bst >= 470 && !(m[9] & 2);
      if (m[9] & 3) return false;
      return level < 22 ? bst < 410 : level < 36 ? bst > 300 && bst < 520 : done && bst > 380;
    });
    while (all.length > 260) all = all.filter(function (_, i) { return i % 3; });
    g.tk = k;
    return (g.t = all.map(function (m) { return { y: m[3], s: stats(m, level, "Hardy", 20, la), w: m[6], lev: m[5].length === 1 && m[5][0] === "levitate" }; }));
  }
  var ATE = { aerilate: 2, pixilate: 17, refrigerate: 14, galvanize: 12 };
  // Power multiplier and type of a move once the Ability is counted in. mv = [name, type, class, power, acc, pp, story, comp, kind, tags, note]
  function abil(mv, a, own) {
    var x = 1, t = mv[1], acc = mv[4] ? mv[4] / 100 : 1, g = mv[9], has = function (c) { return g.indexOf(c) >= 0; }, p = mv[3];
    if (mv[8] === "own") t = own[0];
    if (a in ATE && t === 0) { t = ATE[a]; x *= +gen > 6 ? 1.2 : 1.3; }
    if (a === "normalize") t = 0;
    if (a === "liquid-voice" && has("n")) t = 10;
    if ((a === "huge-power" || a === "pure-power") && mv[2] === 0) x *= 2;
    if (a === "gorilla-tactics" && mv[2] === 0) x *= 1.5;
    if (a === "hustle" && mv[2] === 0) { x *= 1.5; acc *= 0.8; }
    if (a === "technician" && p && p <= 60) x *= 1.5;
    if (a === "iron-fist" && has("f")) x *= 1.2;
    if (a === "reckless" && has("r")) x *= 1.2;
    if (a === "rock-head" && has("r")) x *= 1.1;
    if (a === "sheer-force" && has("e")) x *= 1.25;
    if (a === "serene-grace" && has("e")) x *= 1.07;
    if (a === "tough-claws" && has("t")) x *= 1.3;
    if (a === "strong-jaw" && has("b")) x *= 1.5;
    if (a === "mega-launcher" && has("w")) x *= 1.5;
    if (a === "sharpness" && has("i")) x *= 1.5;
    if (a === "punk-rock" && has("n")) x *= 1.3;
    if (a === "skill-link" && has("k")) x *= 1.6;
    if (a === "water-bubble" && t === 10) x *= 2;
    if ((a === "transistor" && t === 12) || (a === "dragons-maw" && t === 15) || (a === "rocky-payload" && t === 5) || ((a === "steelworker" || a === "steely-spirit") && t === 8)) x *= 1.4;
    if (a === "drought" || a === "orichalcum-pulse") { if (t === 9) x *= 1.5; if (t === 10) x *= 0.5; if (/^Solar/.test(mv[0])) x *= 2; }
    if (a === "drizzle" || a === "primordial-sea") { if (t === 10) x *= 1.5; if (t === 9) x *= 0.5; if (mv[0] === "Thunder" || mv[0] === "Hurricane") acc = 1; }
    if (a === "compound-eyes") acc *= 1.3;
    if (a === "no-guard") acc = 1;
    return { x: x, t: t, acc: Math.min(1, acc) };
  }
  function hits(mv, me, T, level) {   // share of each opponent's HP one use takes off, on average
    var a = abil(mv, me.a, me.y), val = goal() === "comp" ? mv[7] : mv[6], n = T.length, out = new Float32Array(n), k = mv[8];
    if (mv[2] === 2 || !val) return null;
    var stab = me.y.indexOf(a.t) >= 0 ? (me.a === "adaptability" ? 2 : 1.5) : (me.a === "protean" || me.a === "libero") ? 1.5 : 1;
    if (goal() === "story" && a.acc < 0.8) val *= 0.92;
    if (opt.sure && a.acc < 1) val *= 0.4;   // still picked when nothing reliable comes close
    for (var i = 0; i < n; i++) {
      var t = T[i], e = 1, c = mv[2], p = mv[3], A, B;
      for (var j = 0; j < t.y.length; j++) e *= +D.chart[a.t][t.y[j]] / 2;
      if (a.t === 4 && t.lev && G.vg !== 24) e = 0;
      if (me.a === "tinted-lens" && e < 1) e *= 2;
      if (!e) continue;
      if (k === "level") { out[i] = Math.min(1, level / t.s[0]) * a.acc; continue; }
      if (k === "weight") { var w = t.w / 10; p = w < 10 ? 20 : w < 25 ? 40 : w < 50 ? 60 : w < 100 ? 80 : w < 200 ? 100 : 120; }
      if (k === "slow") p = Math.min(150, 25 * t.s[5] / me.s[5] + 1);
      if (k === "fast") { var q = me.s[5] / t.s[5]; p = q >= 4 ? 150 : q >= 3 ? 120 : q >= 2 ? 80 : q >= 1 ? 60 : 40; }
      if (k === "heavy") { var h = me.w / t.w; p = h >= 5 ? 120 : h >= 4 ? 100 : h >= 3 ? 80 : h >= 2 ? 60 : 40; }
      if (k === "best") c = me.s[1] > me.s[3] ? 0 : 1;
      A = k === "foul" ? t.s[1] : k === "press" ? me.s[2] : c ? me.s[3] : me.s[1];
      B = k === "def" || !c ? t.s[2] : t.s[4];
      out[i] = Math.min(1, ((((2 * level / 5 + 2) * p * a.x * val * A / B) / 50 + 2) * stab * e * 0.93) / t.s[0]) * a.acc;
    }
    return out;
  }

  // ---------- choosing four moves ----------
  function best(g, i, level, st, ab, taken) {
    var T = targets(g, level), mon = D.mon[i], me = { y: mon[3], s: st, a: ab, w: mon[6] }, P = pool(g, i, level, taken), comp = goal() === "comp", n = T.length;
    var dmg = [], util = [];
    Object.keys(P).forEach(function (m) {
      m = +m; var mv = g.moves[m], c = P[m][0].cost, h = hits(mv, me, T, level);
      if (h) {
        var s = 0; for (var k = 0; k < n; k++) s += h[k];
        if (s) dmg.push({ m: m, h: h, s: s / n, c: c, q: mv[9].indexOf("q") >= 0, u: mv[9].indexOf("u") >= 0, x: mv[9].indexOf("x") >= 0, t: abil(mv, ab, me.y).t });
      } else if (mv[2] === 2 && mv[7]) util.push({ m: m, c: c, mv: mv, f: opt.sure && abil(mv, ab, me.y).acc < 1 ? 0.4 : 1 });
    });
    // keep the best few of each type: the rest can't win
    dmg.sort(function (a, b) { return b.s - a.s; });
    var per = {}; dmg = dmg.filter(function (d) { per[d.t] = (per[d.t] || 0) + 1; return per[d.t] <= 3 || d.q || d.u; }).slice(0, 40);
    function extra(set) {
      var v = 0, q = 0, u = 0;
      if (set.length > 1) { var ph = set.filter(function (d) { return !g.moves[d.m][2]; }).length; v -= Math.min(ph, set.length - ph) * (comp ? 0.012 : 0.005); }   // attacks of one kind work better together
      for (var a = 1; a < set.length; a++) for (var b = 0; b < a; b++) if (set[a].t === set[b].t && !set[a].q && !set[b].q && !set[a].u && !set[b].u) v -= comp ? 0.03 : 0.012;   // two attacks of one type
      set.forEach(function (d) { v -= d.c * 0.0007; if (d.q && !q) { q = 1; v += comp ? 0.02 : 0.006; } if (d.u && !u) { u = 1; v += comp ? 0.022 : 0; } if (d.x && comp) v += 0.012; });
      return v;
    }
    function value(set) {
      if (!set.length) return 0;
      var s = 0;
      for (var k = 0; k < n; k++) { var b = 0; for (var j = 0; j < set.length; j++) if (set[j].h[k] > b) b = set[j].h[k]; s += Math.pow(b, 0.65); }
      return s / n + extra(set);
    }
    function pick(size) {
      var set = [], v = 0;
      while (set.length < size) {
        var bv = -1, bd = null;
        dmg.forEach(function (d) { if (set.indexOf(d) < 0) { var x = value(set.concat(d)); if (x > bv) { bv = x; bd = d; } } });
        if (!bd) break;
        set.push(bd); v = bv;
      }
      for (var go = true, turns = 0; go && turns < 4; turns++) {
        go = false;
        for (var a = 0; a < set.length; a++) dmg.forEach(function (d) {
          if (set.indexOf(d) >= 0) return;
          var s2 = set.slice(); s2[a] = d; var x = value(s2); if (x > v + 1e-5) { set = s2; v = x; go = true; }
        });
      }
      return { set: set, v: v };
    }
    function share(f) { return Math.max(0, f * 1.6 - 0.6); }   // a boost is only worth it when most attacks use that stat
    var avg = [0, 0, 0]; T.forEach(function (t) { avg[0] += t.s[0] / n; avg[1] += t.s[2] / n; avg[2] += t.s[4] / n; });
    var bulk = Math.max(0.4, Math.min(1.6, Math.pow(st[0] * (st[2] + st[4]) / (avg[0] * (avg[1] + avg[2])), 0.9)));
    function utils(set, max) {
      var ph = 0, sp = 0;
      for (var k = 0; k < n; k++) { var b = 0, c = 0; set.forEach(function (d) { if (d.h[k] > b) { b = d.h[k]; c = g.moves[d.m][2]; } }); if (b) { if (c) sp++; else ph++; } }
      var tot = ph + sp || 1, list = util.map(function (u) {
        var k = u.mv[9][0], x = u.mv[9][1], w = u.mv[7], v = 0;
        if (k === "s") v = (comp ? 0.075 : 0.02) * Math.max(0, w - 0.75) * (x === "0" ? share(ph / tot) : x === "1" ? share(sp / tot) : x === "2" ? 1 : 0.2) * (0.6 + 0.4 * bulk);
        if (k === "h") v = (comp ? 0.085 : 0.026) * w * bulk;
        if (k === "a") v = (comp ? x === "t" ? 0.075 * bulk : 0.07 : x === "t" ? 0.008 : 0.024) * w;
        if (k === "z") v = comp ? 0.075 * w : 0;
        if (k === "m") v = (comp ? 0.055 : 0.006) * w;
        return { m: u.m, k: k, v: v * u.f - u.c * 0.0007 };
      }).sort(function (a, b) { return b.v - a.v; }), out = [], used = {};
      list.forEach(function (u) { if (out.length < max && u.v > 0 && !(used[u.k] >= (u.k === "m" && bulk > 1 ? 2 : 1))) { out.push(u); used[u.k] = (used[u.k] || 0) + 1; } });
      return out;
    }
    var top = null, max = comp ? (bulk > 1.05 ? 3 : 2) : 1;
    for (var u = 0; u <= max; u++) {
      var d = pick(4 - u), us = utils(d.set, u);
      var total = d.v + us.reduce(function (a, b) { return a + b.v; }, 0);
      if (!top || total > top.v) top = { v: total, d: d.set, u: us };
    }
    if (top.d.length + top.u.length < 4) top.u = utils(top.d, 4 - top.d.length);
    var cover = new Float32Array(n), phys = 0;
    top.d.forEach(function (x) { for (var k = 0; k < n; k++) if (x.h[k] > cover[k]) cover[k] = x.h[k]; if (!g.moves[x.m][2]) phys++; });
    var chosen = top.d.concat(top.u), rest = dmg.filter(function (x) { return top.d.indexOf(x) < 0; }).map(function (x) { return { m: x.m, v: value(top.d.slice(0, -1).concat(x)) }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 3);
    return { i: i, v: top.v, moves: chosen, dmg: top.d, cover: cover, P: P, rest: rest, bulk: bulk, phys: top.d.length ? phys / top.d.length : 0, me: me };
  }

  // ---------- words ----------
  function types(y) { return y.map(function (t) { return '<i class="ty ty-' + D.types[t].toLowerCase() + '">' + D.types[t] + "</i>"; }).join(" "); }
  function strong(t) { var o = []; for (var b = 0; b < 18; b++) if (D.chart[t][b] === "4" && (b < 17 || +gen > 5)) o.push(b); return o; }
  function why(g, r, x) {
    var mv = g.moves[x.m], k = mv[9][0], c = mv[9][1];
    if (mv[2] === 2) return k === "s" ? "Boosts your attacks" : k === "h" ? (c === "l" ? "" : "Heals you") : k === "z" ? "Hurts or slows Pokémon that switch in" : k === "a" ?
      c === "w" ? "Burns: halves physical damage" : c === "t" ? "Badly poisons" : c === "p" ? "Paralyzes" : /Confus|Super|Kiss$|Swagger/.test(mv[0]) && mv[0] !== "Lovely Kiss" ? "Confuses" : /Poison/.test(mv[0]) ? "Poisons" : "Puts the target to sleep" : "Support move";
    var t = abil(mv, r.me.a, r.me.y).t, mine = r.me.y.indexOf(t) >= 0, others = {};
    r.dmg.forEach(function (d) { if (d.m !== x.m) strong(d.t).forEach(function (b) { others[b] = 1; }); });
    var s = strong(t), add = s.filter(function (b) { return !others[b]; });
    var w = add.length ? add : s, names = w.slice(0, 4).map(function (b) { return D.types[b]; });
    return (mine ? "Same-type bonus" : names.length ? "Coverage" : "Hits most types normally") + (names.length ? ". Strong against " + names.join(", ") : "");
  }
  function srcHtml(g, i, m, list) {
    return list.slice(0, 3).map(function (s, k) {
      var t = esc(s.text), h = "";
      if (s.t === "egg") { var p = parent(g, s.egg, m); if (p) t += ": breed with a male " + esc(D.mon[p[0]][2]) + " that knows it (Lv. " + p[1] + ")"; }
      if (s.icon) h = " " + s.icon[1] + (/^\d/.test(s.icon[2]) ? " <span>" + s.icon[2] + "</span>" : "");
      if (s.href) t = '<a href="#gen' + gen + "/moves/" + s.href + '">' + t + "</a>";
      if (s.rem) t += g.vg === 24 || g.vg === 25 ? "" : ' <span class="bd-rem">(already past it? <a href="#gen' + gen + '/moves/reminder">Move Reminder</a>)</span>';
      return '<span class="bd-src">' + (k ? "or " : "") + t + h + "</span>";
    }).join("");
  }
  function moveHtml(g, r, x) {
    var mv = g.moves[x.m], t = mv[2] === 2 ? mv[1] : abil(mv, r.me.a, r.me.y).t, w = why(g, r, x);
    return '<li><p class="bd-mv"><strong>' + mv[0] + "</strong> " + types([t]) + ' <span class="bd-num">' + (mv[2] === 2 ? "Status" : (mv[3] ? mv[3] + " " : "") + ["Physical", "Special"][mv[2]]) + (mv[4] ? " · " + mv[4] + "% accuracy" : mv[2] === 2 ? "" : " · Never misses") + "</span></p>" +
      '<p class="bd-why">' + [w, mv[10]].filter(Boolean).join(". ") + ".</p>" + srcHtml(g, r.i, x.m, r.P[x.m]) + "</li>";
  }
  function natures(r) {
    var b = D.mon[r.i][4], fast = b[5] >= 75;
    if (goal() === "comp" && r.bulk > 1.15 && b[5] < 75 && Math.max(b[1], b[3]) < 100) return r.phys > 0.5 ? (b[2] >= b[4] ? ["Impish", "Careful"] : ["Careful", "Impish"]) : (b[2] >= b[4] ? ["Bold", "Calm"] : ["Calm", "Bold"]);
    if (r.phys > 0.67) return fast ? ["Jolly", "Adamant"] : ["Adamant", "Brave"];
    if (r.phys < 0.34) return fast ? ["Timid", "Modest"] : ["Modest", "Quiet"];
    return b[1] >= b[3] ? ["Naive", "Lonely"] : ["Hasty", "Mild"];
  }

  // ---------- EVs ----------
  function spread(r) {   // [[stat, EVs]]
    var b = D.mon[r.i][4], at = r.phys > 0.5 ? 1 : 3, both = r.phys > 0.34 && r.phys < 0.67, soft = b[2] >= b[4] ? 4 : 2,
      wall = goal() === "comp" && r.bulk > 1.15 && b[5] < 75 && Math.max(b[1], b[3]) < 100;
    if (b[0] === 1) return [[at, 252], [5, 252], [2, 4]];   // Shedinja: HP is always 1
    if (wall) return [[0, 252], [6 - soft, 252], [soft, 4]];
    if (b[5] >= 75) return [[at, 252], [5, 252], [both ? 4 - at : 0, 4]];
    return [[0, 252], [at, 252], [soft, 4]];
  }
  function spreadText(r) { return spread(r).map(function (x) { return "<strong>" + x[1] + "</strong> " + SN[x[0]]; }).join(", "); }
  function spotHtml(st) {   // best place you can reach
    var x = null;
    ((gen === "9" ? SV : G.ev)[st] || []).forEach(function (y) { if (within(y[0])) x = y; });
    var gi = D.games.indexOf(G), pl = x && x[1], W = window.Walkthrough, tt = "EV training: " + SN[st];
    return x ? "<strong>" + esc(x[1]) + "</strong>: " + esc(x[3]) + " (" + (x[2] ? "about " + x[2] + " per battle" : "1 or 2 each") + ", from Lv. " + x[4] + ")" + (W.spotBtn(gen, gi + "_ev:" + pl + "#" + x[4], tt, pl) || W.spotBtn(gen, gi + "_ev:" + pl, tt, pl)) : "No good place " + (when() || "in this game") + ". Use vitamins or other items.";
  }
  function evHtml(r) {
    if (G.vg === 24) return "";
    return "<p><strong>EVs:</strong> " + spreadText(r) + '.</p><ul class="bd-ev">' + spread(r).slice(0, 2).map(function (x) { return "<li>" + SN[x[0]] + ": " + spotHtml(x[0]) + "</li>"; }).join("") + "</ul>";
  }
  // ---------- EVs it already has, from the stats typed in ----------
  // For one stat: every EV total that gives this number for some IV. [lowest, highest, average over the possible IVs]
  function evRange(m, lv, k, val, iv) {
    if (m[4][0] === 1 && !k) return [0, 0, 0];   // Shedinja
    var b = m[4][k], n = NAT[opt.nature] || [0, 0], up = k && n[0] !== n[1] ? (n[0] === k ? 110 : n[1] === k ? 90 : 100) : 100, lo = 999, hi = -1, sum = 0, cnt = 0;
    for (var i = iv == null ? 0 : iv; i <= (iv == null ? 31 : iv); i++) {
      var a = 0, c = 0;
      for (var q = 0; q < 64; q++) {
        var x = Math.floor((2 * b + i + q) * lv / 100);
        if ((k ? Math.floor((x + 5) * up / 100) : x + lv + 10) !== val) continue;
        lo = Math.min(lo, q * 4); hi = Math.max(hi, q < 63 ? q * 4 + 3 : 252); a += q * 4; c++;
      }
      if (c) { sum += a / c; cnt++; }
    }
    return cnt ? [lo, hi, sum / cnt] : null;
  }
  function boost() { var B = opt.boost || {}, x = B.item || ""; if (x === "brace" && gen === "9" || x === "power" && gen === "3") x = ""; return { item: x, rus: !!B.rus && gen !== "9" }; }
  function battles(k, need) {   // [battles, place] at the best place you can reach
    var x = null, B = boost(); ((gen === "9" ? SV : G.ev)[k] || []).forEach(function (y) { if (within(y[0])) x = y; });
    if (!x || need <= 0) return null;
    var per = ((x[2] || 1) + (B.item === "power" ? (+gen > 6 ? 8 : 4) : 0)) * (B.item === "brace" ? 2 : 1) * (B.rus ? 2 : 1);
    return [Math.ceil(need / per), x[1]];
  }
  function evNow(m, lv, r) {
    if (G.vg === 24) return "";
    var E = [], bad = [], n = 0;
    root.querySelectorAll("[data-st]").forEach(function (e) {
      var k = +e.dataset.st, v = +e.value, f = root.querySelector('[data-iv="' + k + '"]').value, iv = f === "" ? null : Math.max(0, Math.min(31, Math.round(+f)));
      if (!(v > 0)) return;
      n++; E[k] = evRange(m, lv, k, v, iv); if (!E[k]) bad.push(SN[k]);
    });
    if (!n) return "";
    var head = '<section class="bd-now"><h4>EVs it has now</h4>';
    if (bad.length) return head + '<p class="bd-warn">No EVs give that number for ' + bad.join(", ") + " at Lv. " + lv + " with a " + opt.nature + " nature. Check the level, the nature, the form" + (root.querySelector("[data-iv]") ? ", the IVs" : "") + " and the numbers.</p></section>";
    // a Pokémon has 510 at most, so the lowest totals of the others limit each stat
    var min = 0, lo = 0, hi = 0, mid = 0; E.forEach(function (x) { min += x[0]; });
    if (min > 510) return head + '<p class="bd-warn">These stats need more than 510 EVs in total, which isn\'t possible. Check the level, the nature and the numbers.</p></section>';
    E.forEach(function (x) { x[1] = Math.min(x[1], 510 - min + x[0]); x[2] = Math.min(x[2], x[1]); mid += x[2]; });
    if (mid > 510) E.forEach(function (x) { x[2] = x[0] + (x[2] - x[0]) * (510 - min) / (mid - min); });
    mid = 0; E.forEach(function (x) { lo += x[0]; hi += x[1]; x[2] = Math.round(x[2]); mid += x[2]; }); hi = Math.min(510, hi);
    var R = function (a, b) { return a === b ? "<strong>" + a + "</strong>" : "<strong>" + a + "–" + b + "</strong>"; }, about = function (x) { return x[1] - x[0] > 3 ? ' <span class="muted">(likely about ' + x[2] + ")</span>" : ""; };
    var full = n === 6, left = Math.max(0, 510 - mid), goal = {}, wide = 0, waste = 0, B = boost();
    if (r.moves.length) spread(r).forEach(function (x) { goal[x[0]] = x[1]; });
    E.forEach(function (x, k) { waste += Math.max(0, x[2] - (goal[k] || 0)); });
    function fight(k, need) { var b = battles(k, need); return need <= 0 ? "" : b ? '<br><span class="small">' + (gen === "9" ? "up to " : "about ") + b[0] + " battle" + (b[0] === 1 ? "" : "s") + ", " + esc(b[1]) + "</span>" : '<br><span class="small">no good place ' + (when() || "here") + "</span>"; }
    var rowsHtml = SN.map(function (s, k) {
      var x = E[k]; if (!x) return "<tr><td>" + s + '</td><td colspan="3" class="muted">Type its ' + s + " to see this.</td></tr>";
      if (m[4][0] === 1 && !k) return "<tr><td>" + s + '</td><td colspan="3" class="muted">Always 1 HP.</td></tr>';
      wide = Math.max(wide, x[1] - x[0]);
      var can = Math.min(252 - x[2], left), a = Math.max(0, Math.min(252 - x[1], 510 - hi)), z = Math.min(252 - x[0], 510 - lo), g = goal[k], need = g == null ? 0 : Math.max(0, g - x[2]);
      return "<tr><td>" + s + '</td><td data-h="Has now">' + R(x[0], x[1]) + about(x) + '</td><td data-h="Can still gain">' + (can > 0 ? (z - a > 3 ? "about " : "") + "<strong>" + can + "</strong>" + fight(k, can) : "Nothing more") + '</td><td data-h="Goal for this set">' +
        (g == null ? "–" : need < 4 ? g + ": done" + (x[1] - x[0] > 3 && g > x[0] ? ", probably" : "") : g + ": <strong>" + need + " more</strong>" + (need > left ? '<br><span class="small">only ' + left + " left in total</span>" : "") + fight(k, Math.min(need, left))) + "</td></tr>";
    }).join("");
    return head + "<p>" + (full ? "In total it has " + R(lo, hi) + " of 510" + (hi - lo > 3 ? ", likely about " + mid : "") + ", so it can still gain about <strong>" + left + "</strong>." : "Type all six stats to see its total.") + (r.moves.length && waste > 8 ? " About " + waste + " of them are in stats this set doesn't need" + (G.n === "Ruby, Sapphire" || G.n === "FireRed" ? "." : ": see how to undo EVs below.") : "") + "</p>" +
      '<div class="bd-help"><label>Held item <select data-boost="item"><option value="">None</option>' + (gen === "9" ? "" : '<option value="brace"' + (B.item === "brace" ? " selected" : "") + ">Macho Brace</option>") + (gen === "3" ? "" : '<option value="power"' + (B.item === "power" ? " selected" : "") + ">Power item of that stat</option>") + "</select></label>" + (gen === "9" ? "" : '<label><input type="checkbox" data-boost="rus"' + (B.rus ? " checked" : "") + "> Has or had Pokérus</label>") + "</div>" +
      '<div class="tablewrap"><table><tr><th>Stat</th><th>Has now</th><th>Can still gain</th><th>Goal for this set</th></tr>' + rowsHtml + "</table></div>" +
      '<p class="small muted">' + (wide > 3 ? "It's a range because IVs change stats too. " + (lv < 40 ? "At a low level the stats say little about EVs. " : "") + "Type its IVs above if you know them. Battles use the likely number. " : "") + "“Can still gain” is per stat; all of them share the total that's left." + (+gen < 5 ? " In this generation new EVs only show in the stats after a level-up or after taking it out of a PC box." : "") + "</p></section>";
  }
  function evGuide() {
    var I = ITEMS[G.n].map(function (x) { return "<li>" + x + "</li>"; }).join("");
    if (G.vg === 24) return '<details class="bd-evs"><summary>Raising stats in this game</summary><ul>' + I + "</ul></details>";
    return '<details class="bd-evs"><summary>EV training: best places and items</summary><p>Every Pokémon it defeats gives EVs. A stat uses up to 252 and a Pokémon 510 in total. At Lv. 100, 252 EVs add 63 points; at Lv. 50, about 32.</p>' +
      '<div class="tablewrap"><table><tr><th>Stat</th><th>Best place' + (when() ? " " + when() : "") + "</th></tr>" + SN.map(function (n, k) { return "<tr><td>" + n + "</td><td>" + spotHtml(k) + "</td></tr>"; }).join("") + "</table></div>" +
      "<p><strong>Items and tricks that speed it up</strong></p><ul>" + I + '</ul><p class="small muted">' + (gen === "9" ? "Places come from the game's spawn tables, which don't give exact rates." : "Places are worked out from encounter rates and EV yields: the most EVs of that stat per battle with few of the others. Percentages are how often you meet each one.") + "</p></details>";
  }
  var RED = "<strong>To undo EVs:</strong> Pomeg (HP), Kelpsy (Attack), Qualot (Defense), Hondew (Sp. Atk), Grepa (Sp. Def) and Tamato (Speed) Berries take 10 away.",
    RED4 = "<strong>To undo EVs:</strong> Pomeg (HP), Kelpsy (Attack), Qualot (Defense), Hondew (Sp. Atk), Grepa (Sp. Def) and Tamato (Speed) Berries. Above 110, the first one drops the stat to 100.",
    RUS = "<strong>Pokérus</strong> doubles all EVs. It's a very rare infection from wild battles that spreads through your party.",
    V9 = "<strong>Vitamins</strong> (HP Up, Protein, Iron, Calcium, Zinc, Carbos) give 10 EVs each but stop at 100 in a stat, so use up to ten, and use them first. ",
    PW = "Power Weight (HP), Bracer (Attack), Belt (Defense), Lens (Sp. Atk), Band (Sp. Def) or Anklet (Speed)",
    PI = "<strong>Power items</strong> add 4 EVs of their stat after every battle, whatever you defeat: " + PW + ". ",
    MW = "<strong>Macho Brace</strong> doubles EVs. ", WIN = MW + "Beat the whole Winstrate family in the house on Route 111.", COM = MW + "Show a male and a female Combee together to the boy in Pastoria City's middle house.",
    WNG = "<strong>Wings</strong> give 1 EV each, past 100 too. Step on the shadows on Driftveil Drawbridge or Marvelous Bridge.";
  var ITEMS = {
    "Emerald": [WIN, V9 + "Slateport market or Lilycove Department Store 3F, 9,800 each, or 1 BP each at the Battle Frontier.", RUS, RED],
    "Ruby, Sapphire": [WIN, V9 + "Slateport market or Lilycove Department Store 3F, 9,800 each.", RUS],
    "FireRed": [MW + "It's hidden in Viridian Gym, where Giovanni stood.", V9 + "Celadon Department Store 5F, 9,800 each.", RUS],
    "Platinum": [COM, PI + "Battle Frontier, 16 BP each.", V9 + "Veilstone Department Store, 9,800 each, or 1 BP each at the Battle Frontier.", RUS, RED4],
    "Diamond, Pearl": [COM, PI + "Battle Park, 16 BP each.", V9 + "Veilstone Department Store, 9,800 each, or 1 BP each at the Battle Park.", RUS, RED4],
    "Black 2, White 2": [MW + "Nimbasa City, in the eastern gate.", PI + "Battle Subway or Pokémon World Tournament, 16 BP each. The Plasma Frigate has a Power Belt and a Power Band lying around.", V9 + "Shopping Mall Nine on Route 9, 9,800 each.", WNG, RUS, RED],
    "Black, White": [MW + "Nimbasa City, in the eastern gate.", PI + "Battle Subway, 16 BP each.", V9 + "Shopping Mall Nine on Route 9, 9,800 each.", WNG, RUS, RED],
    "X, Y": ["<strong>Hordes</strong> give the EVs of all five Pokémon. Call one with Sweet Scent or Honey and hit them all with a move like Surf.", "<strong>Super Training</strong> on the lower screen gives EVs without battling.", MW + "Route 15.", PI + "Battle Maison, 16 BP each.", V9 + "Laverre City's Poké Mart, 9,800 each.", RUS, RED],
    "Ultra Sun, Ultra Moon": ["<strong>Power items</strong> add 8 EVs of their stat after every battle here: " + PW + ". Battle Royal Dome, 16 BP each.", "<strong>SOS battles:</strong> Pokémon that were called for help give double EVs. Use an Adrenaline Orb and leave the caller standing.", V9 + "Mount Hokulani's Pokémon Center, 10,000 each.", RUS, RED],
    "Sword, Shield": ["<strong>Vitamins</strong> give 10 EVs each with no limit of 100, so 26 fill a stat. Spend BP on them in Hammerlocke, or buy them from the Master Dojo's upgraded vending machine on the Isle of Armor: 10,000 each, or 25 for 125,000.", "<strong>Power items</strong> add 8 EVs of their stat after every battle: " + PW + ". Hammerlocke, 10 BP each.", MW + "Hammerlocke, 10 BP.", "<strong>Poké Jobs:</strong> send Pokémon to a seminar from any Pokémon Center's Rotomi. They gain EVs while you're away.", RUS, RED],
    "Scarlet, Violet": ["<strong>Power items</strong> add 8 EVs of their stat for each Pokémon you defeat: " + PW + ". Delibird Presents, 10,000 each.", "<strong>Vitamins</strong> give 10 EVs each with no limit of 100, so 26 fill a stat. Chansey Supply, 10,000 each, once you have 3 badges.", "<strong>Feathers</strong> give 1 EV each. <strong>Mochi</strong> (The Teal Mask) give 10, and a Fresh-Start Mochi resets them all.", "There's no Pokérus and no Macho Brace here.", RED],
    "Legends: Arceus": ["EVs do nothing in this game. Each stat has an <strong>effort level</strong> from 0 to 10 instead.", "Raise it with <strong>grit</strong> from your Satchel: Grit Dust up to level 3, Grit Gravel up to 6, Grit Pebbles up to 9 and Grit Rocks up to 10.", "You get grit by releasing Pokémon at the Pastures and from alpha Pokémon.", "Start with the stat it attacks with, then HP and Speed."]
  };
  // Scarlet and Violet: [badges, place, 0, who, lowest level], from the spawn tables in PKHeX
  var SV = [[[0, "South Province (Area One)", 0, "Lechonk, Happiny", 4], [2, "West Province (Area Two)", 0, "Chansey, Oinkologne", 22]],
    [[0, "South Province (Area Three)", 0, "Yungoos, Shinx", 12], [1, "East Province (Area One)", 0, "Gumshoos, Growlithe", 17]],
    [[0, "South Province (Area One)", 0, "Tarountula, Scatterbug", 4], [1, "Asado Desert", 0, "Orthworm, Hippopotas, Bronzor", 20]],
    [[0, "South Province (Area Four)", 0, "Houndour, Gastly, Psyduck", 16]],
    [[0, "South Province (Area One)", 0, "Hoppip", 4], [2, "West Province (Area Three)", 0, "Floette, Toedscool", 28]],
    [[0, "South Province (Area One)", 0, "Fletchling, Pawmi, Wingull, Buizel", 2], [1, "East Province (Area One)", 0, "Basculin, Cyclizar", 18]]];

  // ---------- one Pokémon ----------
  function inList(i) {
    if (G.learn[i] && minLevel(i) === Infinity) return false;
    return !!G.learn[i];
  }
  function showOne() {
    var out = $(".bd-out"), i = opt.mon[gen], m = D.mon[i];
    if (i == null || !m || !G.learn[i]) {
      out.innerHTML = '<p class="muted">' + (m ? esc(m[2]) + " isn't in " + G.n.replace(", ", " or ") + ". Pick another Pokémon or game." : "Type a name to start.") + "</p>"; fillAb(null); $(".bd-stats").hidden = true; return;
    }
    if (minLevel(i) === Infinity) { out.innerHTML = "<p>You can't have " + esc(m[2]) + " " + (when() || "with this starter") + ". Pick another Pokémon, or change your progress above.</p>"; fillAb(null); $(".bd-stats").hidden = true; return; }
    fillAb(m);
    var low = minLevel(i), lv = level($("#bd-level").value), base = stats(m, lv, opt.nature, 15, G.vg === 24), st = base.slice();
    $(".bd-stats").hidden = false;
    root.querySelectorAll("[data-st]").forEach(function (e) { var k = +e.dataset.st; e.placeholder = base[k]; if (+e.value > 0) st[k] = +e.value; });
    var ab = $("#bd-ab").value || m[5][0], r = best(G, i, lv, st, ab), n = natures(r), have = NAT[opt.nature], need = r.phys > 0.67 ? 1 : r.phys < 0.34 ? 3 : 0;
    var bad = need && have[0] !== have[1] && have[1] === need;
    out.innerHTML = (low > lv ? '<p class="bd-warn">' + esc(m[2]) + " can't be Lv. " + lv + (when() ? " " + when() : "") + ". The lowest you can have it at is <strong>Lv. " + low + "</strong>.</p>" : "") + '<div class="bd-head"><img src="' + SPR + m[0] + '.png" width="96" height="96" alt=""><div><h3>' + esc(m[2]) + "</h3><p>" + types(m[3]) + '</p><p class="muted small">' + SN.map(function (s, k) { return s + " " + st[k]; }).join(" · ") + "</p></div></div>" +
      evNow(m, lv, r) + (r.moves.length ? '<ol class="bd-moves">' + r.moves.map(function (x) { return moveHtml(G, r, x); }).join("") + "</ol>" : m[1] === 235 ? "<p>Smeargle only learns Sketch, which copies a move for good. It can have almost any set: see <a href=\"#gen" + gen + "/moves/catcher\">the catcher setups</a> for its best use.</p>" : "<p>No usable moves with these settings. Turn on more move sources.</p>") +
      (r.rest.length ? "<p><strong>Also good:</strong> " + r.rest.map(function (x) { var s = r.P[x.m][0]; return G.moves[x.m][0] + " (" + (s.href ? '<a href="#gen' + gen + "/moves/" + s.href + '">' + esc(s.text.split(":")[0]) + "</a>" : esc(s.text)) + ")"; }).join(", ") + ".</p>" : "") +
      (r.moves.length ? "<p><strong>Best natures for this set:</strong> " + n.join(" or ") + "." + (bad ? " Yours, " + opt.nature + ", lowers the " + SN[need] + " it attacks with." : "") + "</p>" + evHtml(r) : "") + evGuide();
    out.querySelectorAll("img").forEach(function (g) { g.addEventListener("error", function () { g.style.visibility = "hidden"; }); });
  }
  function level(v) { v = Math.round(+v); return v >= 1 && v <= 100 ? v : 50; }
  function fillAb(m) {
    var s = $("#bd-ab"), k = m ? m[11] : ""; if (s.dataset.k === k) return;
    s.dataset.k = k; s.closest("label").hidden = !m || !m[5].length || G.vg === 24;
    s.innerHTML = m ? m[5].map(function (a) { return '<option value="' + a + '">' + esc(D.abil[a]) + "</option>"; }).join("") : "";
  }
  function search() {
    var q = $("#bd-q"), box = $("#bd-hits"), f = fold(q.value), num = /^\d+$/.test(f) ? +f : 0, hitsList = [];
    if (f) D.mon.forEach(function (m, i) {
      if (!inList(i)) return;
      var n = fold(m[2]), p = n.indexOf(f);
      if (num ? m[1] === num : f.split(" ").every(function (w) { return n.indexOf(w) >= 0; })) hitsList.push([p === 0 ? 0 : 1, i]);
    });
    hitsList.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    box.innerHTML = hitsList.slice(0, 8).map(function (h, k) { var m = D.mon[h[1]]; return '<li role="option" id="bd-h' + k + '" data-i="' + h[1] + '" aria-selected="' + (k === 0) + '"><img src="' + SPR + m[0] + '.png" width="40" height="40" alt="" loading="lazy"><span>' + esc(m[2]) + '</span><span class="muted small">#' + String(m[1]).padStart(4, "0") + "</span></li>"; }).join("") ||
      (f ? '<li class="none">No match. ' + (cap() == null ? "It may not exist in this game." : "Maybe you can't have it " + when() + ".") + "</li>" : "");
    box.hidden = !f; q.setAttribute("aria-expanded", !box.hidden); q.setAttribute("aria-activedescendant", hitsList.length ? "bd-h0" : "");
  }
  function choose(i) {
    opt.mon[gen] = i; save(); $("#bd-q").value = D.mon[i][2]; $("#bd-hits").hidden = true; $("#bd-q").setAttribute("aria-expanded", false);
    root.querySelectorAll("[data-st],[data-iv]").forEach(function (e) { e.value = ""; });
    showOne();
  }

  function curGen() { return gen; } function curData() { return D; } function curRows() { return rows; }
  // ---------- team from the ticked slots ----------
  function ticked(gen_, D_, rows_) {   // also for the HM helpers in the Moves tab, which bring their own data
    var gen = gen_ || curGen(), D = D_ || curData(), rows = rows_ || curRows();
    var p; try { p = JSON.parse(localStorage.getItem("livingdex:gen" + gen)) || {}; } catch (e) { p = {}; }
    var seen = {}, out = [], by = {}, bySlug = {};
    D.mon.forEach(function (m, i) { bySlug[m[11]] = i; if (!(m[1] in by)) by[m[1]] = i; });
    rows.forEach(function (x) {
      if (!p[x[1]]) return;
      var r = x[0], f = r[7] && r[7].f, i = f && f in bySlug ? bySlug[f] : by[r[0]];
      if (i == null) return;
      // what is really in the box: "Male Gible" in the Garchomp slot is a Gible
      var j = i, s = i, box = " " + fold(r[3]) + " ";
      while (j >= 0) { if (box.indexOf(" " + fold(D.mon[j][2].replace(/ \(.*/, "").replace(/^(Alolan|Galarian|Hisuian|Paldean) /, "")) + " ") >= 0) s = j; j = D.mon[j][7]; }
      if (!seen[s]) { seen[s] = 1; out.push(s); }
    });
    return out;
  }
  function finals(i, lv) {   // final evolutions reachable at this level, with the steps
    var out = [];
    (function go(j, steps) {
      var next = []; D.mon.forEach(function (m, k) { if (m[7] === j && m[9] & 16 && G.learn[k]) next.push(k); });
      next = next.filter(function (k) { return evoLevel(k) <= lv && within(G.evo[k]); });
      if (!next.length) { if (G.learn[j]) out.push([j, steps]); return; }
      next.forEach(function (k) { go(k, steps.concat(k)); });
    })(i, []);
    return out;
  }
  // Pokémon the player doesn't want suggested: opt.ban[gen] = [slug]. A ban covers the rest of its line, but not sister evolutions.
  function lineOf(a, b) { while (b >= 0) { if (b === a) return true; b = D.mon[b][7]; } return false; }
  function bans() { var L = opt.ban[gen] || []; return D.mon.map(function (m, i) { return L.indexOf(m[11]) >= 0 ? i : -1; }).filter(function (i) { return i >= 0; }); }
  function banHtml() {
    var L = bans(); if (!L.length) return "";
    return '<div class="bd-bans" role="group" aria-label="Pokémon you don\'t want suggested"><span>Not suggested:</span>' + L.map(function (i) { return '<button type="button" data-unban="' + D.mon[i][11] + '" aria-label="Suggest ' + esc(D.mon[i][2]) + ' again" title="Suggest again">' + esc(D.mon[i][2]) + " ✕</button>"; }).join("") +
      (L.length > 1 ? '<button type="button" data-unban="">Allow all</button>' : "") + "</div>";
  }
  var NO = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><g fill="none" stroke="#e3202b" stroke-width="3"><circle cx="12" cy="12" r="9.5"/><path d="M5.3 5.3l13.4 13.4"/></g></svg>';
  function family(i) { while (D.mon[i][7] >= 0) i = D.mon[i][7]; return D.mon[i][1]; }
  function build() {
    var out = $(".bd-out"), lv = level($("#bd-tlevel").value), my = ++run, mine = opt.pool === "mine", box = mine ? ticked() : D.mon.map(function (m, i) { return i; }).filter(function (i) { return D.mon[i][9] & (opt.pool === "dex" ? 8 : 4) && G.learn[i]; });
    if (!box.length) { out.innerHTML = '<p>Nothing is ticked in this generation yet. Mark Pokémon as collected in the <a href="#gen' + gen + '/tracker">Tracker</a>, then come back.</p>'; return; }
    var cand = [], dup = {}, left = 0, no = bans();
    box.forEach(function (b) { if (!G.learn[b] || minLevel(b) > lv) { left++; return; } finals(b, lv).forEach(function (f) { var m = D.mon[f[0]]; if (dup[f[0]] || !opt.legends && m[9] & 3 || no.some(function (x) { return lineOf(x, f[0]) || lineOf(f[0], x); })) return; dup[f[0]] = 1; cand.push({ b: b, i: f[0], steps: f[1] }); }); });
    if (!cand.length) { out.innerHTML = banHtml() + "<p>None of " + (mine ? "your ticked" : "these") + " Pokémon can be used in " + G.n.replace(", ", " or ") + " at Lv. " + lv + (when() ? " " + when() : "") + (opt.legends ? "" : " without legendaries") + ". Try another game" + (opt.legends ? "" : ", or allow legendaries") + ".</p>"; return; }
    var k = 0, T = targets(G, lv), n = T.length;
    out.innerHTML = '<p class="muted" role="status">Comparing ' + cand.length + " Pokémon…</p>";
    (function step() {
      if (my !== run) return;
      for (var end = Date.now() + 40; k < cand.length && Date.now() < end; k++) rate(cand[k]);
      if (k < cand.length) return setTimeout(step, 0);
      finish();
    })();
    function rate(c, taken) {
      var m = D.mon[c.i], s0 = stats(m, lv, "Hardy", 15, G.vg === 24), bestR = null;
      (G.vg === 24 ? [""] : m[5].slice(0, 2)).forEach(function (a) { var r = best(G, c.i, lv, s0, a, taken); if (!bestR || r.v > bestR.v) { bestR = r; c.ab = a; } });
      var idle = { truant: 0.5, "slow-start": 0.6, defeatist: 0.85 }[c.ab] || 1;   // Abilities that waste turns or cut its attack
      c.r = bestR; c.f = new Float32Array(n);
      for (var j = 0; j < n; j++) {
        var t = T[j], sp = t.s[3] > t.s[1], hit = 0;
        t.y.forEach(function (y) { var e = 1; m[3].forEach(function (z) { e *= +D.chart[y][z] / 2; }); if (y === 4 && c.ab === "levitate") e = 0; if (e > hit) hit = e; });
        var inc = Math.min(1, (((2 * lv / 5 + 2) * 80 * (sp ? t.s[3] : t.s[1]) / (sp ? s0[4] : s0[2]) / 50 + 2) * 1.5 * hit) / s0[0]);
        c.f[j] = idle * Math.pow(bestR.cover[j], 0.65) * (0.5 + 0.5 * (1 - inc)) * (s0[5] > t.s[5] ? 1.06 : 1);
      }
    }
    function teamV(team) {
      var s = 0;
      for (var j = 0; j < n; j++) {
        var a = 0, b = 0, c = 0;
        for (var q = 0; q < team.length; q++) { var x = team[q].f[j]; if (x > a) { c = b; b = a; a = x; } else if (x > b) { c = b; b = x; } else if (x > c) c = x; }
        s += 0.55 * a + 0.3 * b + 0.15 * c;
      }
      return s / n;
    }
    function finish() {
      var fam = function (c) { return family(c.i); }, team = [], v = 0, size = 6;
      function free(c, skip) { return !team.some(function (t, q) { return q !== skip && fam(t) === fam(c); }); }
      while (team.length < size) {
        var bv = -1, bc = null;
        cand.forEach(function (c) { if (free(c)) { var x = teamV(team.concat(c)); if (x > bv) { bv = x; bc = c; } } });
        if (!bc) break; team.push(bc); v = bv;
      }
      for (var go = true, turns = 0; go && turns < 5; turns++) {
        go = false;
        for (var q = 0; q < team.length; q++) cand.forEach(function (c) { if (team.indexOf(c) >= 0 || !free(c, q)) return; var t2 = team.slice(); t2[q] = c; var x = teamV(t2); if (x > v + 1e-5) { team = t2; v = x; go = true; } });
      }
      // one-of-a-kind TMs and tutors go to a single team member
      var taken = {}, shared = false;
      team.sort(function (a, b) { return b.r.v - a.r.v; }).forEach(function (c) {
        if (Object.keys(taken).length) rate(c, taken);
        c.r.moves.forEach(function (x) { var s = c.r.P[x.m][0]; if (s.one) { taken[s.one] = 1; shared = true; } });
      });
      var hit = {}; team.forEach(function (c) { c.r.dmg.forEach(function (d) { strong(d.t).forEach(function (b) { hit[b] = 1; }); }); });
      var miss = D.types.filter(function (t, b) { return !hit[b] && (b < 17 || +gen > 5); });
      out.innerHTML = banHtml() + "<p>From " + (mine ? box.length + " collected Pokémon" : opt.pool === "dex" ? "every Pokémon in this site's tracker" : "every Pokémon you can get in Gen " + gen) + ", for " + (goal() === "comp" ? "competitive battles" : "the story and the Elite Four") + " at Lv. " + lv + (when() ? ", " + when() : "") + ". " + (left && mine ? "Left out: " + left + " you can't have at that level" + (when() ? " or that early" : "") + " in this game. " : "") + (miss.length ? "No strong attack against " + miss.join(", ") + "." : "Together they have a strong attack against every type.") + (shared ? " Each one-of-a-kind TM or tutor is used only once." : "") + "</p>" +
        '<div class="bd-team">' + team.map(function (c) {
          var m = D.mon[c.i], b = D.mon[c.b];
          return '<section class="bd-card"><button type="button" class="bd-no" data-ban="' + m[11] + '" aria-label="Don\'t suggest ' + esc(m[2]) + '" title="Don\'t suggest ' + esc(m[2]) + '">' + NO + '</button><div class="bd-head"><img src="' + SPR + m[0] + '.png" width="96" height="96" alt=""><div><h3>' + esc(m[2]) + "</h3><p>" + types(m[3]) + "</p>" + (c.steps.length ? '<p class="small">' + (mine ? "In your box: " : "Start with: ") + "<strong>" + esc(b[2]) + "</strong>. To evolve it: " + c.steps.map(function (s) { return esc(D.mon[s][8] || "see Bulbapedia"); }).join(", then ") + ".</p>" : "") +
            '<p class="small">Nature: ' + natures(c.r).join(" or ") + (c.ab && m[5].length > 1 ? " · Ability: " + esc(D.abil[c.ab]) : "") + "</p>" + (G.vg === 24 ? "" : '<p class="small">EVs: ' + spreadText(c.r) + "</p>") + "</div></div>" +
            '<ol class="bd-moves">' + c.r.moves.map(function (x) { return moveHtml(G, c.r, x); }).join("") + '</ol><p><button type="button" class="bd-open" data-i="' + c.i + '">Open in the builder</button></p></section>';
        }).join("") + "</div>" + (team.length < 6 ? "<p>That's everyone you can use so far. Tick more Pokémon for a full team, or change your level and progress.</p>" : "") + evGuide();
      out.querySelectorAll("img").forEach(function (g) { g.addEventListener("error", function () { g.style.visibility = "hidden"; }); });
    }
  }

  // ---------- page ----------
  function seg(name, list, val) {
    return '<div class="bd-seg" role="group" aria-label="' + name + '">' + list.map(function (x) { return '<button type="button" data-set="' + name + '" data-v="' + x[0] + '" aria-pressed="' + (x[0] === val) + '">' + x[1] + "</button>"; }).join("") + "</div>";
  }
  function progHtml() {
    var B = G.badges, c = cap(), pick = starts(), what = gen === "7" ? "Trials cleared" : G.vg === 24 ? "Nobles calmed" : "Badges you have", L = [["", "No limit"], [0, "None"]];
    B.forEach(function (b, k) { L.push([k + 1, b === String(k + 1) ? b : (k + 1) + " " + b]); });
    L.push([B.length + 1, G.vg === 24 ? "Finished" : "League beaten"]);
    return "<fieldset><legend>" + what + '</legend><div class="bd-seg bd-badges" role="group" aria-label="' + what + '">' + L.map(function (x) {
      var on = c == null ? x[0] === "" : x[0] !== "" && (x[0] === 0 ? c === 0 : x[0] <= c);
      return '<button type="button" data-badge="' + x[0] + '" aria-pressed="' + on + '">' + x[1] + "</button>";
    }).join("") + '</div><p class="small muted bd-hint">' + (c == null ? "Pick how far you are to see only Pokémon and moves you can get by then." : c > B.length ? "Everything this game has." : "Only what you can get " + when() + (c < B.length ? ", up to the next one" : "") + "." + (gen === "9" ? " Paldea is open from the start, so this goes by the level you can catch with those badges." : "")) + "</p></fieldset>" +
      (opt.mode === "one" ? [] : G.start).map(function (S, k) {
        return "<fieldset><legend>" + (k ? "Second starter (Kanto)" : "Your starter") + '</legend><div class="bd-seg" role="group">' + [["", "Any"]].concat(S.map(function (i) { return [i, D.mon[i][2]]; })).map(function (x) {
          return '<button type="button" data-start="' + x[0] + '" data-k="' + k + '" aria-pressed="' + (String(pick[k] == null ? "" : pick[k]) === String(x[0])) + '">' + x[1] + "</button>";
        }).join("") + "</div></fieldset>";
      }).join("");
  }
  function page() {
    var one = opt.mode === "one", m = D.mon[opt.mon[gen]];
    var S = [["level", "Level-up"], ["pre", "Delaying evolution"], ["tm", "TMs you can buy or get again, and HMs"], ["once", "One-of-a-kind TMs" + (+gen < 5 ? " (they break after one use)" : "")], ["tutor", "Move tutors"], ["egg", "Egg Moves (breeding)"]];
    if (G.vg === 24) S = [S[0], S[1], S[4]]; if (gen === "9") S = [S[0], S[1], ["tm", "TMs"], S[5]];
    if (cap() == null) S.push(["late", gen === "9" ? "Places that need Area Zero or The Indigo Disk" : "Places that open after the League"]);
    root.innerHTML = '<h2>Pokémon builder</h2><p>Get a good set of moves for one Pokémon, or let it build a team from the Pokémon you\'ve ticked as collected.</p>' + seg("mode", [["one", "One Pokémon"], ["team", "Auto build a team"]], opt.mode) +
      '<div class="bd-form">' + (D.games.length > 1 ? '<label>Game<select id="bd-game">' + D.games.map(function (g, i) { return '<option value="' + i + '"' + (g === G ? " selected" : "") + ">" + g.n + "</option>"; }).join("") + "</select></label>" : "") +
      (one ? '<label class="bd-name">Pokémon<input id="bd-q" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="bd-hits" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Name or Dex number" value="' + (m ? esc(m[2]) : "") + '"><ul id="bd-hits" role="listbox" hidden></ul></label>' +
        '<label>Level<input id="bd-level" type="number" inputmode="numeric" min="1" max="100" value="' + opt.level + '"></label>' +
        (G.vg === 0 ? "" : '<label>Nature<select id="bd-nature">' + Object.keys(NAT).sort().map(function (n) { var x = NAT[n]; return '<option value="' + n + '"' + (n === opt.nature ? " selected" : "") + ">" + n + (x[0] === x[1] ? "" : " (+" + SN[x[0]] + ", −" + SN[x[1]] + ")") + "</option>"; }).join("") + "</select></label>") + '<label hidden>Ability<select id="bd-ab"></select></label>'
        : '<label>Team level<input id="bd-tlevel" type="number" inputmode="numeric" min="1" max="100" value="' + opt.tlevel + '"></label><label class="bd-check"><input type="checkbox" id="bd-leg"' + (opt.legends ? " checked" : "") + "> Allow legendary and mythical Pokémon</label>") + "</div>" +
      (one ? "" : "<fieldset><legend>Pick from</legend>" + seg("pool", [["mine", "Pokémon I've collected"], ["got", "All obtainable in Gen " + gen], ["dex", "This site's tracker"]], opt.pool) + "</fieldset>" +
      "<fieldset><legend>Good for</legend>" + seg("goal", [["story", "Story and Elite Four"], ["comp", "Competitive"]], opt.goal) + "</fieldset>") +
      progHtml() + '<label class="bd-check"><input type="checkbox" id="bd-sure"' + (opt.sure ? " checked" : "") + "> Prefer moves with 100% accuracy or that never miss</label>" +
      '<fieldset><legend>Moves may come from</legend><div class="bd-srcs">' + S.map(function (s) { return '<label class="bd-check"><input type="checkbox" data-src="' + s[0] + '"' + (src(s[0]) ? " checked" : "") + "> " + s[1] + "</label>"; }).join("") + "</div></fieldset>" +
      (one ? '<details class="bd-stats" hidden><summary>Enter its exact stats (optional)</summary><p class="small muted">Copy them from its summary screen. Empty boxes use the average for its level and nature.' + (G.vg === 24 ? "" : " With them it also shows the EVs it already has, so check that its level and nature are right.") + '</p><div class="bd-form">' + SN.map(function (s, k) { return "<label>" + s + '<input type="number" inputmode="numeric" min="1" max="999" data-st="' + k + '"></label>'; }).join("") + "</div>" + (G.vg === 24 ? "" : '<p class="small muted">Its IVs, 0 to 31, if you know them. They make the EV count much more precise.' + (+gen > 6 ? " A Hyper Trained stat counts as 31." : "") + '</p><div class="bd-form">' + SN.map(function (s, k) { return "<label>" + s + ' IV<input type="number" inputmode="numeric" min="0" max="31" data-iv="' + k + '"></label>'; }).join("") + "</div>") + "</details>" : "") +
      '<div class="bd-out" aria-live="polite"></div><details class="bd-how"><summary>How it chooses</summary><p>It tries every move the Pokémon can have on the likely opponents of that game at the same level, using the damage formula, its stats, types and Ability. Moves that miss, recoil, recharge or lower your stats count for less. Story sets favor steady damage; competitive sets give more room to setup, healing, status and entry hazards. The progress filter follows the usual story order for places, field moves, rods, evolution items, TMs and tutors, and assumes you can trade. Held items and EVs aren\'t counted in the damage, so treat the result as a strong starting point.</p><p class="small">Learnsets, stats and move data: PokéAPI. Legends: Arceus move data: Serebii. Scarlet, Violet and Legends: Arceus wild Pokémon: PKHeX. TM and tutor places: see the Moves tab.</p></details>';
    if (one) showOne(); else build();
  }
  function wire() {
    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-set]"), h = e.target.closest("#bd-hits [data-i]"), o = e.target.closest(".bd-open");
      if (b) { opt[b.dataset.set] = b.dataset.v; save(); page(); var again = root.querySelector('[data-set="' + b.dataset.set + '"][data-v="' + b.dataset.v + '"]'); if (again) again.focus({ preventScroll: true }); }
      var g = e.target.closest("[data-badge]"), st = e.target.closest("[data-start]"), q;
      if (g) { q = '[data-badge="' + g.dataset.badge + '"]'; opt.badges[key()] = g.dataset.badge; }
      if (st) { q = '[data-start="' + st.dataset.start + '"][data-k="' + st.dataset.k + '"]'; (opt.start[key()] = opt.start[key()] || [])[+st.dataset.k] = st.dataset.start; }
      if (q) { save(); page(); $(q).focus({ preventScroll: true }); }
      var no = e.target.closest("[data-ban]"), yes = e.target.closest("[data-unban]"), L = opt.ban[gen] = opt.ban[gen] || [];
      if (no) { if (L.indexOf(no.dataset.ban) < 0) L.push(no.dataset.ban); save(); build(); }
      if (yes) { opt.ban[gen] = yes.dataset.unban ? L.filter(function (x) { return x !== yes.dataset.unban; }) : []; save(); build(); }
      if (h) choose(+h.dataset.i);
      if (o) { opt.mode = "one"; opt.level = opt.tlevel; opt.mon[gen] = +o.dataset.i; save(); page(); root.scrollIntoView(); window.scrollBy(0, -140); }
    });
    root.addEventListener("input", function (e) {
      var t = e.target;
      if (t.id === "bd-q") search();
      if (t.dataset.st || t.dataset.iv) showOne();
      if (t.id === "bd-level") { opt.level = level(t.value); save(); showOne(); }
      if (t.id === "bd-tlevel") { opt.tlevel = level(t.value); save(); build(); }
    });
    root.addEventListener("change", function (e) {
      var t = e.target;
      if (t.id === "bd-game") { opt.game[gen] = +t.value; G = D.games[+t.value]; save(); page(); }
      if (t.id === "bd-nature") { opt.nature = t.value; save(); showOne(); }
      if (t.id === "bd-ab") showOne();
      if (t.dataset.boost) { (opt.boost = opt.boost || {})[t.dataset.boost] = t.type === "checkbox" ? t.checked : t.value; save(); showOne(); var bt = root.querySelector('[data-boost="' + t.dataset.boost + '"]'); if (bt) bt.focus({ preventScroll: true }); }
      if (t.id === "bd-sure") { opt.sure = t.checked; save(); if (opt.mode === "one") showOne(); else build(); }
      if (t.id === "bd-leg") { opt.legends = t.checked; save(); build(); }
      if (t.dataset.src === "late") { (opt.late = opt.late || {})[goal()] = t.checked; save(); if (opt.mode === "one") showOne(); else build(); }
      else if (t.dataset.src) { (opt.src[gen] = opt.src[gen] || {})[t.dataset.src] = t.checked; save(); if (opt.mode === "one") showOne(); else build(); }
    });
    root.addEventListener("keydown", function (e) {
      if (e.target.id !== "bd-q") return;
      var L = [].slice.call(root.querySelectorAll("#bd-hits [data-i]")), k = L.findIndex(function (x) { return x.getAttribute("aria-selected") === "true"; });
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault(); if (!L.length) return;
        if (k >= 0) L[k].setAttribute("aria-selected", false);
        k = (k + (e.key === "ArrowDown" ? 1 : -1) + L.length) % L.length; L[k].setAttribute("aria-selected", true); e.target.setAttribute("aria-activedescendant", L[k].id);
      }
      if (e.key === "Enter" && L[k]) { e.preventDefault(); choose(+L[k].dataset.i); }
      if (e.key === "Escape") { $("#bd-hits").hidden = true; e.target.setAttribute("aria-expanded", false); }
    });
    root.addEventListener("focusin", function (e) { if (e.target.id === "bd-q") e.target.select(); });
    document.addEventListener("click", function (e) { var h = $("#bd-hits"); if (h && !e.target.closest(".bd-name")) h.hidden = true; });
  }
  window.Builder = {
    learn: learn, stats: stats, natures: Object.keys(NAT),   // used by battle.js
    sources: function (gn, g) { var was = gen; gen = String(gn); try { return sources(g); } finally { gen = was; } },
    abil: function (g, mv, a, own) { var was = gen; gen = String(g); try { return abil(mv, a, own); } finally { gen = was; } },
    ticked: ticked,
    data: function (g, cb) {   // one generation's data, loaded once
      function get() { return window.BUILD && window.BUILD[g]; }
      if (get()) return cb(get());
      var s = document.createElement("script"); s.src = "builder-gen" + g + ".js" + VER; s.onload = function () { cb(get()); }; s.onerror = function () { s.remove(); cb(null); }; document.head.appendChild(s);
    },
    render: function (el, g, r) {
      rows = r;
      if (!root) { root = el; wire(); }
      if (gen === g && D) { if (opt.mode === "team") build(); return; }   // same generation: keep the form, refresh the team (ticks may have changed)
      gen = g; D = null; run++;
      root.innerHTML = "<h2>Pokémon builder</h2><p class=\"muted\">Loading…</p>";
      function ready() { if (gen !== g) return; D = window.BUILD[g]; G = D.games[opt.game[g] || 0] || D.games[0]; page(); }
      if (window.BUILD && window.BUILD[g]) return ready();
      var s = document.createElement("script"); s.src = "builder-gen" + g + ".js" + VER;
      s.onload = ready; s.onerror = function () { s.remove(); if (gen === g) { gen = ""; root.innerHTML = "<h2>Pokémon builder</h2><p>The builder couldn't load. Check your connection and reload the page.</p>"; } };
      document.head.appendChild(s);
    }
  };
})();
