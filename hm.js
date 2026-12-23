// "HM helpers" in the Moves tab: the fewest Pokémon that know every HM you need, at most four each (Gens 3 to 6).
// Uses the builder's data (Builder.data) and the ticked slots (Builder.ticked). Choices live in localStorage["livingdex:hm"].
(function () {
  "use strict";
  var KEY = "livingdex:hm", SPR = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
  var opt = load(), box = null, gen = "", rows = [], D = null, G = null, team = [], C = [], need = 0, HM = [];
  function load() { var o; try { o = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { o = {}; } return Object.assign({ game: {}, skip: {}, mine: false, evo: true, leg: false, starter: true }, o); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(opt)); } catch (e) { /* ignore */ } }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function lists(g) {   // the TM lists that have HMs: [index in TMS, name, rows]
    return (window.TMS[g] || []).map(function (L, i) { return [i, L.n, L.rows.filter(function (r) { return /^HM/.test(r[0]); }).sort(function (a, b) { return a[0] < b[0] ? -1 : 1; })]; }).filter(function (x) { return x[2].length; });
  }
  function bits(x) { var n = 0; for (; x; x &= x - 1) n++; return n; }
  function names(mask) { return HM.filter(function (h, k) { return mask >> k & 1; }).map(function (h) { return h[1]; }); }
  function join(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function skipKey() { return gen + "/" + G.n; }

  // ---------- who can help ----------
  function root(i) { while (D.mon[i][7] >= 0) i = D.mon[i][7]; return i; }
  function starter(i) { var r = root(i), k = -1; G.start.forEach(function (L, n) { if (L.indexOf(r) >= 0) k = n; }); return k; }
  // Badges you have when you can first catch, get or evolve it in this game; 99 = never.
  function stage(i, seen) {
    var b = 99, m = D.mon[i]; (G.src[i] || []).forEach(function (x) { b = Math.min(b, x[0]); });
    if (m[7] < 0 && starter(i) >= 0) b = 0;
    if (m[7] >= 0 && m[9] & 16) b = Math.min(b, Math.max(stage(m[7]), typeof G.evo[i] === "number" ? G.evo[i] : 0));
    return b;
  }
  function wild(i) { return (G.src[i] || []).reduce(function (b, x) { return Math.min(b, x[0]); }, 99); }
  function mask(i) {
    var s = G.learn[i] && G.learn[i][1] || "", o = 0, k, m;
    for (k = 0; k < s.length; k += 2) { m = G.moves[parseInt(s.substr(k, 2), 36)][0]; HM.forEach(function (h, n) { if (h[1] === m) o |= 1 << n; }); }
    return o;
  }
  // Effort to evolve: a bit per step, more when the level is high.
  function effort(steps) { var lv = 0; steps.forEach(function (s) { var m = /Lv\. (\d+)/.exec(D.mon[s][8]); if (m) lv = Math.max(lv, +m[1]); }); return steps.length + lv * lv / 400; }
  function candidates() {   // [{i, mask, cost, from, steps, badge, st}]
    var out = [], best = {};
    function add(i, from, steps, cost) {
      var m = D.mon[i], k = mask(i) & need; if (!k || !opt.leg && m[9] & 3) return;
      var s = starter(i), c = { i: i, m: k, from: from, steps: steps, st: s, badge: stage(i), root: root(i), cost: cost - bits(k) * 0.05 + (m[9] & 3 ? 4 : 0) };
      if (!best[i] || best[i].cost > c.cost) best[i] = c;
    }
    if (opt.mine) window.Builder.ticked(gen, D, rows).forEach(function (b) {
      (function go(i, steps) {
        if (G.learn[i]) add(i, b, steps, (steps.length ? 2 : 0) + effort(steps) + stage(i) * 0.01);
        if (opt.evo) D.mon.forEach(function (m, k) { if (m[7] === i && m[9] & 16 && G.learn[k]) go(k, steps.concat(k)); });
      })(b, []);
    });
    else D.mon.forEach(function (m, i) {
      if (!G.learn[i]) return; var s = stage(i), w = wild(i), steps = [], j = i; if (s > 90) return;
      if (starter(i) >= 0 && !opt.starter) return;
      if (w > s) while (j >= 0 && wild(j) > s && D.mon[j][7] >= 0) { steps.unshift(j); j = D.mon[j][7]; }   // earlier by evolving
      add(i, j, steps, Math.min(s, 9) + effort(steps) + (starter(i) >= 0 ? 2.5 : 0));
    });
    Object.keys(best).forEach(function (k) { out.push(best[k]); });
    return out.sort(function (a, b) { return a.cost - b.cost; });
  }

  // ---------- the fewest that cover everything ----------
  // Gives every HM in `all` to one Pokémon, four at most each; null if that can't be done. The first ones are filled first, so the last keeps the most free moves.
  function share(T, all) {
    var L = HM.map(function (_, k) { return k; }).filter(function (k) { return all >> k & 1; }), n = T.map(function () { return 0; }), o = T.map(function () { return 0; });
    L.sort(function (a, b) { var f = function (k) { return T.filter(function (t) { return t.m >> k & 1; }).length; }; return f(a) - f(b); });
    return (function put(x) {
      if (x === L.length) return true;
      for (var t = 0; t < T.length; t++) if (T[t].m >> L[x] & 1 && n[t] < 4) { n[t]++; o[t] |= 1 << L[x]; if (put(x + 1)) return true; n[t]--; o[t] &= ~(1 << L[x]); }
      return false;
    })(0) ? o : null;
  }
  function fits(T) {   // one of each line, and only one starter unless they're already in your boxes
    var r = {}, s = {}; return T.every(function (t) { var a = r[t.root], b = !opt.mine && t.st >= 0 && s[t.st]; r[t.root] = 1; if (t.st >= 0) s[t.st] = 1; return !a && !b; });
  }
  function solve(all) {
    var by = {}, K; C.forEach(function (c) { var m = c.m & all; if (m) (by[m] = by[m] || []).push(c); });
    K = Object.keys(by).map(Number);
    for (var size = Math.max(1, Math.ceil(bits(all) / 4)); size <= 8; size++) {
      var M = K; if (size > 2) M = K.filter(function (a) { return !K.some(function (b) { return b !== a && (a & b) === a && (size > 3 || by[b][0].cost <= by[a][0].cost); }); });
      var found = [], pick = [];
      (function go(from, have, cost) {
        var left = size - pick.length;
        if (!left) { if (have === all) found.push([cost, pick.slice()]); return; }
        if (bits(all & ~have) > left * 8) return;
        for (var x = from; x < M.length; x++) { pick.push(M[x]); go(x, have | M[x], cost + by[M[x]][0].cost); pick.pop(); }
      })(0, 0, 0);
      found.sort(function (a, b) { return a[0] - b[0]; });
      var best = null, bc = 1e9;
      for (var f = 0; f < found.length && found[f][0] < bc; f++) {
        if (!share(found[f][1].map(function (m) { return { m: m }; }), all)) continue;
        (function fill(k, T, cost) {   // cheapest Pokémon for these move sets that go together
          if (cost >= bc) return;
          if (k === size) { bc = cost; best = T.slice(); return; }
          by[found[f][1][k]].slice(0, 12).some(function (c) { T.push(c); if (fits(T)) fill(k + 1, T, cost + c.cost); T.pop(); return cost + c.cost >= bc; });
        })(0, [], 0);
      }
      if (best) return best;
    }
    return [];
  }

  // ---------- page ----------
  function when(b) { return b > G.badges.length ? "after the League" : b ? "with " + b + " badge" + (b > 1 ? "s" : "") : "before the first badge"; }
  function solveAll() {
    C = candidates(); var can = 0; C.forEach(function (c) { can |= c.m; });
    team = can & need ? solve(can & need) : []; show(can);
  }
  function show(can) {
    var out = box.querySelector(".hm-out"), miss = need & ~can, all = need & can, who = opt.mine ? "your collected Pokémon" : "the Pokémon in this game";
    if (!need) { out.innerHTML = "<p>Nothing to teach: you've left out every HM.</p>"; return; }
    if (opt.mine && !window.Builder.ticked(gen, D, rows).length) { out.innerHTML = '<p>Nothing is ticked in this generation yet. Mark Pokémon as collected in the <a href="#gen' + gen + '/tracker">Tracker</a>, or turn off “Only Pokémon I\'ve collected”.</p>'; return; }
    team.sort(function (a, b) { return bits(b.m & all) - bits(a.m & all); });
    var S = share(team, all) || [], h = miss ? '<p class="bd-warn">None of ' + who + " can learn " + join(names(miss)) + (opt.mine && !opt.evo ? ", at least without evolving" : "") + ".</p>" : "";
    if (team.length) h += '<p role="status"><strong>' + (team.length === 1 ? "One Pokémon is" : team.length + " Pokémon are") + " enough</strong> for " + (names(all).length > 1 ? "these " + names(all).length + " HMs" : names(all)[0]) + "." + (team.length > 1 && bits(all) > 4 * (team.length - 1) ? " It can't be done with fewer: each knows four moves." : "") + "</p>";
    h += '<div class="bd-team hm-team">' + team.map(function (t, k) {
      var m = D.mon[t.i], mine = names(S[k]), more = names(t.m & all & ~S[k]), b = D.mon[t.from], alt = C.filter(function (c) {
        if (c === t || team.indexOf(c) >= 0) return false;
        var T = team.slice(); T[k] = c; return fits(T) && share(T, all);
      });
      return '<section class="bd-card"><div class="bd-head"><img src="' + SPR + m[0] + '.png" width="96" height="96" alt=""><div><h3>' + esc(m[2]) + '</h3><p class="small">' +
        (opt.mine ? "In your box: <strong>" + esc(b[2]) + "</strong>." : "First available " + when(t.badge) + (t.st >= 0 ? ", if it's your starter" : "") + ".") +
        (t.steps.length ? (opt.mine ? "" : " Start with " + esc(b[2]) + ".") + " To evolve it: " + t.steps.map(function (s) { return esc(D.mon[s][8] || "see Bulbapedia"); }).join(", then ") + "." : "") + "</p></div></div>" +
        '<p class="hm-moves">' + HM.filter(function (_, n) { return S[k] >> n & 1; }).map(function (r) { return '<a href="#gen' + gen + "/moves/" + r.li + "_" + window.Moves.slug(r[1]) + '">' + esc(r[1]) + "</a>"; }).join("") + "</p>" +
        '<p class="small">' + (mine.length < 4 ? (4 - mine.length) + " move" + (mine.length === 3 ? "" : "s") + " free." : "No free moves.") + (more.length ? " Can also learn " + join(more) + "." : "") + "</p>" +
        (alt.length ? '<details class="hm-alt"' + (alt.length < 9 ? " open" : "") + "><summary>" + alt.length + " that can take its place</summary><div>" + alt.slice(0, 60).map(function (c) { return '<button type="button" data-swap="' + k + "," + c.i + '" title="' + esc(names(c.m & all).join(", ")) + '"><img src="' + SPR + D.mon[c.i][0] + '.png" width="32" height="32" alt="" loading="lazy">' + esc(D.mon[c.i][2]) + (c.steps.length && opt.mine ? " <span class=\"muted\">from " + esc(D.mon[c.from][2]) + "</span>" : "") + "</button>"; }).join("") + (alt.length > 60 ? "<span class=\"muted small\">and " + (alt.length - 60) + " more</span>" : "") + "</div></details>" : '<p class="small muted">Nothing else can take its place.</p>') + "</section>";
    }).join("") + "</div>";
    out.innerHTML = h;
    out.querySelectorAll("img").forEach(function (g) { g.addEventListener("error", function () { g.style.visibility = "hidden"; }); });
  }
  function draw() {
    var L = lists(gen), li = L[opt.game[gen] || 0] || L[0]; G = D.games.filter(function (g) { return g.n === li[1]; })[0];
    HM = li[2]; HM.forEach(function (r) { r.li = li[0]; });
    var skip = opt.skip[skipKey()] || []; need = 0; HM.forEach(function (r, k) { if (skip.indexOf(r[1]) < 0) need |= 1 << k; });
    box.innerHTML = (L.length > 1 ? '<div class="bd-form"><label>Game<select data-hm="game">' + L.map(function (x, i) { return '<option value="' + i + '"' + (x === li ? " selected" : "") + ">" + esc(x[1]) + "</option>"; }).join("") + "</select></label></div>" : "") +
      '<fieldset><legend>HMs you need</legend><div class="bd-seg" role="group" aria-label="HMs you need">' + HM.map(function (r, k) { return '<button type="button" data-hmove="' + esc(r[1]) + '" aria-pressed="' + !!(need >> k & 1) + '">' + esc(r[1]) + "</button>"; }).join("") + '</div><p class="small muted">Tap one to leave it out' + (+gen < 5 ? ", for example if another team member already knows it. " + (gen === "4" ? "Defog only" : "Flash only") + " makes " + (gen === "4" ? "fog" : "dark caves") + " easier." : ", for example if another team member already knows it.") + "</p></fieldset>" +
      '<p class="hm-opts"><label class="bd-check"><input type="checkbox" data-hm="mine"' + (opt.mine ? " checked" : "") + "> Only Pokémon I've collected</label>" +
      (opt.mine ? '<label class="bd-check"><input type="checkbox" data-hm="evo"' + (opt.evo ? " checked" : "") + "> I can evolve them</label>" : '<label class="bd-check"><input type="checkbox" data-hm="starter"' + (opt.starter ? " checked" : "") + "> Include starters</label>") +
      '<label class="bd-check"><input type="checkbox" data-hm="leg"' + (opt.leg ? " checked" : "") + '> Include legendaries</label></p><div class="hm-out"></div>';
    solveAll();
  }
  window.HM = {
    html: function (g) {
      var a = '<h2 id="mv-hm">HM helpers</h2>';
      if (!lists(g).length) return a + "<p>" + { 7: "Alola has no HMs: Poké Ride does it all, so your team can use any moves.", 8: "There are no HMs in these games: the Rotom Bike and the ride Pokémon of Hisui take you everywhere.", 9: "Paldea has no HMs: Koraidon or Miraidon takes you everywhere." }[g] + "</p>";
      return a + "<p>The fewest Pokémon that can carry every HM you need, so the rest of your team stays free to battle. HM moves can't be overwritten: the <a href=\"#gen" + g + "/moves/reminder\">Move Deleter</a> removes them.</p><div class=\"hm\"><p class=\"muted\">Loading…</p></div>";
    },
    wire: function (el, g, r) {
      box = el.querySelector(".hm"); gen = g; rows = r; D = null; if (!box) return; var me = box;
      window.Builder.data(g, function (x) { if (box !== me) return; if (!x) { me.innerHTML = "<p>This didn't load. Check your connection and reload the page.</p>"; return; } D = x; draw(); });
      box.addEventListener("click", function (e) {
        var h = e.target.closest("[data-hmove]"), s = e.target.closest("[data-swap]");
        if (h) { var k = skipKey(), L = opt.skip[k] || [], n = h.dataset.hmove, at = L.indexOf(n); if (at < 0) L.push(n); else L.splice(at, 1); opt.skip[k] = L; save(); draw(); box.querySelector('[data-hmove="' + n + '"]').focus({ preventScroll: true }); }
        if (s) { var q = s.dataset.swap.split(","), can = 0; C.forEach(function (c) { can |= c.m; }); team[+q[0]] = C.filter(function (c) { return c.i === +q[1]; })[0]; show(can); }
      });
      box.addEventListener("change", function (e) {
        var k = e.target.dataset.hm; if (!k) return;
        if (k === "game") opt.game[gen] = +e.target.value; else opt[k] = e.target.checked;
        save(); draw(); box.querySelector('[data-hm="' + k + '"]').focus({ preventScroll: true });
      });
    },
    refresh: function () { if (box && D && opt.mine) draw(); }   // ticks may have changed in the tracker
  };
})();
