/* The team overlay (bottom right, every page): your six Pokémon and their moves per generation, saved in localStorage["livingdex:team"],
   and who to use against each of a trainer's Pokémon. Shows up in the trainer pop-ups (popup(), called by openTeam() in walkthrough.js),
   in the walkthrough's boss tables ([data-boss]) and for any trainer or Pokémon typed into the overlay's search.
   Data: builder-gen{N}.js (stats, types, moves) and trainers-gen{3,4,5}.js (tools/battle/make.py). */
(function () {
  "use strict";
  var KEY = "livingdex:team", VER = "?v=2", HAS = { 3: 1, 4: 1, 5: 1 };   // raise VER when the trainer data changes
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
    if (A.a === "truant") ab.acc *= 0.5;   // moves every other turn
    if (FIXED[m[0]]) return { d: FIXED[m[0]] / B.s[0], a: ab.acc, flat: 1 };
    if (k === "level") return { d: A.l / B.s[0], a: ab.acc, flat: 1 };
    var w = B.w / 10, q = A.s[5] / B.s[5], h = A.w / B.w;
    if (k === "weight") p = w < 10 ? 20 : w < 25 ? 40 : w < 50 ? 60 : w < 100 ? 80 : w < 200 ? 100 : 120;
    if (k === "slow") p = Math.min(150, 25 * B.s[5] / A.s[5] + 1);
    if (k === "fast") p = q >= 4 ? 150 : q >= 3 ? 120 : q >= 2 ? 80 : q >= 1 ? 60 : 40;
    if (k === "heavy") p = h >= 5 ? 120 : h >= 4 ? 100 : h >= 3 ? 80 : h >= 2 ? 60 : 40;
    if (k === "best") c = A.s[1] > A.s[3] ? 0 : 1;
    if (m[6] > 1.45 && m[0] !== "Fury Cutter") p *= m[6];   // hits several times, or is sure to be a critical hit
    if (A.a === "slow-start" && !c) p /= 2;
    var x = A.s[k === "press" ? 2 : c ? 3 : 1], y = B.s[k === "def" || !c ? 2 : 4];
    if (k === "foul") x = B.s[1];
    if (!c && b === "intimidate" && k !== "foul") x /= 1.5;
    if (g < 5 && (m[0] === "Explosion" || m[0] === "Self-Destruct")) y /= 2;
    if (b === "fur-coat" && !c && !breaks) y *= 2;
    var stab = A.y.indexOf(t) >= 0 ? A.a === "adaptability" ? 2 : 1.5 : A.a === "protean" || A.a === "libero" ? 1.5 : 1;
    return { d: ((2 * A.l / 5 + 2) * p * ab.x * x / y / 50 + 2) * stab * e * 0.925 / B.s[0], a: ab.acc };
  }
  function hit(foe, me) {   // share of my HP its best attack takes off per turn
    var h = 0; foe.m.forEach(function (m) {
      var r = damage(foe, m, me), n = m[10] || ""; if (r && !/faints$/.test(n)) h = Math.max(h, r.d * r.a * (/^(Charges|Takes two|Skips the next)/.test(n) ? 0.5 : 1));
    });
    return Math.min(1.2, h);
  }
  function plan(me, foe) {   // my best move against it, and what that costs me
    var hurt = hit(foe, me);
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
      if (!top || v < top.v) top = { me: me, mv: m, d: r.d * r.a * (n > 1.99 && /^(Charges|Takes two turns)/.test(note) ? 0.5 : 1), lo: lo, hi: hi, took: took, first: first, v: v, boom: late > 0 };
    });
    return top;
  }
  function fighter(x) {   // a team entry {i: slug, l: level, a: ability index, v: [moves]} ready to fight
    var g = G(), i = idx(x.i); if (i == null) return null; var m = D.mon[i];
    return { n: m[2], id: m[0], y: m[3], w: m[6], a: m[5][x.a || 0] || m[5][0] || "", l: x.l, s: window.Builder.stats(m, x.l, "Hardy", 15, g.vg === 24), m: x.v.map(function (n) { return n && mv(g, n); }).filter(Boolean), e: x };
  }
  function mine() { return T().m.filter(Boolean).map(fighter).filter(function (x) { return x && x.m.length; }); }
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
    var P = t[3].map(function (p, k) { return foe(g, byId(p[0]), lv[k], p[1], p[2], p[3], p[4] && p[4].map(function (n) { return X.moves[n]; })); });
    P.shop = shop(name, t[4]); P.badges = t[4]; P.game = name; return P;
  }
  function strong(f) {   // types its attacks hit for double damage
    var has = {}; f.m.forEach(function (m) { if (m[2] !== 2 && !FIXED[m[0]] && m[8] !== "level" && (m[6] || POWER[m[0]])) has[window.Builder.abil(gen, m, f.a, f.y).t] = 1; });
    return D.types.filter(function (_, b) { return (b < 17 || +gen > 5) && Object.keys(has).some(function (t) { return D.chart[t][b] === "4"; }); });
  }
  function word(r) {
    var hits = r.boom && r.hi === 1 ? "1 hit, but it faints" : (r.lo === r.hi ? r.lo : r.lo + "–" + r.hi) + (r.hi === 1 ? " hit" : " hits"), t = Math.round(r.took * 20) * 5;
    return hits + (t >= 100 ? ", but it may faint" : t > 0 ? ", loses " + t + "% HP" : ", takes no damage");
  }
  function pickRow(r, k) { return '<p class="bt-pick' + (k ? " alt" : "") + '"><img src="' + SPR + r.me.id + '.png" alt="" width="28" height="28"><span><b>' + esc(r.me.n) + "</b> " + (k ? "" : "use ") + '<b class="bt-mv">' + esc(r.mv[0]) + "</b> <small>" + word(r) + "</small></span></p>"; }
  function pickHtml(f, short) {
    var L = mine().map(function (me) { return plan(me, f); }).filter(Boolean).sort(function (a, b) { return a.v - b.v; });
    if (!L.length) return '<p class="bt-none">None of your moves work well on it.</p>';
    return L.slice(0, short ? 1 : 2).map(pickRow).join("");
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
    var have = mine().length, el = shown.el, F = have ? battle(shown.party, false) : null;
    el.querySelectorAll("ul > li").forEach(function (li, k) {
      var f = shown.party[k], b = li.querySelector(".bt"); if (!f) return;
      if (!b) { b = document.createElement("div"); b.className = "bt"; li.querySelector("div").appendChild(b); }
      var S = strong(f);
      b.innerHTML = '<p class="wm-weak"><span>' + (S.length ? "Strong against </span>" + S.map(function (t) { return '<i class="ty ty-' + t.toLowerCase() + '">' + t + "</i>"; }).join(" ") : "Strong against nothing</span>") + '</p><p class="bt-know">Knows: ' + f.names.map(esc).join(", ") + "</p>" + (!have ? "" : F.lost ? pickHtml(f) : stepHtml(F, k));
    });
    var n = el.querySelector(".bt-note"); if (!n) { n = document.createElement("p"); n.className = "bt-note"; el.appendChild(n); }
    var fx = el.querySelector(".bt-fix"); if (fx) fx.remove();
    if (F && hard(F)) advise(el, shown.party, false, F);
    n.innerHTML = have ? (F.lost ? lostText(F) + " " : F.items.length ? "Healing items to use: " + say(F.items) + ". " : "") + "Follows the whole battle in this order, from full HP. Estimates for average IVs, no EVs and a neutral Nature." : '<button type="button" class="way-btn" data-bt="open">Add your team</button> to see who to use.';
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
          if (!k) c.textContent = "From your team"; else if (!c.firstChild) c.innerHTML = '<p class="bt-none">Working it out…</p>';
        });
      });
      bosses(root, X);
    }); });
  }

  // ---------- a whole battle, turn by turn ----------
  // Healing items on sale by then, by badges: [name, HP it restores (Revive: half), price, badges]. Read from the games' shop lists; the
  // six stock levels of Platinum and Black 2 open at 0, 1, 3, 5, 7 and 8 badges, Hoenn's and Kanto's shops with the towns they are in.
  function stock(sup, hyp, max, rev) { return [["Potion", 20, 300, 0], ["Super Potion", 50, 700, sup], ["Hyper Potion", 200, 1200, hyp], ["Max Potion", 9999, 2500, max], ["Revive", 0, 1500, rev]]; }
  var SHOPS = { "Emerald": stock(0, 5, 5, 3), "Ruby, Sapphire": stock(0, 5, 5, 3), "FireRed": stock(1, 4, 8, 3), "Platinum": stock(1, 5, 7, 3), "Black 2, White 2": stock(1, 3, 7, 3) };
  function shop(name, badges) { return badges >= 0 && SHOPS[name] ? SHOPS[name].filter(function (x) { return x[3] <= badges; }) : []; }
  function worth(x) { return 1 + x[2] / 3000; }   // what using one item counts for: fewer items first, then cheaper ones
  function heals(S, need) { var h = S.filter(function (x) { return x[1]; }); return h.filter(function (x) { return x[1] >= need; })[0] || h[h.length - 1]; }
  // Healing one Pokémon up after the battle: [items]. A bit more than the average loss, for high damage rolls. null if the shops can't.
  function refill(me, hp, S) {
    var max = me.s[0], gone = (1 - hp) * max, o = [], x;
    if (gone < 1) return o;
    if (hp <= 0) { x = S.filter(function (y) { return !y[1]; })[0]; if (!x) return null; o.push(x); gone = max - Math.floor(max / 2); } else gone = Math.min(max, gone * 1.1);
    while (gone > 0.5 && o.length < 9) { x = heals(S, gone); if (!x) return null; o.push(x); gone -= x[1]; }
    return o;
  }
  // Looks for the cheapest way to win from full HP: who fights, for how long, when to switch, heal or revive. Damage adds up, a switch or an item in
  // the middle of a fight gives the opponent a free hit, and after a knockout (either side) the next Pokémon comes in for free. Beam search over turns.
  // after: healed with items afterwards too (the League), so what's left counts. Returns {steps: [[event]] per opponent, hp, items, lost}.
  function battle(P, after, who, wide) {
    var team = who || mine(), far = 0, S = P.shop || [], n = team.length, K = P.length;
    var best = null, A = P.map(function (f) { return team.map(function (me) { return plan(me, f); }); }), H = P.map(function (f) { return team.map(function (me) { return hit(f, me); }); });
    var revive = S.filter(function (x) { return !x[1]; })[0], beam = [{ hp: team.map(function () { return 1; }), at: -1, k: 0, left: 1, cost: 0, log: null, used: 0 }];
    function step(s, o) {   // under 5% HP counts as fainted: one high damage roll would do it
       return { hp: o.hp || s.hp, at: o.at == null ? s.at : o.at, k: o.k == null ? s.k : o.k, left: o.left == null ? s.left : o.left, cost: s.cost + 0.02 + (o.cost || 0), used: s.used + (o.used || 0), log: o.ev ? { p: s.log, e: o.ev } : s.log }; }
    function put(hp, i, v) { var h = hp.slice(); h[i] = v < 0.05 ? 0 : v; return h; }
    function end(s) {
      var c = 0; s.hp.forEach(function (h, i) {
        if (after) { var r = refill(team[i], h, S); c += r ? r.reduce(function (a, x) { return a + worth(x); }, 0) : 3; } else c += h <= 0 ? 1.4 : (1 - h) * 0.3;
      });
      if (!best || s.cost + c < best.total) { best = s; best.total = s.cost + c; }
    }
    function guess(s) { var g = s.cost + (K - s.k - 1 + s.left) * 1.4; s.hp.forEach(function (h) { g += h <= 0 ? 1.7 : (1 - h) * 1.1; }); return g; }
    for (var turn = 0; turn < 70 && beam.length; turn++) {
      var next = [];
      beam.forEach(function (s) {
        var k = s.k, i, h;
        if (s.at < 0) {   // free choice: the start, or after a knockout
          for (i = 0; i < n; i++) if (s.hp[i] > 0 && (A[k][i] || revive || s.left < 1)) next.push(step(s, { at: i, cost: -0.02 }));
          return;
        }
        var a = s.at, r = A[k][a], hurt = H[k][a];
        if (r) {   // attack once
          var left = s.left - r.d * (r.lo === 1 && r.hi === 1 && r.d > 0.9 ? 1.1 : 1), won = left <= 0.02;
          h = s.hp[a] - (won && r.first ? 0 : hurt);
          if (h < 0.05 && won && !r.first) { left = s.left; won = false; }   // it goes down before it can finish the job
          if (r.boom) h = 0;
          var hp = put(s.hp, a, h), dead = hp[a] <= 0;
          next.push(step(s, { hp: hp, left: won ? 1 : left, k: won ? k + 1 : k, at: won || dead ? -1 : a, ev: { k: k, t: "hit", i: a, r: r, from: s.hp[a], to: hp[a], won: won } }));
        }
        for (i = 0; i < n; i++) if (i !== a && s.hp[i] > 0 && A[k][i]) {   // switch: the one coming in takes the hit
          h = put(s.hp, i, s.hp[i] - H[k][i]); if (h[i] > 0) next.push(step(s, { hp: h, at: i, cost: 0.05, ev: { k: k, t: "swap", i: i, from: s.hp[i], to: h[i] } }));
        }
        if (s.used < 12) for (i = 0; i < n; i++) {   // an item, on anyone: the one in battle takes the hit
          var x, v;
          if (s.hp[i] <= 0) { if (!revive) continue; x = revive; v = 0.5; } else { if (s.hp[i] > 0.75) continue; x = heals(S, (1 - s.hp[i]) * team[i].s[0]); if (!x) continue; v = Math.min(1, s.hp[i] + x[1] / team[i].s[0]); }
          h = put(s.hp, i, v); var before = h[a]; h[a] = h[a] - hurt < 0.05 ? 0 : h[a] - hurt;
          if (i === a && h[a] <= s.hp[a]) continue;   // it would hit harder than the item heals
          next.push(step(s, { hp: h, at: h[a] <= 0 ? -1 : a, used: 1, cost: worth(x), ev: { k: k, t: "item", i: i, x: x[0], a: a, was: s.hp[i], got: v, from: before, to: h[a] } }));
        }
      });
      var seen = {}; beam = [];
      next.forEach(function (s) { if (s.k >= K) end(s); else { s.g = guess(s); far = Math.max(far, s.k + 1 - s.left); } });
      next.filter(function (s) { return s.k < K && s.hp.some(function (h) { return h > 0; }) && (!best || s.cost < best.total); }).sort(function (x, y) { return x.g - y.g; }).some(function (s) {
        var key = s.k + "," + s.at + "," + Math.round(s.left * 12) + "," + s.hp.map(function (h) { return Math.ceil(h * 12); }).join(".");
        if (seen[key]) return; seen[key] = 1; beam.push(s); return beam.length >= (wide || 160);
      });
    }
    var out = { team: team, S: S, steps: P.map(function () { return []; }), lost: !best, far: far, items: [], hp: best ? best.hp : null };
    if (!best) return out;
    var L = []; for (var l = best.log; l; l = l.p) L.unshift(l.e);
    L.forEach(function (e) {
      var o = out.steps[e.k], p = o[o.length - 1];
      if (e.t === "item") out.items.push(e.x);
      if (e.t === "hit" && p && p.t === "hit" && p.i === e.i) { p.to = e.to; p.n++; p.won = e.won; } else { e.n = 1; o.push(e); }
    });
    return out;
  }
  function pc(h) { return h <= 0 ? "0" : Math.max(1, Math.round(h * 20) * 5) + "%"; }
  function face(me, w) { return '<img src="' + SPR + me.id + '.png" alt="" width="' + w + '" height="' + w + '">'; }
  function stepHtml(F, k) {   // what to do against the k-th opponent
    return F.steps[k].map(function (e) {
      var me = F.team[e.i];
      if (e.t === "swap") return '<p class="bt-pick do">' + face(me, 28) + "<span>Switch to <b>" + esc(me.n) + "</b> <small>takes a free hit, HP " + pc(e.from) + " → " + pc(e.to) + "</small></span></p>";
      if (e.t === "item") { var a = F.team[e.a], self = e.a === e.i; return '<p class="bt-pick do">' + face(me, 28) + '<span>Use <b class="bt-mv">' + e.x + "</b> on <b>" + esc(me.n) + "</b> <small>" + (e.was > 0 ? "HP " + pc(e.was) + " → " + pc(e.got) : "back at half HP") + "; " + (self ? "the free hit leaves " + (e.to > 0 ? pc(e.to) : "it fainted") : esc(a.n) + " takes the free hit" + (e.to > 0 ? ", HP " + pc(e.to) : " and faints")) + "</small></span></p>"; }
      return '<p class="bt-pick">' + face(me, 28) + "<span><b>" + esc(me.n) + '</b> use <b class="bt-mv">' + esc(e.r.mv[0]) + "</b> <small>" + e.n + (e.n > 1 ? " turns" : " turn") + (e.from === e.to ? ", takes no damage" : ", HP " + pc(e.from) + " → " + (e.to > 0 ? pc(e.to) : "faints")) + "</small></span></p>";
    }).join("");
  }
  function count(L) { var n = {}; L.forEach(function (i) { n[i] = (n[i] || 0) + 1; }); return stock(0, 0, 0, 0).map(function (x) { return x[0]; }).reverse().filter(function (i) { return n[i]; }).map(function (i) { return [i, n[i]]; }); }
  function say(L) { return count(L).map(function (x) { return "<b>" + x[1] + " " + x[0] + (x[1] > 1 ? "s" : "") + "</b>"; }).join(", "); }
  function lostText(F) { return "This team would probably lose here" + (F.S.length ? ", even with every healing item the shops sell by now" : "") + ". The picks shown are each one's best on its own."; }

  // ---------- boxes under the walkthrough's boss tables ----------
  function block(before, cls) {
    var b = before.previousElementSibling; if (b && b.classList.contains(cls)) return b;
    b = document.createElement("section"); b.className = "bt-heal " + cls; before.parentNode.insertBefore(b, before); return b;
  }
  function bosses(root, X) {
    var W = Array.prototype.slice.call(root.querySelectorAll("[data-boss]")), isL = function (w) { return /^(Elite Four|Champion) /.test(w.dataset.boss); }, run = ++bosses.run;
    if (!mine().length) { root.querySelectorAll(".bt-heal").forEach(function (b) { b.remove(); }); return; }
    var every = [], bad = [], league = W.filter(isL), shopL = [];
    function one(q) {
      if (run !== bosses.run) return;   // the team changed meanwhile
      if (q >= W.length) return total();
      var w = W[q], P = party(w.dataset.boss, X), L = isL(w), last = w === league[league.length - 1], who = w.dataset.boss.split(":")[0].replace(/^(Elite Four|Champion|Leader) /, "");
      if (P) {
        var F = battle(P, L && !last), html = "", rest = [], ok = true, later = [];
        w.querySelectorAll(".bt-cell").forEach(function (c, i) { if (i) c.innerHTML = F.lost ? pickHtml(P[i - 1], true) : stepHtml(F, i - 1); });
        if (F.lost) html = "<p>" + lostText(F) + "</p>"; else if (F.items.length) html = "<p><b>During the battle:</b> use " + say(F.items) + ".</p>";
        if (L) {
          shopL = P.shop; if (F.lost) bad.push(who); else every = every.concat(F.items);
          if (!F.lost && !last) {
            F.hp.forEach(function (h, i) { var r = refill(F.team[i], h, F.S), me = F.team[i]; if (!r) { ok = false; return; } if (!r.length) return; var names = r.map(function (x) { return x[0]; }); rest = rest.concat(names); later.push('<li>' + face(me, 32) + "<span><b>" + esc(me.n) + "</b> " + (h <= 0 ? "has fainted" : "has about " + Math.max(1, Math.round(h * me.s[0])) + " of " + me.s[0] + " HP") + ": " + names.join(", then ") + "</span></li>"); });
            every = every.concat(rest);
            html += later.length ? "<p><b>Before the next fight:</b> use " + say(rest) + ".</p><ul>" + later.join("") + "</ul>" + (later.length < F.team.length ? "<p>Everyone else should still be at full HP.</p>" : "") : "<p><b>Before the next fight:</b> nothing, your team should still be at full HP.</p>";
          }
        }
        if (html) {
          var next = w.nextElementSibling; while (next && !/^H[23]$/.test(next.tagName)) next = next.nextElementSibling;
          if (!L) next = w.nextElementSibling;
          var bx = block(next, "bt-after"); bx.innerHTML = "<h4>" + (hard(F) ? "Trouble ahead" : "Healing items") + (L ? ": " + esc(who) : "") + "</h4>" + html;
          if (hard(F)) advise(bx, P, L && !last, F);
        } else { var e = L ? null : w.nextElementSibling; if (e && e.classList.contains("bt-after")) e.remove(); }
      }
      setTimeout(function () { one(q + 1); }, 0);
    }
    function total() {
      if (!league.length) return;
      var h = league[0]; while (h && h.tagName !== "H3") h = h.previousElementSibling;
      var cost = every.reduce(function (a, i) { return a + shopL.filter(function (y) { return y[0] === i; })[0][2]; }, 0);
      block(h, "bt-bring").innerHTML = "<h4>Healing items for the whole League</h4><p>" + (every.length ? "With your team, about " + say(every) + ", during and between fights (" + cost.toLocaleString("en-US") + " at the League's shop)." : bad.length ? "Not counted yet." : "None needed.") +
        (bad.length ? " Your team would probably lose to " + bad.join(", ").replace(/, ([^,]*)$/, " and $1") + ", so " + (bad.length > 1 ? "those fights aren't" : "that fight isn't") + " counted." : "") +
        '</p><p class="small muted">Follows the steps in the tables, starting each fight at full HP. Estimates at average damage, average IVs and no EVs. The order of its Pokémon can change, and critical hits, status problems and the opponents\' own healing aren\'t counted, so bring a few extra.</p>';
    }
    one(0);
  }
  bosses.run = 0;

  // ---------- how to fix a battle that's lost or eats items: the quickest ways, by estimated time ----------
  // National Dex number -> growth rate: 1 slow, 2 medium fast, 3 fast, 4 medium slow, 5 erratic, 6 fluctuating (PokeAPI)
  var GROWTH = "44444444422222244422222222224444443322332244422222222222211444444444444114442222222222222114442222222112222222113222222112222211111222222222211111111144444444442222333321123333224444332444434422222423222222423322414222211322311112222132222213111111114444444444222222222444444442211122661115554446632334311122112256466116622233344444555633226622555555243333134222444555131111111111111111444444444444224444444555522244222222236622343332222223421111441111221551114221222322241212322111111111111411444444444224442222222233444224442222344444422444444222224444422222222222222443344444422111222222222322224441112244411122222244222222111122111111111111111114444444442244422244222222222222222222222221122222222211113222222221111114444444442222222222222223222222222222224443112222311412222221111111111111111111111111111444444444224442223322222233444555222114422442211122222322222222211322211112111111111111111222421444444444225522222334444454441112244444422442223344444221112241444444431422222111111111111111111111111111111111125111111";
  var MANY = 2;   // more items than this in one battle is too many
  function hard(F) { return F.lost || F.items.length > MANY; }
  function expAt(rate, n) {   // EXP it has at level n
    var c = n * n * n; if (n < 2) return 0;
    if (rate === 1) return 1.25 * c; if (rate === 3) return 0.8 * c; if (rate === 4) return 1.2 * c - 15 * n * n + 100 * n - 140;
    if (rate === 5) return n < 50 ? c * (100 - n) / 50 : n < 68 ? c * (150 - n) / 100 : n < 98 ? c * Math.floor((1911 - 10 * n) / 3) / 500 : c * (160 - n) / 100;
    if (rate === 6) return n < 15 ? c * (Math.floor((n + 1) / 3) + 24) / 50 : n < 36 ? c * (n + 14) / 50 : c * (Math.floor(n / 2) + 32) / 50;
    return c;
  }
  function train(i, from, to, P) {   // {b: wild battles, l: their level, min: minutes}, with ordinary wild Pokémon a bit below the opponent
    var avg = P.reduce(function (a, f) { return a + f.l; }, 0) / P.length, w = Math.max(3, Math.round(avg - 7)), base = Math.max(55, Math.min(170, 50 + 2.4 * w)), r = +GROWTH[D.mon[i][1] - 1] || 2, b = 0;
    for (var n = from; n < to; n++) b += (expAt(r, n + 1) - expAt(r, n)) / (base * w / 7 * (+gen === 5 || +gen > 6 ? Math.pow((2 * w + 10) / (w + n + 10), 2.5) : 1));
    b = Math.ceil(b); return { b: b, l: w, min: b * 0.6 };
  }
  function lvEvo(i) { var m = /^Lv\. (\d+)$/.exec(D.mon[i][8]); return m ? +m[1] : 0; }
  function grown(i, l) {   // what it has become by then, evolving by level only
    for (var k = 0; k < D.mon.length; k++) if (D.mon[k][7] === i && D.mon[k][9] & 16 && G().learn[k] && lvEvo(k) && lvEvo(k) <= l) return grown(k, l);
    return i;
  }
  function opens(v) { return v == null ? 0 : v.length ? Math.min.apply(null, v) : v.length === 0 ? 0 : v; }
  // Attacks it could be taught by then: {name: {text, href, once, min}}. The Move Reminder counts for moves it's old enough for.
  function lessons(i, l, P) {
    var g = G(), o = {}, at = window.Builder.sources(gen, g), have = P.badges == null || P.badges < 0 ? 99 : P.badges, L = window.Builder.learn(g, i); if (!L) return o;
    function use(m) { var x = g.moves[m]; return x[2] !== 2 && (x[6] || POWER[x[0]] || FIXED[x[0]]) && !/faints$/.test(x[10] || ""); }
    if (opens(g.rem) <= have) L.level.forEach(function (x) { if (x[1] <= l && x[1] > 0 && use(x[0])) o[g.moves[x[0]][0]] = { text: "Move Reminder", href: "reminder", min: 8 }; });
    [["tm", "tm"], ["tutor", "tutor"]].forEach(function (k) {
      L[k[0]].forEach(function (m) {
        var n = g.moves[m][0], s = at[k[1]][n]; if (!s || !use(m) || opens(g.tm[s.link]) > have || o[n]) return;
        var st = g.tm[s.link], w = s.where.split("; "), ok = st && st.length ? w.filter(function (_, q) { return (st[q] || 0) <= have; }) : w;
        o[n] = { text: (k[1] === "tm" ? s.id : "Tutor") + ": " + (ok[0] || w[0]).replace(/^also (from )?/, ""), href: s.link, once: s.breaks || (window.TMS[gen][parseInt(s.link, 10)] || {}).use === "used" && ok[0] !== w[0], tutor: k[1] === "tutor", min: 5 + (s.how[0] === "buy" ? 1 : 0) };
      });
    });
    return o;
  }
  function vs(me, f) { var r = plan(me, f); return r ? Math.min(12, r.v) : 12; }
  function sum(team, P) { return P.reduce(function (a, f) { return a + Math.min.apply(null, [12].concat(team.map(function (me) { return vs(me, f); }))); }, 0); }
  function known4(e) { return [0, 1, 2, 3].map(function (k) { return e.v[k] || ""; }); }
  function weakest(e, P) {   // the slot it can best do without
    var v = known4(e), k = v.indexOf(""); if (k >= 0) return k;
    var best = 0, bs = 1e9; v.forEach(function (_, q) { var w = v.slice(); w[q] = ""; var t = sum([fighter(Object.assign({}, e, { v: w }))], P); if (t < bs) { bs = t; best = q; } });
    return best;
  }
  // Four attacks for a Pokémon from the box, out of what it knows by level and TMs that can be had again
  function outfit(i, l, P) {
    var g = G(), free = natural(g, i, l), S = lessons(i, l, P), v = [], got = [], all4 = free.concat(Object.keys(S).filter(function (n) { return !S[n].once && free.indexOf(n) < 0; }));
    var e = { i: D.mon[i][11], l: l, a: 0, v: [] }, cur = 12 * P.length, pay = 0;
    while (v.length < 4) {
      var b = null, bs = cur - 0.4;
      all4.forEach(function (n) { if (v.indexOf(n) >= 0) return; var t = sum([fighter(Object.assign({}, e, { v: v.concat(n) }))], P) + pay + (S[n] && free.indexOf(n) < 0 ? 0.6 : 0); if (t < bs) { bs = t; b = n; } });
      if (!b) break; v.push(b); cur = bs; if (free.indexOf(b) < 0) { got.push([b, S[b]]); pay += 0.6; }
    }
    e.v = v; return { e: e, got: got };
  }
  function ticks(P) {   // what's ticked in the Tracker, one entry per Pokémon: {i, slug, forms: [what it can be by then]}
    var rows = (window.DEX[gen] || { rows: [] }).rows.map(function (r) { return [r, [r[0], r[1], r[2], r[3]].join("|")]; }), have = P.badges == null || P.badges < 0 ? 99 : P.badges, g = G(), team = T().m.filter(Boolean).map(function (x) { return idx(x.i); });
    return window.Builder.ticked(gen, D, rows).filter(function (i) { return team.indexOf(i) < 0; }).map(function (i) {
      var F = []; (function go(j, low) { if (g.learn[j]) F.push([j, low]); D.mon.forEach(function (m, k) { if (m[7] === j && m[9] & 16 && !/Trade/.test(m[8]) && opens(g.evo[k]) <= have) go(k, Math.max(low, lvEvo(k) || low)); }); })(i, 1);
      return { i: i, slug: D.mon[i][11], forms: F };
    }).filter(function (b) { return b.forms.length; });
  }
  function boxLevel(b, P) {   // the level you typed, or the lowest it's caught at
    var t = (T().box || {})[b.slug]; if (t) return t;
    var s = (G().src[b.i] || []).filter(function (x) { return P.badges == null || P.badges < 0 || x[0] <= P.badges; }).map(function (x) { return x[1]; }); return s.length ? Math.min.apply(null, s) : 5;
  }
  function mins(m) { m = m < 3 ? 2 : m < 60 ? Math.max(5, Math.round(m / 5) * 5) : Math.round(m / 15) * 15; return m < 60 ? "about " + m + " min" : "about " + (m / 60).toFixed(m % 60 ? 1 : 0).replace(".3", ".25").replace(".8", ".75") + " h"; }
  function advise(host, P, after, F0) {
    var el = document.createElement("div"), res = [], done = false, jobs = [], E = T().m.filter(function (x) { var f = x && fighter(x); return f && f.m.length; }), base = E.map(fighter), high = Math.max.apply(null, P.map(function (f) { return f.l; })), rest = [], home = gen, note = host.querySelector(".bt-note");
    el.className = "bt-fix"; el.innerHTML = "<h4>Quickest ways to fix it</h4><p class=\"muted\">Working it out…</p>"; host.insertBefore(el, note || null);
    function test(team) { return battle(P, after, team, 50); }
    function good(F) { return !hard(F); }
    function lowest(from, to, make) {   // lowest level at which it works: [level, result]
      var F = test(make(to)); if (!good(F)) return null; var b = F;
      while (from < to) { var m = from + to >> 1; F = test(make(m)); if (good(F)) { to = m; b = F; } else from = m + 1; }
      return [to, b];
    }
    function at(e, l) { var i = grown(idx(e.i), l); return Object.assign({}, e, { i: D.mon[i][11], l: l }); }
    function put(k, f) { var t = base.slice(); if (k < 0) t.push(f); else t[k] = f; return t; }
    // 1. levels, one Pokémon at a time; the whole team if that can't do it
    E.forEach(function (e, k) { jobs.push(function () {
      var cap = Math.min(100, Math.max(high + 8, e.l + 5)); if (e.l >= cap) return;
      var r = lowest(e.l + 1, cap, function (l) { return put(k, fighter(at(e, l))); }); if (!r) return;
      var t = train(idx(e.i), e.l, r[0], P), now = idx(at(e, r[0]).i); res.push({ t: "level", min: t.min, F: r[1], html: "<b>Level up " + esc(D.mon[idx(e.i)][2]) + "</b> from Lv. " + e.l + " to <b>" + r[0] + "</b>" + (now !== idx(e.i) ? ", when it's " + esc(D.mon[now][2]) : "") + ".", how: "About " + t.b + " wild battle" + (t.b > 1 ? "s" : "") + " around Lv. " + t.l + "." });
    }); });
    jobs.push(function () {
      if (res.some(function (r) { return r.t === "level"; })) return;
      var r = lowest(1, 100 - Math.min.apply(null, E.map(function (e) { return e.l; })) || 1, function (n) { return E.map(function (e) { return fighter(at(e, Math.min(100, e.l + n))); }); }); if (!r) return;
      var b = 0, m = 0; E.forEach(function (e) { var t = train(idx(e.i), e.l, Math.min(100, e.l + r[0]), P); b += t.b; m += t.min; });
      res.push({ t: "level", min: m, F: r[1], html: "<b>Level up the whole team</b> by <b>" + r[0] + "</b> level" + (r[0] > 1 ? "s" : "") + " each. No single Pokémon can turn this around alone.", how: "About " + b + " wild battles in all." });
    });
    // 2. moves: the most promising ones first, up to three together
    var tried = {};
    function teach(E1, had, onlyAgain) {   // one more move on top of E1; returns the best step
      var t1 = E1.map(fighter), now = P.map(function (f) { return Math.min.apply(null, t1.map(function (me) { return vs(me, f); })); }), C = [];
      E1.forEach(function (e, k) {
        var S = lessons(idx(e.i), e.l, P), slot = weakest(e, P);
        Object.keys(S).forEach(function (n) {
          if (e.v.indexOf(n) >= 0 || onlyAgain && S[n].once || had.some(function (h) { return h.e.i === e.i && h.old === n; })) return;
          var v = known4(e), old = v[slot]; v[slot] = n; var e2 = Object.assign({}, e, { v: v }), f2 = fighter(e2), gain = 0;
          P.forEach(function (f, q) { var a = vs(t1[k], f), b = vs(f2, f); gain += Math.max(0, now[q] - b) + 0.35 * Math.max(0, a - b) - 0.35 * Math.max(0, b - a); });
          if (gain > 0.15) C.push({ k: k, e: e2, n: n, old: old, s: S[n], gain: gain });
        });
      });
      C.sort(function (a, b) { return b.gain - a.gain; });
      var per = {}; C = C.filter(function (c) { per[c.k] = (per[c.k] || 0) + 1; return per[c.k] < 5; }).slice(0, 12);
      C.forEach(function (c) { var t = t1.slice(); t[c.k] = fighter(c.e); c.F = test(t); c.q = good(c.F) ? 1000 - c.s.min : c.F.lost ? c.F.far : 500 - c.F.items.length; });
      C.sort(function (a, b) { return b.q - a.q || b.gain - a.gain; }); return C;
    }
    function lessonHtml(c) { return "<b>Teach " + esc(D.mon[idx(c.e.i)][2]) + " " + esc(c.n) + "</b>" + (c.old ? " in place of " + esc(c.old) : ""); }
    function place(c) { return '<a href="#gen' + gen + "/moves/" + c.s.href + '">' + esc(c.s.text) + "</a>"; }
    function chain(again) {   // the shortest list of moves that works
      var E1 = E.slice(), had = [];
      for (var r = 0; r < 3; r++) {
        var C = teach(E1, had, again); if (!C.length) return null;
        had.push(C[0]); if (good(C[0].F)) return { L: had, more: r ? [] : C.slice(1).filter(function (c) { return good(c.F); }) }; E1 = E1.slice(); E1[C[0].k] = C[0].e;
      }
      return null;
    }
    function lessonRes(x, alt) {
      var once = x.L.filter(function (c) { return c.s.once; }), last = x.L[x.L.length - 1], o = "";
      if (once.length) {
        o = "There's only one of " + (once.length > 1 ? "some of these" : once[0].s.tutor ? "these lessons per save file" : "this TM") + ". Already used it? ";
        o += alt ? "Then: " + alt.L.map(function (c) { return lessonHtml(c) + " (" + place(c) + ")"; }).join(", and ") + "." : "No other move you can get by now does the job, so pick another fix here.";
      }
      return { t: "teach", min: x.L.reduce(function (a, c) { return a + c.s.min; }, 0), F: last.F, html: x.L.map(lessonHtml).join(", and ") + ".", how: x.L.map(place).filter(function (h, k, a) { return a.indexOf(h) === k; }).join(", ") + ".", once: o };
    }
    jobs.push(function () {
      var x = chain(false); if (!x) return; var one = x.L.some(function (c) { return c.s.once; }), alt = one ? chain(true) : null;
      res.push(lessonRes(x, alt));
      var c = x.more.filter(function (c) { return !c.s.once && c.n !== x.L[0].n; })[0]; if (c && !alt) res.push(lessonRes({ L: [c] }));
    });
    // 3. swaps with what's ticked in the Tracker
    function swap(b) {   // evaluates one boxed Pokémon in its best form
      var best = null, avg = Math.round(P.reduce(function (a, f) { return a + f.l; }, 0) / P.length) + 2, cap = Math.min(100, high + 8);
      b.forms.forEach(function (x) { var o = outfit(x[0], Math.max(avg, x[1]), P); if (!o.e.v.length) return; var q = sum([fighter(o.e)], P) - x[0] / 1e4; if (!best || q < best.q) best = { q: q, f: x }; });
      if (!best) return null;
      var out = -1, i = best.f[0]; if (base.length > 5) { var bs = 1e9; base.forEach(function (_, k) { var q = sum(base.filter(function (_, z) { return z !== k; }), P) + base[k].l * 0.001; if (q < bs) { bs = q; out = k; } }); }
      var memo = {}, dress = function (l) { return memo[l] || (memo[l] = outfit(i, l, P)); };
      var r = lowest(Math.max(best.f[1], 2), cap, function (l) { var o = dress(l); return put(out, fighter(o.e)); });
      return r && { t: "swap", b: b, i: i, need: r[0], F: r[1], out: out, o: dress(r[0]) };
    }
    function price(r) {   // needs your level, so it's worked out again when you type it
      var l = boxLevel(r.b, P), t = l < r.need ? train(r.i, l, r.need, P) : { b: 0, min: 0 }, me = D.mon[r.i][2], was = D.mon[r.b.i][2], tm = r.o.got;
      r.min = 2 + t.min + tm.reduce(function (a, x) { return a + x[1].min; }, 0) + (r.i !== r.b.i ? 3 : 0);
      r.html = (r.out < 0 ? "<b>Add " + esc(me) + "</b>" : "<b>Swap " + esc(base[r.out].n) + " for " + esc(me) + "</b>") + " at <b>Lv. " + r.need + "</b> or higher, with " + r.o.e.v.map(esc).join(", ") + ".";
      r.how = "Your " + esc(was) + ' is at Lv. <input type="number" min="1" max="100" inputmode="numeric" data-box="' + r.b.slug + '" value="' + l + '" aria-label="Level of your ' + esc(was) + '">' + (r.i !== r.b.i ? ", so evolve it" + (l < r.need ? " and train it" : "") : "") +
        (t.b ? ": about " + t.b + " wild battles around Lv. " + t.l + "." : ": high enough.") + (tm.length ? " Teach it " + tm.map(function (x) { return esc(x[0]) + ' (<a href="#gen' + gen + "/moves/" + x[1].href + '">' + esc(x[1].text) + "</a>)"; }).join(", ") + "." : "");
      return r;
    }
    var B = null;
    jobs.push(function () {
      B = ticks(P); if (!B.length) return;
      var avg = Math.round(P.reduce(function (a, f) { return a + f.l; }, 0) / P.length) + 2;
      B.forEach(function (b) { b.q = Math.min.apply(null, b.forms.map(function (x) { var f = fighter({ i: D.mon[x[0]][11], l: Math.max(avg, x[1]), a: 0, v: Object.keys(lessons(x[0], avg, P)).concat(natural(G(), x[0], avg)) }), q = 0; P.forEach(function (p) { q += Math.min(vs(f, p), 12); }); return q; })) + Math.max(0, avg - boxLevel(b, P)) * 0.12; });
      B.sort(function (a, b) { return a.q - b.q; });
      B.slice(0, 5).forEach(function (b) { jobs.push(function () { b.seen = 1; var r = swap(b); if (r) res.push(price(r)); }); });
    });
    function render() {
      if (!el.isConnected || home !== gen) return;
      res.forEach(function (r) { if (r.t === "swap") price(r); });
      var n = {}, L = res.slice().sort(function (a, b) { return a.min - b.min; }).filter(function (r) { n[r.t] = (n[r.t] || 0) + 1; return n[r.t] <= (r.t === "swap" ? 3 : 2) || r.keep; });
      var more = B ? B.filter(function (b) { return !b.seen || !res.some(function (r) { return r.b === b; }); }) : [];
      el.innerHTML = "<h4>Quickest ways to fix it</h4>" + (L.length ? "<ol>" + L.map(function (r) {
        return "<li><p>" + r.html + ' <span class="bt-min">' + mins(r.min) + '</span></p><p class="small">' + r.how + "</p>" + (r.once ? '<p class="small bt-once">' + r.once + "</p>" : "") + '<p class="small muted">Then you should win ' + (r.F.items.length ? "with " + say(r.F.items) + " in the battle" : "without items") + ".</p></li>";
      }).join("") + "</ol>" : done ? "<p>Nothing I tried is enough on its own" + (F0.lost ? "" : ", so bring the items") + ".</p>" : "") + (done ? "" : '<p class="muted">Still looking…</p>') +
        (done && B ? B.length ? more.length ? '<p class="small"><label>Try another one you\'ve collected: <select data-try="1"><option value="">Pick one</option>' + more.slice().sort(function (a, b) { return D.mon[a.i][2] < D.mon[b.i][2] ? -1 : 1; }).map(function (b) { return '<option value="' + b.slug + '">' + esc(D.mon[b.i][2]) + "</option>"; }).join("") + '</select></label> <span class="bt-say"></span></p>' : "" : '<p class="small muted">Mark Pokémon as collected in the <a href="#gen' + gen + '/tracker">Tracker</a> to get swap ideas too.</p>' : "") +
        (done ? '<p class="small muted">Times are rough: 0.6 min a wild battle, no Exp. Share or Lucky Egg. Type the real level of a boxed Pokémon and the order updates. If you evolve one from your living dex, its slot is empty again.</p>' : "");
    }
    el.addEventListener("change", function (e) {
      var x = e.target, v = Math.round(+x.value);
      if (x.dataset.box && v >= 1 && v <= 100) { var t = T(); (t.box = t.box || {})[x.dataset.box] = v; save(); render(); }
      if (x.dataset.try && x.value) { var b = B.filter(function (b) { return b.slug === x.value; })[0], r = swap(b); b.seen = 1; if (r) { r.keep = 1; res.push(price(r)); render(); } else { el.querySelector(".bt-say").textContent = D.mon[b.i][2] + " wouldn't be enough, even at Lv. " + Math.min(100, high + 8) + "."; x.value = ""; } }
    });
    el.addEventListener("click", function (e) { var d = el.closest("dialog"); if (e.target.closest("a") && d) d.close(); });
    function go() {   // one job at a time, so the page stays smooth
      if (!el.isConnected || home !== gen) return;
      var j = jobs.shift(); if (!j) { done = true; return render(); }
      j(); if (res.length) render(); setTimeout(go, 10);
    }
    if (window.IntersectionObserver && !host.closest("dialog")) { var io = new IntersectionObserver(function (x) { if (x.some(function (y) { return y.isIntersecting; })) { io.disconnect(); go(); } }, { rootMargin: "300px" }); io.observe(el); } else setTimeout(go, 30);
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
  window.Battle = { popup: popup, tables: tables, _: { damage: damage, plan: plan, mine: mine, party: party, battle: battle, expAt: expAt } };
})();
