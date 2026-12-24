/* The team overlay (bottom right, every page): your six Pokémon and their moves per generation, saved in localStorage["livingdex:team"],
   and who to use against each of a trainer's Pokémon. Shows up in the trainer pop-ups (popup(), called by openTeam() in walkthrough.js),
   in the walkthrough's boss tables ([data-boss]) and for any trainer or Pokémon typed into the overlay's search.
   Data: builder-gen{N}.js (stats, types, moves) and trainers-gen{3..6}.js (tools/battle: make.py, and xy.py for X and Y). */
(function () {
  "use strict";
  var KEY = "livingdex:team", VER = "?v=2", HAS = { 3: 1, 4: 1, 5: 1, 6: 1 };   // raise VER when the trainer data changes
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
  function plan(me, foe, out) {   // my best move against it, and what that costs me; out: bits of the moves with no PP left
    var hurt = hit(foe, me);
    var top = null;
    me.m.forEach(function (m, q) {
      if (out >> q & 1) return;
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
  function mode() { return +gen < 7 ? T().it || 0 : 0; }   // 0: healing items allowed, 1: none during battles, 2: none in the League either
  function free() { return +gen === 5 || +gen === 6; }   // the Elite Four can be fought in any order
  // Sky Battles (X and Y): only Pokémon that fly or float, minus the ones the games leave out, and no moves that need the ground
  var sky = false, GROUNDED = "|Archen|Chatot|Delibird|Dodrio|Doduo|Ducklett|Farfetch’d|Fletchling|Gengar|Hawlucha|Hoothoot|Murkrow|Natu|Pidgey|Pidove|Rufflet|Shaymin (Sky)|Spearow|Starly|Taillow|Vullaby|",
    LOWMOVES = "|Body Slam|Bulldoze|Dig|Dive|Earth Power|Earthquake|Fire Pledge|Fissure|Flying Press|Frenzy Plant|Geomancy|Grass Knot|Grass Pledge|Heat Crash|Heavy Slam|Land's Wrath|Magnitude|Muddy Water|Seismic Toss|Slam|Smack Down|Stomp|Surf|Thousand Arrows|Thousand Waves|Water Pledge|";
  function mine() {
    var L = T().m.filter(Boolean).map(fighter).filter(Boolean);
    if (sky) L = L.filter(function (x) { x.m = x.m.filter(function (m) { return LOWMOVES.indexOf("|" + m[0] + "|") < 0; }); return (x.y.indexOf(2) >= 0 || x.a === "levitate") && GROUNDED.indexOf("|" + x.n + "|") < 0; });
    return L.filter(function (x) { return x.m.length; });
  }
  function foe(g, i, level, iv, nat, slotNo, moves, mega) {   // mega: [name, sprite id, types, base stats, ability], used from the start
    var m = D.mon[i]; if (mega) { m = m.slice(); m[2] = mega[0]; m[0] = mega[1]; m[3] = mega[2]; m[4] = mega[3]; m[5] = [mega[4]]; slotNo = 1; }
    var ab = m[5][slotNo === 3 ? m[5].length - 1 : slotNo === 2 ? 1 : 0] || m[5][0] || "";
    return { n: m[2], id: m[0], y: m[3], w: m[6], a: ab, l: level, s: window.Builder.stats(m, level, NATURE[nat] || "Hardy", iv, g.vg === 24), base: i, mega: !!mega, names: moves || natural(g, i, level), get m() { return this.names.map(function (n) { return mv(g, n); }).filter(Boolean); } };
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
    var P = t[3].map(function (p, k) { return foe(g, byId(p[0]), lv[k], p[1], p[2], p[3], p[4] && p[4].map(function (n) { return X.moves[n]; }), p[5]); });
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
    shown = { el: el, text: text, party: given || null, own: /^Any battle/.test(text) };
    if (given) return fill();
    var g = now();
    data(g, function (d) { if (!d) return; trainers(g, function (X) { if (!shown || shown.el !== el || shown.text !== text || shown.party) return; set(g, d); shown.party = party(text, X); fill(); }); });
  }
  function fill() {
    if (!shown || !shown.party) return;
    var X = (window.TRAINERS || {})[gen], me = shown, L = mine().length && mode() === 2 && X && !shown.own ? group(shown.text, X) : null;
    if (!L) { sky = /^Sky Trainer/.test(shown.text); try { paint(mine().length ? fight(shown.party, false) : null); } finally { sky = false; } return; }
    var b = shown.el.querySelector(".bt-note"); if (b) b.textContent = "Working out the whole League without items…";
    league(L, X, function (Rn) { if (shown !== me || !me.el.isConnected) return; var q = Rn.order.indexOf(L.indexOf(me.text)); paint(q >= 0 ? Rn.fights[q] : { lost: true, S: [], items: [], P: me.party }, Rn, q); });
  }
  function paint(F, Rn, q) {
    var have = mine().length, el = shown.el;
    el.querySelectorAll("ul > li").forEach(function (li, k) {
      var f = shown.party[k], b = li.querySelector(".bt"); if (!f) return;
      if (!b) { b = document.createElement("div"); b.className = "bt"; li.querySelector("div").appendChild(b); }
      var S = strong(f);
      b.innerHTML = '<p class="wm-weak"><span>' + (S.length ? "Strong against </span>" + S.map(function (t) { return '<i class="ty ty-' + t.toLowerCase() + '">' + t + "</i>"; }).join(" ") : "Strong against nothing</span>") + '</p><p class="bt-know">Knows: ' + f.names.map(esc).join(", ") + "</p>" + (!have ? "" : F.lost ? pickHtml(f) : stepHtml(F, k));
    });
    var n = el.querySelector(".bt-note"); if (!n) { n = document.createElement("p"); n.className = "bt-note"; el.appendChild(n); }
    var fx = el.querySelector(".bt-fix"); if (fx) fx.remove();
    if (!sky && (Rn ? Rn.lost : F && hard(F))) advise(el, Rn ? every(Rn) : shown.party, false, Rn || F, null, Rn);
    n.innerHTML = have ? (Rn ? (Rn.lost ? runLost(Rn) + " " : free() ? "<b>Best order for the League:</b> " + inOrder(Rn, Rn.order) + ". " : "") + (q > 0 ? "This is fight " + (q + 1) + ": HP and PP carry over from the ones before. " : "") + (q >= 0 ? line(F) : "") : "") + (Rn ? "" : F.lost ? lostText(F) + " " : F.items.length ? "Healing items to use: " + say(F.items) + ". " : "") + (Rn || F.lost ? "" : line(F)) + (shown.party.length > 1 && !F.lost ? +gen > 5 ? "The order its Pokémon come out is a guess from Black 2's rules: nobody has read the later games' code. " : "The order its Pokémon come out follows the game's own rules and depends on who you have on the field, so it can change if you fight differently. " : "") + (q > 0 ? "" : "Starts from full HP and PP. ") + "Estimates for average IVs, no EVs, a neutral Nature and no PP Ups." : '<button type="button" class="way-btn" data-bt="open">Add your team</button> to see who to use.';
    if (sky) n.innerHTML = "<b>Sky Battle:</b> only Pokémon that fly or float can take part, and moves like Surf or Earthquake can't be used. It's optional. " + (have || !T().m.some(Boolean) ? n.innerHTML : "Nobody in your team can.");
    if (+gen === 6 && !shown.own) n.innerHTML += ' Trainer data: the community\u2019s <a href="https://docs.google.com/spreadsheets/d/1flpjsAVSKy-x4SPxu8eRNA0ssFxvW7LihTYhw2Xu76g/" target="_blank" rel="noopener">X/Y Sheets</a>; a few Natures and movesets are missing there, so those use a neutral Nature or the last moves learned by leveling up.';
    var sf = el.querySelector(".bt-state"); if (sf) sf.remove(); if (Rn && q >= 0 && q < 4) { sf = document.createElement("div"); sf.className = "bt-state bt-heal"; sf.innerHTML = state(F); el.insertBefore(sf, n); }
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
  var SHOPS = { "Emerald": stock(0, 5, 5, 3), "Ruby, Sapphire": stock(0, 5, 5, 3), "FireRed": stock(1, 4, 8, 3), "Platinum": stock(1, 5, 7, 3), "Black 2, White 2": stock(1, 3, 7, 3), "X, Y": stock(1, 2, 4, 2) };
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
  // ---------- who the trainer sends out, and when it switches ----------
  // Read from the decompilations: Gen 3 battle_ai_switch_items.c (same rules in Emerald, Ruby, Sapphire and FireRed), Gen 4 trainer_ai.c and
  // battle_lib.c (Platinum), Gen 5 client.c (Black 2). Every trainer uses them. Bugs that change the pick are kept: 8-bit scores (Gens 3 and 4),
  // Gen 3 picking the types that take the most damage, Gen 5 looking for Overgrow against Grass moves.
  // Gens 6-9 have no decompilation: Gen 5's rule for who comes next (what community calculators use), and no switches in the middle of a fight.
  var TABLE = [0, 9, 10, 12, 11, 14, 1, 3, 4, 2, 13, 6, 5, 7, 15, 16, 8];   // the order of the games' type chart, which matters for rounding
  function times(t, y) { return y.reduce(function (e, x) { return e * D.chart[t][x] / 2; }, 1); }
  function kind(F, m) { return +gen > 4 ? m[1] : window.Builder.abil(gen, m, F.a, F.y).t; }
  function sees(t, B, from) {   // how well the trainer thinks a type does on B; from Gen 5 on it only looks at types
    var e = times(t, B.y); if (+gen > 4) return e;
    return B.a === "levitate" && t === 4 && from !== "mold-breaker" || B.a === "wonder-guard" && e <= 1 ? 0 : e;
  }
  function supers(F, me, bench) { return F.m.filter(function (m) { return (m[2] !== 2 || bench && +gen === 4) && sees(kind(F, m), me, F.a) > 1; }).length; }   // Gen 4 also counts status moves for Pokémon on the bench
  function raw(F, m, me) {   // damage in HP the way the games' code does it, highest roll, for a Pokémon that has just fainted
    var ab = window.Builder.abil(gen, m, F.a, F.y), c = m[2], p = m[2] === 2 ? 0 : m[3] || 1, x = F.s[c ? 3 : 1], y = me.s[c ? 4 : 2];
    if ({ overgrow: 11, blaze: 9, torrent: 10, swarm: 6 }[F.a] === m[1]) p = Math.floor(p * 1.5);   // "low HP" at 0 HP
    if (!c && me.a === "intimidate") x = Math.floor(x / 1.5);
    return Math.floor(Math.floor(Math.floor((Math.floor(2 * F.l / 5) + 2) * p * ab.x * x) / y) / 50) + 2;
  }
  function chain(v, t, y) {   // v × effectiveness, rounded down step by step in the chart's order
var late = t === 14 ? 9 : t === 7 ? 7 : -1;   // listed last for Ice and Ghost attacks
    TABLE.filter(function (d) { return d !== late; }).concat(late < 0 ? [] : [late]).forEach(function (d) { if (y.indexOf(d) >= 0) v = Math.floor(v * D.chart[t][d] * 5 / 10); });
    return v;
  }
  function strongest(c, me) {   // Gen 5: the highest power × effectiveness among its attacks
    var b = 0; c.m.forEach(function (m) { if (m[2] !== 2) b = Math.max(b, Math.floor((!m[3] || m[3] < 10 ? 60 : m[3]) * times(m[1], me.y))); }); return b;
  }
  function byPower(P, L, me) {   // Gen 5's own sort, which isn't stable
    var l = L.slice(), w = l.map(function (k) { return strongest(P[k], me); }), i, j, t;
    for (i = 0; i < l.length; i++) for (j = i + 1; j < l.length; j++) if (w[i] < w[j]) { t = w[i]; w[i] = w[j]; w[j] = t; t = l[i]; l[i] = l[j]; l[j] = t; }
    return l;
  }
  // The next Pokémon after a knockout. L: who's left, in party order; me: my Pokémon on the field; F: the one that fainted; mv: the move that did it.
  function sendOut(P, L, me, F, mv) {
    var g = +gen, bad = {}, pick, top;
    if (L.length > 1) L = L.filter(function (k) { return !P[k].mega; });   // the one that Mega Evolves is kept for last
    if (L.length < 2) return L[0];
    if (g > 4) return byPower(P, L, me)[0];
    for (;;) {   // the best match-up that also has a super effective move
      pick = -1; top = 0;
      L.forEach(function (k) {
        if (bad[k]) return; var y = P[k].y, v = 10;
        if (g === 3) [me.y[0], me.y[1] == null ? me.y[0] : me.y[1]].forEach(function (t) { v = chain(v, t, y); });
        else v = (40 * times(y[0], me.y) + 40 * times(y[1] == null ? y[0] : y[1], me.y)) & 255;
        if (v > top) { top = v; pick = k; }
      });
      if (pick < 0) break;
      if (supers(P[pick], me, true)) return pick;
      bad[pick] = 1;
    }
    var base = g === 3 ? raw(F, mv, me) : 0; pick = L[0]; top = 0;   // or the one whose moves would do the most in the fainted Pokémon's hands
    L.forEach(function (k) {
      P[k].m.forEach(function (m) {
        if (m[2] !== 2 && !m[3]) return;   // moves with varying power are skipped
        var t = g === 3 ? m[1] : kind(P[k], m), v = g === 3 ? base : raw(F, m, me);
        if (F.y.indexOf(t) >= 0) v = Math.floor(v * 1.5);
        if (!(me.a === "levitate" && t === 4)) v = chain(v, t, me.y); else if (g === 4) v = 0;
        if (g === 4) v &= 255;
        if (v > top) { top = v & 255; pick = k; }
      });
    });
    return pick;
  }
  // The chance that it switches this turn instead of attacking: [[who comes in, chance]]. k: on the field, L: the others in party order,
  // t: type of the attack that last hit it (Gen 5: only last turn's), or null.
  function switches(P, L, k, me, t) {
    var g = +gen, F = P[k], out = {}, rest = 1, act = F.m.filter(function (m) { return m[2] !== 2; }), se = supers(F, me), hits = act.some(function (m) { return sees(kind(F, m), me, F.a) > 0; });
    if (g > 5 || !L.length || me.a === "shadow-tag" && (g < 5 || F.a !== me.a) || me.a === "arena-trap" && (g < 5 || F.y.indexOf(2) < 0 && F.a !== "levitate") || me.a === "magnet-pull" && F.y.indexOf(8) >= 0) return [];
    function roll(to, q) { out[to] = (out[to] || 0) + rest * q; rest *= 1 - q; }
    function gate(q, f) { var keep = rest * (1 - q); rest *= q; f(); rest += keep; }
    function able(c, low) { return c.m.filter(function (m) { var e = sees(kind(c, m), me, c.a); return m[2] !== 2 && (low === 1 ? e === 1 : e > 1); }).length; }
    function each(f) { L.forEach(function (c) { f(c, P[c]); }); }
    if (me.a === "wonder-guard" && !se) { if (g < 5) each(function (c, C) { for (var n = supers(C, me, true); n > 0; n--) roll(c, 2 / 3); }); else if (L.some(function (c) { return supers(P[c], me); })) roll(byPower(P, L, me)[0], 2 / 3); }
    if (g > 3 && act.length > 1 && !hits) {   // none of its attacks can touch me
      if (g === 4) { each(function (c, C) { for (var n = able(C); n > 0; n--) roll(c, 2 / 3); }); each(function (c, C) { for (var n = able(C, 1); n > 0; n--) roll(c, 0.5); }); }
      else if (L.some(function (c) { return able(P[c]); })) roll(byPower(P, L, me)[0], 2 / 3); else if (L.some(function (c) { return able(P[c], 1); })) roll(byPower(P, L, me)[0], 0.5);
    }
    if (t == null) return list();
    var AB = g < 5 ? { 9: ["flash-fire"], 10: ["water-absorb"], 12: ["volt-absorb"] } : { 9: ["flash-fire"], 10: ["water-absorb", "storm-drain", "dry-skin"], 12: ["volt-absorb", "motor-drive", "lightning-rod"], 11: ["overgrow"] };
    if (AB[t] && AB[t][0] !== F.a) gate(se ? g < 5 ? 1 / 3 : 2 / 3 : 1, function () {
      if (g < 5) each(function (c, C) { if (C.a === AB[t][0]) roll(c, 0.5); });
      else AB[t].forEach(function (x) { var c = L.filter(function (c) { return P[c].a === x; })[0]; if (c != null) roll(c, 0.5); });
    });
    gate(se ? Math.pow(0.1, g < 5 ? se : 1) : 1, function () {   // a teammate that takes my last attack better and has something super effective
      if (g < 5) [0, 1].forEach(function (half) { each(function (c, C) { var e = sees(t, C); if (half ? e > 0 && e < 1 : !e) for (var n = supers(C, me, true); n > 0; n--) roll(c, half ? 1 / 3 : 0.5); }); });
      else each(function (c, C) { var e = times(t, C.y); if (e < 1 && supers(C, me)) roll(c, e ? 1 / 3 : 0.5); });
    });
    return list();
    function list() { return Object.keys(out).map(function (c) { return [+c, out[c]]; }).filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }); }
  }

  // Looks for the cheapest way to win from full HP: who fights, for how long, when to switch, heal or revive. Damage adds up, a switch or an item in
  // the middle of a fight gives the opponent a free hit, and after a knockout (either side) the next Pokémon comes in for free. Beam search over turns.
  // The trainer picks its next Pokémon with sendOut(), looking at whoever I have on the field. A switch in the middle of a fight happens on the turn
  // where the chances of switches() add up to at least half; it's only counted when I attack, so no item or switch is planned as if it were free.
  // after: healed with items afterwards too (the League), so what's left counts. Returns {steps: [[event]] per opponent, order, hp, items, lost}.
  // o: {hp, pp: what's left of my HP and PP used so far (4 per Pokémon), w: how much each Pokémon still matters, many: how many different endings to return}.
  // after "carry": no items at all in the League, so HP and PP left count for the next fight. PP are the moves' own, without PP Ups; Pressure takes 2.
  function battle(P, after, who, wide, lead, o0) {
    o0 = o0 || {}; var many = o0.many || 1;
    var team = who || mine(), far = 0, S = mode() ? [] : P.shop || [], shopR = P.shop || [], n = team.length, K = P.length, memo = {};
    var bests = [], AA = P.map(function () { return team.map(function () { return []; }); }), H = P.map(function (f) { return team.map(function (me) { return hit(f, me); }); });
    var revive = S.filter(function (x) { return !x[1]; })[0], pp0 = team.map(function (me, i) { return [0, 1, 2, 3].map(function (q) { return o0.pp && o0.pp[i * 4 + q] || 0; }); }).reduce(function (a, x) { return a.concat(x); }, []), beam = [{ hp: team.map(function (_, i) { return o0.hp && o0.hp[i] != null ? o0.hp[i] : 1; }), pp: pp0, mk: team.map(function (_, i) { return spent(pp0, i); }), lead: null, at: -1, k: 0, left: P.map(function () { return 1; }), ord: P.map(function (_, i) { return i; }), t: null, stay: 1, cost: 0, log: null, used: 0 }];
    function spent(pp, i) { var b = 0; team[i].m.forEach(function (m, q) { if (m[5] && pp[i * 4 + q] >= m[5]) b |= 1 << q; }); return b; }
    function A(k, i, s) { var c = AA[k][i], b = s.mk[i]; return c[b] === undefined ? (c[b] = plan(team[i], P[k], b)) : c[b]; }
    function pay(s, a, r, k, o) {   // the PP one turn of that move takes
      var q = team[a].m.indexOf(r.mv), j = a * 4 + q, pp = s.pp.slice(); pp[j] += (/^(Charges|Takes two turns)/.test(r.mv[10] || "") ? 0.5 : 1) * (P[k].a === "pressure" ? 2 : 1);
      o.pp = pp; o.ev.pp = Math.max(0, r.mv[5] - Math.ceil(pp[j])); if (pp[j] >= r.mv[5]) { o.mk = s.mk.slice(); o.mk[a] = spent(pp, a); } return o;
    }
    function step(s, o) {   // under 5% HP counts as fainted: one high damage roll would do it
       return { hp: o.hp || s.hp, pp: o.pp || s.pp, mk: o.mk || s.mk, lead: s.lead == null && o.at >= 0 ? o.at : s.lead, at: o.at == null ? s.at : o.at, k: o.k == null ? s.k : o.k, left: o.left || s.left, ord: o.ord || s.ord, t: o.t === undefined ? s.t : o.t, stay: o.stay == null ? s.stay : o.stay, cost: s.cost + 0.02 + (o.cost || 0), used: s.used + (o.used || 0), log: o.ev ? { p: s.log, e: o.ev } : s.log }; }
    function put(hp, i, v) { var h = hp.slice(); h[i] = v < 0.05 ? 0 : v; return h; }
    function others(s, left) { return s.ord.filter(function (k) { return k !== s.k && left[k] > 0; }); }
    function moved(s, to) {   // Gen 5 swaps the two in the party, which settles later ties
      if (+gen < 5) return s.ord; var o = s.ord.slice(), i = o.indexOf(to), j = o.indexOf(s.k); o[i] = s.k; o[j] = to; return o; }
    function next1(s, left, a, mv) { var L = others(s, left), key = "n" + s.k + "," + a + "," + mv[0] + "," + L; return key in memo ? memo[key] : (memo[key] = sendOut(P, L, team[a], P[s.k], mv)); }
    function odds(s) { var L = others(s, s.left), key = "s" + s.k + "," + s.at + "," + s.t + "," + L; return memo[key] || (memo[key] = switches(P, L, s.k, team[s.at], s.t)); }
    function on(k, a, r) { var key = "d" + k + "," + a + "," + r.mv[0]; if (key in memo) return memo[key]; var x = damage(team[a], r.mv, P[k]); return (memo[key] = x ? x.d * x.a * (/^(Charges|Takes two turns)/.test(r.mv[10] || "") ? 0.5 : 1) : 0); }
    function end(s) {
      var c = 0, w = o0.w; s.hp.forEach(function (h, i) {
        if (after === "carry") c += (h <= 0 ? 2.5 : (1 - h) * 1.6) * (w ? w[i] : 1);
        else if (after) { var r = refill(team[i], h, shopR); c += r ? r.reduce(function (a, x) { return a + worth(x); }, 0) : 3; } else c += h <= 0 ? 1.4 : (1 - h) * 0.3;
        if (after) team[i].m.forEach(function (m, q) { if (m[5]) c += 0.4 * (w ? w[i] : 1) * Math.min(1, s.pp[i * 4 + q] / m[5]); });
      });
      s.total = s.cost + c; s.endc = c; s.sig = s.hp.map(function (h) { return Math.ceil(h * 8); }).join(".") + "," + s.mk;
      for (var q = 0; q < bests.length; q++) if (bests[q].sig === s.sig) { if (bests[q].total <= s.total) return; bests.splice(q, 1); break; }
      bests.push(s); bests.sort(function (x, y) { return x.total - y.total; }); bests.length = Math.min(many, bests.length);
    }
    function bar() { return bests.length < many ? Infinity : bests[bests.length - 1].total; }
    function todo(s) { return s.left.reduce(function (a, x) { return a + x; }, 0); }
    function guess(s) { var g = s.cost + todo(s) * 1.4; s.hp.forEach(function (h) { g += h <= 0 ? 1.7 : (1 - h) * 1.1; }); return g; }
    function down(s, left, a, r, o) {   // the opponent on the field has fainted: who's next
      o.left = left; o.at = -1; o.t = null; o.stay = 1;
      var to = next1({ k: o.k == null ? s.k : o.k, ord: o.ord || s.ord }, left, a, r.mv); if (to == null) { o.k = K; return o; }
      o.ord = moved({ k: o.k == null ? s.k : o.k, ord: o.ord || s.ord }, to); o.k = to; return o;
    }
    for (var turn = 0; turn < 70 && beam.length; turn++) {
      var next = [];
      beam.forEach(function (s) {
        var k = s.k, i, h, left = s.left[k], last = +gen > 4 ? null : s.t;
        if (s.at < 0) {   // free choice: the start, or after a knockout
          for (i = 0; i < n; i++) if (s.hp[i] > 0 && (s.log || lead == null || i === lead) && (A(k, i, s) || revive || left < 1)) next.push(step(s, { at: i, cost: -0.02 }));
          return;
        }
        var a = s.at, r = A(k, a, s), hurt = H[k][a];
        if (r) {   // attack once
          var w = odds(s), stay = s.stay * (1 - w.reduce(function (x, y) { return x + y[1]; }, 0)), t = kind(team[a], r.mv), hp, L2, o;
          if (w.length && stay <= 0.5001) {   // it switches, and the one coming in takes the attack
            var j = w[0][0], d = on(j, a, r); L2 = s.left.slice(); L2[j] -= d; if (L2[j] <= 0.02) L2[j] = 0;
            hp = r.boom ? put(s.hp, a, 0) : s.hp;
            o = { hp: hp, at: r.boom ? -1 : a, k: j, ord: moved(s, j), left: L2, t: d ? t : null, stay: 1, ev: { k: k, t: "foe", to: j, i: a, r: r, p: 1 - stay, was: s.left[j], left: L2[j] } };
            pay(s, a, r, j, o); next.push(step(s, L2[j] ? o : down(s, L2, a, r, o)));
          } else {
            left -= r.d * (r.lo === 1 && r.hi === 1 && r.d > 0.9 ? 1.1 : 1); var won = left <= 0.02;
            h = s.hp[a] - (won && r.first ? 0 : hurt);
            if (h < 0.05 && won && !r.first) { left = s.left[k]; won = false; }   // it goes down before it can finish the job
            if (r.boom) h = 0;
            hp = put(s.hp, a, h); var dead = hp[a] <= 0; L2 = s.left.slice(); L2[k] = won ? 0 : left;
            o = { hp: hp, left: L2, at: dead ? -1 : a, t: left < s.left[k] ? t : last, stay: stay, ev: { k: k, t: "hit", i: a, r: r, from: s.hp[a], to: hp[a], won: won, risk: w.length ? [w[0][0], 1 - stay] : null } };
            pay(s, a, r, k, o); next.push(step(s, won ? down(s, L2, a, r, o) : o));
          }
        }
        for (i = 0; i < n; i++) if (i !== a && s.hp[i] > 0 && A(k, i, s)) {   // switch: the one coming in takes the hit
          h = put(s.hp, i, s.hp[i] - H[k][i]); if (h[i] > 0) next.push(step(s, { hp: h, at: i, t: last, cost: 0.05, ev: { k: k, t: "swap", i: i, from: s.hp[i], to: h[i] } }));
        }
        if (s.used < 12) for (i = 0; i < n; i++) {   // an item, on anyone: the one in battle takes the hit
          var x, v;
          if (s.hp[i] <= 0) { if (!revive) continue; x = revive; v = 0.5; } else { if (s.hp[i] > 0.75) continue; x = heals(S, (1 - s.hp[i]) * team[i].s[0]); if (!x) continue; v = Math.min(1, s.hp[i] + x[1] / team[i].s[0]); }
          h = put(s.hp, i, v); var before = h[a]; h[a] = h[a] - hurt < 0.05 ? 0 : h[a] - hurt;
          if (i === a && h[a] <= s.hp[a]) continue;   // it would hit harder than the item heals
          next.push(step(s, { hp: h, at: h[a] <= 0 ? -1 : a, t: last, used: 1, cost: worth(x), ev: { k: k, t: "item", i: i, x: x[0], a: a, was: s.hp[i], got: v, from: before, to: h[a] } }));
        }
      });
      var seen = {}; beam = [];
      next.forEach(function (s) { if (s.k >= K) end(s); else { s.g = guess(s); far = Math.max(far, K - todo(s)); } });
      next.filter(function (s) { return s.k < K && s.hp.some(function (h) { return h > 0; }) && s.cost < bar(); }).sort(function (x, y) { return x.g - y.g; }).some(function (s) {
        var key = s.k + "," + s.at + "," + s.t + "," + Math.round(s.stay * 6) + "," + s.mk.join("") + "," + s.left.map(function (h) { return Math.ceil(h * 12); }).join(".") + "," + s.hp.map(function (h) { return Math.ceil(h * 12); }).join(".");
        if (seen[key]) return; seen[key] = 1; beam.push(s); return beam.length >= (wide || 160);
      });
    }
    function make(best) {
    var out = { team: team, S: S, P: P, steps: P.map(function () { return []; }), order: [], R: shopR, lost: !best, far: far, items: [], hp: best ? best.hp : null, pp: best ? best.pp : null, lead: best ? best.lead : null, total: best ? best.total : null, endc: best ? best.endc : null };
    if (!best) return out;
    var L = []; for (var l = best.log; l; l = l.p) L.unshift(l.e);
    var came = null;
    L.forEach(function (e) {
      var o = out.steps[e.k], p = o[o.length - 1];
      if (out.order[out.order.length - 1] !== e.k) { out.order.push(e.k); o.push(p = { t: "in", k: e.k, no: out.order.length, by: came }); } came = null;
      if (e.t === "item") out.items.push(e.x);
      if (e.t === "foe") { came = e; if (!e.left) { out.order.push(e.to); out.steps[e.to].push({ t: "in", k: e.to, no: out.order.length, by: e, out: 1 }); came = null; } }
      if (e.t === "hit" && p && p.t === "hit" && p.i === e.i) { p.to = e.to; p.n++; p.won = e.won; p.risk = e.risk || p.risk; p.pp = e.pp; } else { e.n = 1; o.push(e); }
    });
    return out;
    }
    var F1 = make(bests[0]); if (many > 1) F1.all = bests.map(make); return F1;
  }
  // The plan that's shown: every Pokémon of mine gets a try as the one sent out first (the party's order doesn't matter), and the best result wins.
  function fight(P, after, o) {
    var top = null; mine().forEach(function (_, i) { var F = battle(P, after, null, null, i, o); F.lead = i; if (!top || top.lost && (!F.lost || F.far > top.far) || !F.lost && F.total < top.total - 1e-6) top = F; });
    return top;
  }
  // ---------- the League without any items: one long run ----------
  // Ps: the opponents in order, Champion last. free: the first four can come in any order (Gen 5). Keeps the best few states per set of beaten
  // opponents, judged by how much of what's left matters against those still to come. Returns {step(): true when done, out}.
  function journey(Ps, team, o) {
    var K = Ps.length, cur = { 0: [{ hp: team.map(function () { return 1; }), pp: null, order: [], fights: [], score: 0 }] }, next = {}, jobs = [], W = {}, J = { out: null }, deep = { far: -1 };
    function size(L) { return L.reduce(function (a, q) { return a + Ps[q].length; }, 0); }
    function weights(set) {   // who's needed against the ones still to come
      if (W[set]) return W[set]; var c = team.map(function () { return 0; }), n = 0;
      Ps.forEach(function (P, q) { if (set >> q & 1) return; P.forEach(function (f) { var v = team.map(function (me) { return vs(me, f); }), m = Math.min.apply(null, v); n++; v.forEach(function (x, i) { if (x <= m + 0.7) c[i]++; }); }); });
      return (W[set] = c.map(function (x) { return 0.4 + 2 * x / Math.max(1, n); }));
    }
    function fill() {
      Object.keys(cur).forEach(function (set) {
        var L = []; if (o.order) L = [o.order[cur[set][0].order.length]]; else for (var q = 0; q < K; q++) if (!(set >> q & 1) && (q < K - 1 ? o.free || !L.length : !L.length)) L.push(q);
        L.forEach(function (q) { cur[set].forEach(function (s) { jobs.push([+set, s, q]); }); });
      });
    }
    fill();
    J.step = function () {
      var j = jobs.shift(), s = j[1], q = j[2], set = j[0] | 1 << q, F = battle(Ps[q], s.order.length < K - 1 ? "carry" : false, team, o.wide, null, { hp: s.hp, pp: s.pp, w: weights(set), many: o.keep });
      if (F.lost) { var far = size(s.order) + F.far; if (far > deep.far) deep = { far: far, order: s.order, fights: s.fights, at: q }; }
      else (F.all || [F]).forEach(function (x) { (next[set] = next[set] || []).push({ hp: x.hp, pp: x.pp, order: s.order.concat(q), fights: s.fights.concat(x), score: x.endc }); });
      if (jobs.length) return false;
      var end = next[(1 << K) - 1];
      if (end) { end.sort(function (a, b) { return a.score - b.score; }); J.out = { lost: false, order: end[0].order, fights: end[0].fights, items: [], far: size(end[0].order), team: team }; return true; }
      if (!Object.keys(next).length) { J.out = { lost: true, order: deep.order || [], fights: deep.fights || [], at: deep.at, items: [], far: deep.far, team: team }; return true; }
      Object.keys(next).forEach(function (k) {
        var seen = {}; next[k] = next[k].sort(function (a, b) { return a.score - b.score; }).filter(function (x) { var g = x.hp.map(function (h) { return Math.ceil(h * 6); }).join("."); return seen[g] ? false : (seen[g] = 1); }).slice(0, o.keep);
      });
      cur = next; next = {}; fill(); return false;
    };
    return J;
  }
  function isLeague(text) { return /^(Elite Four|Champion) /.test(text); }
  function surname(text) { return text.split(":")[0].replace(/^(Elite Four|Champion|Leader) /, ""); }
  function group(text, X) {   // the texts of the League run this trainer belongs to: same note (rematch, Challenge Mode), closest in the list
    var L = null; Object.keys(X.games).forEach(function (n) { if (!L && X.games[n].some(function (t) { return t[0] === text; })) L = X.games[n]; }); if (!L) return null;
    var i = L.findIndex(function (t) { return t[0] === text; }), best = {}, me = L[i]; if (!isLeague(text) || !/League|Ever Grande/.test(me[1])) return null;
    L.forEach(function (t, k) { if (!isLeague(t[0]) || t[2] !== me[2] || !/League|Ever Grande/.test(t[1])) return; var n = /^Champion/.test(t[0]) ? "~" : surname(t[0]), d = Math.abs(k - i); if (!best[n] || d < best[n].d) best[n] = { d: d, k: k }; });
    var o = Object.keys(best).filter(function (n) { return n !== "~"; }).map(function (n) { return best[n].k; }).sort(function (a, b) { return a - b; }); if (o.length !== 4 || !best["~"]) return null;
    return o.concat(best["~"].k).map(function (k) { return L[k][0]; });
  }
  var runs = {};   // finished runs by team and opponents
  function league(texts, X, cb) {
    var key = gen + JSON.stringify(T().m) + texts.join("|"), g = gen; if (runs[key]) return cb(runs[key]);
    var Ps = texts.map(function (t) { return party(t, X); }), J = journey(Ps, mine(), { free: free(), keep: 3, wide: 90 });
    (function go() {
      if (g !== gen || key !== gen + JSON.stringify(T().m) + texts.join("|")) return;   // changed meanwhile
      var t0 = Date.now(); while (Date.now() - t0 < 25) if (J.step()) { var r = J.out; r.texts = texts; r.Ps = Ps; runs = {}; runs[key] = r; return cb(r); }
      setTimeout(go, 0);
    })();
  }
  function every(Rn) { var P = [].concat.apply([], Rn.Ps); P.badges = Rn.Ps[0].badges; P.shop = []; P.game = Rn.Ps[0].game; return P; }
  function retry(Rn, team) {   // a quick run with another team, in the order that got furthest
    var o = Rn.order.concat(Rn.at == null ? [] : [Rn.at]); Rn.Ps.forEach(function (_, q) { if (o.indexOf(q) < 0) o.push(q); });
    var c = o.indexOf(Rn.Ps.length - 1); o.splice(c, 1); o.push(Rn.Ps.length - 1);
    var J = journey(Rn.Ps, team, { order: o, keep: 2, wide: 50 }); while (!J.step()); return J.out;
  }
  function inOrder(Rn, order) { return order.map(function (q) { return esc(surname(Rn.texts[q])); }).join(" → "); }
  function runLost(Rn) {
    return "Without items, this team would probably not make it through the League: " + (Rn.order.length ? "it beats " + Rn.order.map(function (q) { return esc(surname(Rn.texts[q])); }).join(", ").replace(/, ([^,]*)$/, " and $1") + ", then" : "it") + " loses to " + esc(surname(Rn.texts[Rn.at])) + ".";
  }
  function state(F) {   // HP and PP after a fight
    return '<p><b>After this fight:</b></p><ul>' + F.team.map(function (me, i) { var h = F.hp[i]; return h >= 1 && !ppOf(F, i) ? "" : "<li>" + face(me, 32) + "<span><b>" + esc(me.n) + "</b> " + (h <= 0 ? "has fainted" : h >= 1 ? "full HP" : "about " + Math.max(1, Math.round(h * me.s[0])) + " of " + me.s[0] + " HP") + (h > 0 && ppOf(F, i) ? '; <small class="muted">PP left: ' + ppOf(F, i) + "</small>" : "") + "</span></li>"; }).join("") + "</ul>";
  }
  function ppOf(F, i) { return F.team[i].m.map(function (m, q) { var u = F.pp[i * 4 + q]; return u && m[5] ? esc(m[0]) + " " + Math.max(0, m[5] - Math.ceil(u)) + "/" + m[5] : ""; }).filter(Boolean).join(", "); }
  function ppAll(F) { var L = F.team.map(function (me, i) { var x = F.hp[i] > 0 || !mode() ? ppOf(F, i) : ""; return x ? "<b>" + esc(me.n) + "</b> " + x : ""; }).filter(Boolean); return L.length ? '<p class="small">PP left: ' + L.join("; ") + ".</p>" : ""; }
  function starts(F) {   // who to put first in the party
    var me = F.team[F.lead];
    return !me || F.lost || F.team.length < 2 ? "" : F.lead ? "Put <b>" + esc(me.n) + "</b> first in your party" : "Start with <b>" + esc(me.n) + "</b>";
  }
  function nth(n) { return n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"); }
  function pc(h) { return h <= 0 ? "0" : Math.max(1, Math.round(h * 20) * 5) + "%"; }
  function face(me, w) { return '<img src="' + SPR + me.id + '.png" alt="" width="' + w + '" height="' + w + '">'; }
  function line(F) {   // the order in one line, when it isn't simply the party's
    return F.order.some(function (k, i) { return k !== i; }) ? "<b>Order:</b> " + F.order.map(function (k) { return esc(F.P[k].n); }).join(" → ") + ". " : "";
  }
  function chance(p) { return Math.max(5, Math.round(p * 20) * 5) + "%"; }
  function stepHtml(F, k) {   // what to do against the k-th opponent
    return F.steps[k].map(function (e) {
      var me = F.team[e.i];
      if (e.t === "in") return (e.no === 1 && starts(F) ? '<p class="bt-lead">' + starts(F) + "</p>" : "") + (F.P.length < 2 ? "" : '<p class="bt-in"><b>' + (e.by ? "Comes in " : "Sent out ") + nth(e.no) + "</b>" + (e.by ? " by a switch, " + (e.out ? "and faints to " : e.by.left < e.by.was ? "HP " + pc(e.by.left) + " after " : "unhurt by ") + esc(e.by.r.mv[0]) : "") + "</p>");
      if (e.t === "foe") return '<p class="bt-pick do">' + face(me, 28) + "<span><b>" + esc(me.n) + '</b> use <b class="bt-mv">' + esc(e.r.mv[0]) + "</b> <small>" + chance(e.p) + " chance that it has switched to " + esc(F.P[e.to].n) + " by now, which then takes the hit. If not, keep attacking</small></span></p>";
      if (e.t === "swap") return '<p class="bt-pick do">' + face(me, 28) + "<span>Switch to <b>" + esc(me.n) + "</b> <small>takes a free hit, HP " + pc(e.from) + " → " + pc(e.to) + "</small></span></p>";
      if (e.t === "item") { var a = F.team[e.a], self = e.a === e.i; return '<p class="bt-pick do">' + face(me, 28) + '<span>Use <b class="bt-mv">' + e.x + "</b> on <b>" + esc(me.n) + "</b> <small>" + (e.was > 0 ? "HP " + pc(e.was) + " → " + pc(e.got) : "back at half HP") + "; " + (self ? "the free hit leaves " + (e.to > 0 ? pc(e.to) : "it fainted") : esc(a.n) + " takes the free hit" + (e.to > 0 ? ", HP " + pc(e.to) : " and faints")) + "</small></span></p>"; }
      return '<p class="bt-pick">' + face(me, 28) + "<span><b>" + esc(me.n) + '</b> use <b class="bt-mv">' + esc(e.r.mv[0]) + "</b> <small>" + e.n + (e.n > 1 ? " turns" : " turn") + (e.from === e.to ? ", takes no damage" : ", HP " + pc(e.from) + " → " + (e.to > 0 ? pc(e.to) : "faints")) + (e.pp === 0 && e.r.mv[5] ? ", last PP" : "") + (e.risk && e.risk[1] >= 0.045 ? "; may switch to " + esc(F.P[e.risk[0]].n) + " (" + chance(e.risk[1]) + ")" : "") + "</small></span></p>";
    }).join("");
  }
  function count(L) { var n = {}; L.forEach(function (i) { n[i] = (n[i] || 0) + 1; }); return stock(0, 0, 0, 0).map(function (x) { return x[0]; }).reverse().filter(function (i) { return n[i]; }).map(function (i) { return [i, n[i]]; }); }
  function say(L) { return count(L).map(function (x) { return "<b>" + x[1] + " " + x[0] + (x[1] > 1 ? "s" : "") + "</b>"; }).join(", "); }
  function lostText(F) { return "This team would probably lose here" + (mode() ? " without items" : F.S.length ? ", even with every healing item the shops sell by now" : "") + ". The picks shown are each one's best on its own."; }

  // ---------- boxes under the walkthrough's boss tables ----------
  function block(before, cls) {
    var b = before.previousElementSibling; if (b && b.classList.contains(cls)) return b;
    b = document.createElement("section"); b.className = "bt-heal " + cls; before.parentNode.insertBefore(b, before); return b;
  }
  function bosses(root, X) {
    var W = Array.prototype.slice.call(root.querySelectorAll("[data-boss]")), isL = function (w) { return /^(Elite Four|Champion) /.test(w.dataset.boss); }, run = ++bosses.run;
    if (!mine().length) { root.querySelectorAll(".bt-heal").forEach(function (b) { b.remove(); }); return; }
    var all = [], bad = [], Lg = W.filter(isL), shopL = [], pp = null, M = mode();
    if (M === 2) W = W.filter(function (w) { return !isL(w); });
    function one(q) {
      if (run !== bosses.run) return;   // the team changed meanwhile
      if (q >= W.length) return total();
      var w = W[q], P = party(w.dataset.boss, X), L = isL(w), last = w === Lg[Lg.length - 1], who = w.dataset.boss.split(":")[0].replace(/^(Elite Four|Champion|Leader) /, "");
      if (P) {
        var carry = L && pp ? { pp: pp } : null, F = fight(P, L && !last, carry), html = "", low = F.lost && carry && !fight(P, !last).lost, rest = [], ok = true, later = [];
        w.querySelectorAll(".bt-cell").forEach(function (c, i) { if (i) c.innerHTML = F.lost ? pickHtml(P[i - 1], true) : stepHtml(F, i - 1); });
        if (F.lost) html = "<p>" + (low ? "By now your team is too low on PP to win this one. An Ether or Elixir you've found would solve it, or:" : lostText(F)) + "</p>"; else if (F.items.length) html = "<p><b>During the battle:</b> use " + say(F.items) + ".</p>";
        if (L && !F.lost && line(F)) html = "<p>" + line(F) + "</p>" + html;
        if (L) {
          shopL = P.shop; if (!F.lost) pp = F.pp; if (F.lost) bad.push(who); else all = all.concat(F.items);
          if (!F.lost && !last) {
            F.hp.forEach(function (h, i) { var r = refill(F.team[i], h, F.R), me = F.team[i]; if (!r) { ok = false; return; } if (!r.length) return; var names = r.map(function (x) { return x[0]; }); rest = rest.concat(names); later.push('<li>' + face(me, 32) + "<span><b>" + esc(me.n) + "</b> " + (h <= 0 ? "has fainted" : "has about " + Math.max(1, Math.round(h * me.s[0])) + " of " + me.s[0] + " HP") + ": " + names.join(", then ") + "</span></li>"); });
            all = all.concat(rest);
            html += later.length ? "<p><b>Before the next fight:</b> use " + say(rest) + ".</p><ul>" + later.join("") + "</ul>" + (later.length < F.team.length ? "<p>Everyone else should still be at full HP.</p>" : "") : "<p><b>Before the next fight:</b> nothing, your team should still be at full HP.</p>";
            html += ppAll(F);
          }
        }
        if (html) {
          var bx = under(w, L); bx.innerHTML = "<h4>" + (hard(F) ? "Trouble ahead" : L ? "Battle plan" : "Healing items") + (L ? ": " + esc(who) : "") + "</h4>" + html;
          if (hard(F)) advise(bx, P, L && !last, F, carry);
        } else { var e = L ? null : w.nextElementSibling; if (e && e.classList.contains("bt-after")) e.remove(); }
      }
      setTimeout(function () { one(q + 1); }, 0);
    }
    function under(w, L) {
      var next = w.nextElementSibling; if (L) while (next && !/^H[23]$/.test(next.tagName)) next = next.nextElementSibling;
      return block(next, "bt-after");
    }
    function bare() {   // the League without any items
      if (!Lg.length) return; var h = Lg[0]; while (h && h.tagName !== "H3") h = h.previousElementSibling;
      var top = block(h, "bt-bring"), texts = Lg.map(function (w) { return w.dataset.boss; }); top.innerHTML = "<h4>The whole League without items</h4><p class=\"muted\">Working it out…</p>";
      league(texts, X, function (Rn) {
        if (run !== bosses.run) return;
        Lg.forEach(function (w, i) {
          var q = Rn.order.indexOf(i), F = Rn.fights[q], P = Rn.Ps[i], who = esc(surname(texts[i]));
          w.querySelectorAll(".bt-cell").forEach(function (c, k) { if (k) c.innerHTML = q < 0 ? pickHtml(P[k - 1], true) : stepHtml(F, k - 1); });
          under(w, true).innerHTML = q < 0 ? "<h4>Trouble ahead: " + who + "</h4><p>" + (i === Rn.at ? "This is where your team would probably lose." : "Your team wouldn't get this far.") + " The picks shown are each one's best on its own.</p>" :
            "<h4>Battle plan: " + who + ", fight " + (q + 1) + " of 5</h4>" + (line(F) ? "<p>" + line(F) + "</p>" : "") + (q < 4 ? state(F) : "");
        });
        var up = Rn.lost ? 0 : Rn.fights[4].hp.filter(function (x) { return x > 0; }).length;
        top.innerHTML = "<h4>The whole League without items</h4><p>" + (Rn.lost ? runLost(Rn) : "Your team should make it, with " + up + " of " + Rn.team.length + " Pokémon still standing at the end.") + (free() && !Rn.lost ? " <b>Best order:</b> " + inOrder(Rn, Rn.order) + "." : "") +
          '</p><p class="small muted">HP, fainted Pokémon and PP carry over from fight to fight. Estimates at average damage, average IVs, no EVs and no PP Ups. Critical hits, status problems and the opponents\' own healing aren\'t counted, so aim for some room to spare.</p>';
        if (Rn.lost) advise(top, every(Rn), false, Rn, null, Rn);
      });
    }
    function total() {
      if (M === 2) return bare();
      if (!Lg.length) return;
      var h = Lg[0]; while (h && h.tagName !== "H3") h = h.previousElementSibling;
      var cost = all.reduce(function (a, i) { return a + shopL.filter(function (y) { return y[0] === i; })[0][2]; }, 0);
      block(h, "bt-bring").innerHTML = "<h4>Healing items for the whole League</h4><p>" + (all.length ? "With your team, about " + say(all) + (M ? ", all between fights (" : ", during and between fights (") + cost.toLocaleString("en-US") + " at the League's shop)." : bad.length ? "Not counted yet." : "None needed.") +
        (bad.length ? " Your team would probably lose to " + bad.join(", ").replace(/, ([^,]*)$/, " and $1") + ", so " + (bad.length > 1 ? "those fights aren't" : "that fight isn't") + " counted." : "") +
        '</p><p class="small muted">Follows the steps in the tables, starting each fight at full HP. PP aren\'t restored by these items, so they carry over. Estimates at average damage, average IVs, no EVs and no PP Ups. The order their Pokémon come out follows the game\'s own rules, so it changes if you use other Pokémon than the ones shown. Critical hits, status problems and the opponents\' own healing aren\'t counted, so bring a few extra.</p>';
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
  function advise(host, P, after, F0, o, Rn) {   // Rn: a whole League run, where P holds everyone in it
    var el = document.createElement("div"), res = [], done = false, jobs = [], E = T().m.filter(function (x) { var f = x && fighter(x); return f && f.m.length; }), base = E.map(fighter), high = Math.max.apply(null, P.map(function (f) { return f.l; })), rest = [], home = gen, note = host.querySelector(".bt-note");
    el.className = "bt-fix"; el.innerHTML = "<h4>Quickest ways to fix it</h4><p class=\"muted\">Working it out…</p>"; host.insertBefore(el, note || null);
    function test(team) { return Rn ? retry(Rn, team) : battle(P, after, team, 50, null, o); }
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
        return "<li><p>" + r.html + ' <span class="bt-min">' + mins(r.min) + '</span></p><p class="small">' + r.how + "</p>" + (r.once ? '<p class="small bt-once">' + r.once + "</p>" : "") + '<p class="small muted">Then you should ' + (Rn ? "get through the whole League" + (free() ? " (" + inOrder(Rn, r.F.order) + ")" : "") + " " : "win ") + (r.F.items.length ? "with " + say(r.F.items) + " in the battle" : "without items") + ".</p></li>";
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
    window.Walkthrough.openTeam(text, P.map(function (f) { return [String(f.id), f.y.map(function (y) { return D.types[y]; }).join("/"), weak(f), evs(f, f.base)]; }), def, document.documentElement);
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
    s += '<div class="mt-h"><b>My team</b>' + (D.games.length > 1 ? '<select data-bt="game" aria-label="Game">' + D.games.map(function (y, n) { return '<option value="' + n + '"' + (y === g ? " selected" : "") + ">" + esc(y.n) + "</option>"; }).join("") + "</select>" : "<span>" + esc(g.n) + "</span>") + '<button type="button" class="iconbtn" data-bt="close" aria-label="Close my team">✕</button></div>' + (+gen < 7 ? '<label class="mt-it">Healing items <select data-bt="items">' + ["Allowed", "None in battles", "None, League too"].map(function (n, k) { return '<option value="' + k + '"' + (k === (t.it || 0) ? " selected" : "") + ">" + n + "</option>"; }).join("") + "</select></label>" : "") + '<div class="mt-row">';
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
      if (s.dataset.bt === "items") { t.it = +s.value; changed(); }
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
  // Opens a trainer's team by the text that names it
  function openText(text) {
    var g = now();
    data(g, function (d) { if (d) trainers(g, function (X) { if (!X || now() !== g) return; set(g, d); var P = party(text, X); if (P) show(text, P); }); });
  }
  window.Battle = { open: openText, popup: popup, tables: tables, _: { damage: damage, plan: plan, mine: mine, party: party, battle: battle, fight: fight, journey: journey, group: group, league: league, retry: retry, mode: mode, starts: starts, sendOut: sendOut, switches: switches, raw: raw, fighter: fighter, expAt: expAt } };
})();
