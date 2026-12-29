(function () {
  "use strict";
  var DEX = window.DEX;
  var GENS = Object.keys(DEX).sort(function (a, b) { return a - b; });
  var $ = function (id) { return document.getElementById(id); };
  var state = { gen: GENS[0], view: "guide" };

  // ---------- storage (wrapped: storage can be unavailable) ----------
  function key(g) { return "livingdex:gen" + g; }
  function load(g) {
    try { return JSON.parse(localStorage.getItem(key(g)) || "{}"); } catch (e) { return {}; }
  }
  function save(g, obj) {
    try { localStorage.setItem(key(g), JSON.stringify(obj)); } catch (e) { /* ignore */ }
  }
  // A row's id stays stable even if rows are reordered later.
  function rowId(r) { return [r[0], r[1], r[2], r[3]].join("|"); }

  // ---------- links ----------
  function bulba(name) {
    return "https://bulbapedia.bulbagarden.net/wiki/" +
      encodeURIComponent(name.replace(/ /g, "_")).replace(/%3A/g, ":") + "_(Pok%C3%A9mon)";
  }
  // Serebii PokéArth page for the first place named in a "Where" cell.
  var KITAKAMI = /\b(Kitakami|Mossui|Apple Hills|Reveler's Road|Oni Mountain|Chilling Waterhead|Infernal Pass|Crystal Pool|Wistful Fields|Paradise Barrens|Timeless Woods|Fellhorn Gorge|Loyalty Plaza|Dreaded Den|Oni's Maw|Kitakami Hall|Mossfell Confluence|Kitakami Wilds)\b/i;
  var TERARIUM = /\b(Terarium|Savanna Biome|Coastal Biome|Canyon Biome|Polar Biome|Central Plaza|Blueberry Academy)\b/i;
  var HISUI = /\b(Fieldlands|Mirelands|Coastlands|Highlands|Icelands|Jubilife Village|Ancient Retreat)\b/i;
  var NUMWORD = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  function pokearthDir(gen, place, cart) {
    if (KITAKAMI.test(place)) return "kitakami";
    if (TERARIUM.test(place)) return "terarium";
    if (gen === "8" && (cart === "LA" || HISUI.test(place))) return "hisui";
    return { 3: "hoenn/3rd", 4: "sinnoh/4th", 5: "unova", 6: "kalos", 7: "alola", 8: "galar", 9: "paldea" }[gen] || "";
  }
  var PLACE_WORD = /^(Route|Routes|Cave|Forest|Island|City|Town|Lake|Mountain|Mt\.|Province|Desert|Woods|Tower|Meadow|Ruins|Beach|Bay|Falls|Field|Fields|Tangle|Wilderness|Village|Garden|Paradise|Marsh|Hill|Hills|Jungle|Canyon|Grove|Temple|Shrine|Chasm|Passage|Castle|Mine|Resort|Ranch|Outskirts|Tunnel|Underpass|Pillar|Sewers|Windworks|Cavern|Fieldlands|Coastlands|Mirelands|Highlands|Icelands|Mirror|Zero|Kitakami|Terarium|Biome|Hollow|Megamart|Wilds|Gorge|Pass|Road|Plaza|Den|Waterhead|Barrens|Pool|Lab|Park|Mount|Path|Tomb|Chateau|Hotel|Sea|Crater|Ruin|Plant|Weald|Moor)$/;
  var REGION_ONLY = { kitakami: 1, terarium: 1 };
  // Places Serebii files under another page ("" = no page; try the next place in the cell).
  var SLUG_FIX = {
    "hoenn/3rd": { desertruins: "route111", islandcave: "route105", ancienttomb: "route120" },
    "sinnoh/4th": { ruinmaniaccave: "ruinsmaniac'scave", hallowedtower: "", oldchateautv: "oldchateau" },
    unova: { libertypass: "libertygarden" },
    kalos: { ambrettefossillab: "ambrettetown" },
    alola: { poniisland: "", paniolaranchnursery: "paniolaranch" },
    paldea: { grasswithershrine: "southprovinceareaone", icerendshrine: "westprovinceareaone",
      groundblightshrine: "socarrattrail", firescourgeshrine: "northprovinceareatwo" }
  };
  function placeName(part) {
    var rr = part.match(/\bRoutes? (\d+)/);
    if (rr) return "Route " + rr[1];
    var w = part.split(/\s+/), k = -1;
    for (var i = 0; i < w.length; i++) if (PLACE_WORD.test(w[i])) { k = i; break; }
    if (k < 0) return "";
    var cap = function (t) { return /^[A-Z0-9][\w'’.-]*$/.test(t) && t.indexOf("/") < 0 && !/^B?\d+F$/.test(t); };
    var STOP = /^(In-game|Story|Gift|Surf|Surfing|Fishing|Dive|Egg|Catch|Breed|DNS|Starter|Trade|Roams|Legends|Second|Crown|Tundra|Isle|Armor|Teal|Mask|Then|Rare)$/;
    var s = k, e = k;
    while (s > 0 && cap(w[s - 1]) && !STOP.test(w[s - 1])) s--;
    if (s > 0 && /^(of|the)$/.test(w[s - 1]) && s > 1 && cap(w[s - 2])) s -= 2;
    while (e + 1 < w.length) {
      if (cap(w[e + 1]) && !STOP.test(w[e + 1])) { e++; continue; }
      if (/^(of|the)$/.test(w[e + 1]) && e + 2 < w.length && (cap(w[e + 2]) || w[e + 2] === "the")) { e++; continue; }
      break;
    }
    var name = w.slice(s, e + 1).join(" ").replace(/[.,]$/, "");
    var rm = name.match(/\bRoutes? (\d+)/);
    if (rm) return "Route " + rm[1];
    if (/Province$/.test(name)) name += " Area One";            // Serebii splits provinces into areas
    if (w.length && name.split(" ").length < 2 && !/^(Kitakami|Terarium)$/.test(name)) return "";  // "Mines", "Lake"…
    return name;
  }
  function placeLink(where, cart) {
    where = where.replace(/Province\s*\(\s*Areas?\s+(\w+)[^)]*\)/gi, "Province Area $1")
      .replace(/Province\s+Areas\s+(\w+)[–-]\w+/gi, "Province Area $1")
      .replace(/\bArea (\d+)\b/gi, function (_, n) { return "Area " + (NUMWORD[+n] || n); });
    var parts = where.split(/[;(),]| \/ | or |—|→|:/).map(function (s) { return s.trim(); });
    for (var i = 0; i < parts.length; i++) {
      var name = placeName(parts[i]);
      if (!name) continue;
      // Serebii slugs keep apostrophes, dots and hyphens: n'scastle, mt.pyre, split-decisionruins.
      var slug = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'").replace(/[^a-z0-9'.-]/g, "");
      var dir = pokearthDir(state.gen, name, cart);
      if (!slug || !dir) return "";
      var fix = SLUG_FIX[dir] && SLUG_FIX[dir][slug.replace(/[^a-z0-9]/g, "")];
      if (fix === "") continue;
      if (fix) slug = fix;
      return "https://www.serebii.net/pokearth/" + dir + "/" + (REGION_ONLY[slug] ? "" : slug + ".shtml");
    }
    return "";
  }


  // ---------- gender ratio ----------
  // Female chance in eighths per National Dex number (PokeAPI gender_rate), x = genderless.
  // #916 Oinkologne fixed to 4: PokeAPI lists only its male form's rate.
  var GENDER_RATE = "11111111144444444444444444448880006666664444444444444444422444222222444444444444xx44444444444444444xx444400444448484444xx4482240444x1111x111111xxx444xx1111111114444444444446611444444444444444444411444x4444444664444444444464444444444x440082288xxx444xxx1111111114444444444444444444444444444444x44422646644444444444084444444444444444444444xx4444xx11114444444444444444444416444xxxxxx80xxxxx1111111114444444444441111480184444444444444466444xx448444441114444444444444x44422141144x0448xxxxxx4xx8xxxxxx11111111144444441111114444444444444442224440044444444884444444444444411114411666664444444444444444444444xxx4444444444444x444444xx44400884444444xxx00xx0xxxx11111111144444444778884444444444444444444444441111144x444444444444xxxxxx11111111144444444446444444444444444184488864444444xxx444444x444xxxxxxxxxxxxxxxxxxxxxxxxx11111111144444444444444444444444444444444444xx88800044644488x444444444xxxx4444xxx11xxxxxx4444448111111111444444444xx4444444444444444444444444444444888444444444444444444444444xxxxxxxxxxxx444xxxxxxxxxxxx4xx000844xxxx4x";
  var SPECIES_NUM = {};
  GENS.forEach(function (g) { DEX[g].rows.concat(DEX[g].unob).forEach(function (r) { SPECIES_NUM[r[1]] = +r[0]; }); });
  var SPECIES_RE = new RegExp("(?:^|[^\\w])(" + Object.keys(SPECIES_NUM).sort(function (a, b) { return b.length - a.length; })
    .map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")(?![\\w])");
  function ratioText(num) {
    var c = GENDER_RATE.charAt(num - 1);
    if (!c || c === "?") return "";
    if (c === "x") return "Genderless";
    if (c === "0") return "♂ only";
    if (c === "8") return "♀ only";
    var f = +c * 12.5;
    return "♂\u00a0" + (100 - f) + "% · ♀\u00a0" + f + "%";
  }
  // Ratio of the row's Pokémon, plus the boxed species' ratio when that differs (Ralts for Gallade, Burmy for Mothim…).
  function genderCell(r) {
    var own = ratioText(+r[0]);
    var m = SPECIES_RE.exec(r[3] || ""), boxNum = m ? SPECIES_NUM[m[1]] : 0;
    var box = boxNum && boxNum !== +r[0] ? ratioText(boxNum) : "";
    var html = esc(own);
    if (box && box !== own) html += '<span class="g-box">' + esc(m[1]) + ": " + esc(box) + "</span>";
    return html;
  }

  // EVs each species gives when you defeat it (yields.js), for the row's Pokémon and for the boxed one when that differs.
  var STATS = ["HP", "Attack", "Defense", "Sp. Atk", "Sp. Def", "Speed"];
  function evText(num, form) {
    var Y = window.YIELDS || {}, own = Y[state.gen] || {}, all = Y.all || {}, v = (form && all[num + "|" + form]) || own[num] || all[num];
    if (!v) return "";
    return STATS.map(function (s, k) { return +v[k] ? v[k] + " " + s : ""; }).filter(Boolean).join(", ");
  }
  function evYieldCell(r) {
    if (r[5] === "LA") return '<td class="ev empty" data-k="EVs given"></td>';   // no EVs in that game
    var own = evText(+r[0], r[7] && r[7].f), m = SPECIES_RE.exec(r[3] || ""), n = m ? SPECIES_NUM[m[1]] : 0, box = n && n !== +r[0] ? evText(n) : "";
    return '<td class="ev" data-k="EVs given">' + esc(own) + (box && box !== own ? '<span class="g-box">' + esc(m[1]) + ": " + esc(box) + "</span>" : "") + "</td>";
  }

  // How the row's Pokémon evolves from its pre-evolution (evolutions.js), by form when the form evolves differently.
  var EVO = window.EVOLUTIONS || {};
  function evoCell(r) {
    var f = r[7] && r[7].f, t = (f && EVO[+r[0] + "|" + f]) || EVO[+r[0]];
    if (!t) return '<td class="evo empty" data-k="Evolution"></td>';
    var i = t.indexOf(": ");
    return '<td class="evo" data-k="Evolution">' + (i > 0 ? '<span class="evo-from">' + esc(t.slice(0, i)) + "</span> " + esc(t.slice(i + 2)) : esc(t)) + "</td>";
  }

  // Wild encounter rates in the row's suggested places (encounters.js; Gens 3–8 Sword/Shield only).
  var ENC = window.ENCOUNTERS || {};
  // Quickest way to the row's place (travel.js): a species entry wins over a place entry; "*" ends a prefix.
  function wayTo(r) {
    var T = (window.TRAVEL || {})[state.gen], k;
    if (!T) return null;
    for (k in T.mon) if (k.split(", ").indexOf(r[1]) >= 0) return T.mon[k];
    if (T.where[r[4]]) return T.where[r[4]];
    for (k in T.where) if (/\*$/.test(k) && r[4].indexOf(k.slice(0, -1)) === 0) return T.where[k];
    return null;
  }
  // Pokémon with a method of their own link to their section in the Walkthrough tab (special.js).
  function howLine(r) {
    var s = window.Walkthrough.special(state.gen, r[1], r[2]);
    return s ? '<a class="how" href="#gen' + state.gen + "/walkthrough/" + s.id + '" aria-label="How to get ' + esc(r[1]) + ', step by step">How to get it</a>' : "";
  }
  function wayLine(r) {
    var w = wayTo(r);
    return w ? '<span class="way"><b>Get there:</b> ' + esc(w[0]) + "." + (w[1] ? ' <span class="steps">' + (w[1] < 10 ? "A few" : "About " + Math.round(w[1] / 5) * 5) + " steps.</span>" : "")
      + (window.Walkthrough.hasRoute(state.gen, w[0]) ? ' <button type="button" class="way-btn" data-route="' + esc(rowId(r)) + '" aria-label="Show the route to ' + esc(r[1]) + ' on a map">Show route</button>' : "") + "</span>" : "";
  }
  function encCell(id, toks) {
    var lines = ENC[id];
    if (!lines || !lines.length) return '<td class="enc empty" data-k="Encounter rate"></td>';
    return '<td class="enc" data-k="Encounter rate">' + lines.map(function (l) {
      var i = l.indexOf(": ");
      return '<span class="enc-line">' + (i > 0 ? "<b>" + hl(l.slice(0, i), toks) + "</b> " + esc(l.slice(i + 2)) : esc(l)) + "</span>";
    }).join("") + "</td>";
  }

  function dexNo(n) { n = String(+n); return n.length < 4 ? ("000" + n).slice(-4) : n; }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // ---------- gen picker ----------
  GENS.forEach(function (g) {
    var o = document.createElement("option");
    o.value = g;
    o.textContent = DEX[g].label + " — " + DEX[g].region;
    $("gen").appendChild(o);
  });
  $("gen").addEventListener("change", function () { go(this.value, state.view); });

  // ---------- tabs ----------
  document.querySelectorAll(".tabs button").forEach(function (b) {
    b.addEventListener("click", function () { go(state.gen, b.dataset.view); });
  });

  function go(gen, view) {
    location.hash = "gen" + gen + (view === "guide" ? "" : "/" + view);
  }
  function fromHash() {
    var m = /gen(\d+)(?:\/(tracker|walkthrough|places|seen|money|moves|builder)(?:\/(\w+))?)?/.exec(location.hash);
    var g = m && DEX[m[1]] ? m[1] : (state.gen || GENS[0]);
    var v = m && m[2] || "guide";
    if (v === "walkthrough" && !Walkthrough.has(g)) v = "guide";
    if (v === "seen" && !Seen.has(g)) v = "guide";
    var genChanged = g !== state.gen || !$("guide").innerHTML;
    // Guide and Tracker each keep their own scroll position (per gen), saved across reloads.
    if (booted) rememberScroll();
    var viewChanged = v !== state.view;
    state.gen = g; state.view = v;
    $("gen").value = g;
    $("games").textContent = DEX[g].games;
    document.title = DEX[g].label + " " + DEX[g].region + " — Living Dex Guide";
    $("tab-guide").setAttribute("aria-selected", v === "guide");
    $("tab-tracker").setAttribute("aria-selected", v === "tracker");
    $("tab-walkthrough").setAttribute("aria-selected", v === "walkthrough");
    $("tab-walkthrough").hidden = !Walkthrough.has(g);
    $("view-walkthrough").hidden = v !== "walkthrough";
    ["places", "seen", "money", "moves", "builder"].forEach(function (t) {
      $("tab-" + t).setAttribute("aria-selected", v === t);
      $("view-" + t).hidden = v !== t;
    });
    $("tab-seen").hidden = !Seen.has(g);
    $("boxes-sec").hidden = v !== "guide" && v !== "tracker";
    $("view-guide").hidden = v !== "guide";
    $("view-tracker").hidden = v !== "tracker";
    if (genChanged) { walkGen = null; $("walk").innerHTML = ""; renderGuide(); fillCarts(); renderBoxes(); }
    renderTracker();
    if (v === "walkthrough") renderWalk();
    if (v === "money" || v === "moves") renderExtra(v);
    if (v === "places") Places.render($("places"), g, function (name, cart) {   // only pages the tracker already links to: those addresses are known to exist
      var u = placeLink(name, cart); return u && DEX[state.gen].rows.some(function (r) { return placeLink(r[4] || "", r[5]) === u; }) ? u : "";
    });
    if (v === "seen") Seen.render($("seen"), g);
    if (v === "builder") Builder.render($("builder"), g, DEX[g].rows.map(function (r) { return [r, rowId(r)]; }));
    if (genChanged || viewChanged || !booted) {
      if (!restoreScroll(g + "/" + v)) {
        // first visit: start at the top of this view, below the boxes, if already scrolled past them
        var top = $("view-" + v).getBoundingClientRect().top + window.scrollY - 120;
        window.scrollTo(0, !genChanged && window.scrollY > top ? top : 0);
      }
    }
    if (v === "walkthrough" && walkGen === g) jumpTo();
    if (v === "moves" && m && m[3]) Moves.jump($("moves"), g, m[3]);
    booted = true;
    saveScroll();
  }

  // ---------- scroll memory ----------
  // livingdex:scroll = {last: "gen/view", pos: {"gen/view": {y, a: anchor, o: offset}}}.
  // The anchor is the tracker row (by row id) or guide block (by index) at the top of the screen, so the
  // spot survives layout changes like collapsed boxes or a different window width; y is the fallback.
  var booted = false, userScrolled = false;
  var scrollMem = (function () {
    try { var x = JSON.parse(localStorage.getItem("livingdex:scroll") || "{}"); x.pos = x.pos || {}; return x; }
    catch (e) { return { pos: {} }; }
  })();
  function headerBottom() { var t = document.querySelector(".top"); return t ? Math.max(0, t.getBoundingClientRect().bottom) : 0; }
  function anchorEls(view) {
    return view === "tracker" ? $("rows").querySelectorAll("tr") : view === "walkthrough" ? $("walk").querySelectorAll(":scope > :not(.bt-heal)")   // those boxes come and go with your team
      : $(view).children;
  }
  function anchorKey(view, el, i) {
    if (view === "tracker") { var c = el.querySelector("input[data-id]"); return c ? "r:" + c.dataset.id : null; }
    return "g:" + i;
  }
  function rememberScroll() {
    var view = state.view, els = anchorEls(view), hb = headerBottom(), pos = { y: window.scrollY };
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect();
      if (r.height && r.bottom > hb + 1) {
        var k = anchorKey(view, els[i], i);
        if (k) { pos.a = k; pos.o = Math.round(r.top - hb); }
        break;
      }
    }
    if (window.scrollY < 40) delete pos.a;  // at the very top: just come back to the top
    scrollMem.pos[state.gen + "/" + view] = pos;
    scrollMem.last = state.gen + "/" + view;
  }
  function saveScroll() {
    try { localStorage.setItem("livingdex:scroll", JSON.stringify(scrollMem)); } catch (e) { /* ignore */ }
  }
  function restoreScroll(key) {
    var pos = scrollMem.pos[key];
    if (!pos) return false;
    var view = key.split("/")[1], el = null;
    if (pos.a) {
      var els = anchorEls(view);
      for (var i = 0; i < els.length && !el; i++) if (anchorKey(view, els[i], i) === pos.a) el = els[i];
    }
    if (el && el.getBoundingClientRect().height) {
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - headerBottom() - (pos.o || 0));
    } else {
      window.scrollTo(0, pos.y || 0);
    }
    return true;
  }
  var scrollTimer = null;
  window.addEventListener("scroll", function () {
    if (!booted) return;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () { rememberScroll(); saveScroll(); }, 200);
  }, { passive: true });
  window.addEventListener("pagehide", function () { if (booted) { rememberScroll(); saveScroll(); } });
  ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (t) {
    window.addEventListener(t, function () { userScrolled = true; }, { passive: true });
  });
  // Late layout shifts (web fonts, images) can move things after the first restore; redo it until the user scrolls.
  function settle() { if (!userScrolled) restoreScroll(state.gen + "/" + state.view); }
  window.addEventListener("load", settle);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  function setTopH() { var t = document.querySelector(".top"); if (t) document.documentElement.style.setProperty("--top-h", t.offsetHeight + "px"); }
  setTopH(); window.addEventListener("resize", setTopH);
  // The header grows after fonts load (and when its controls wrap), so keep --top-h in step with it.
  if (window.ResizeObserver && document.querySelector(".top")) new ResizeObserver(setTopH).observe(document.querySelector(".top"));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setTopH);
  window.addEventListener("hashchange", fromHash);

  // ---------- guide ----------
  function renderGuide() {
    var d = DEX[state.gen];
    var el = $("guide");
    el.innerHTML = d.guide;
    linkNames(el, d);
    buildSteps(el, d);
    buildTime(el, d);
  }
  // ---------- Money and Moves tabs (text in money.js and moves.js) ----------
  function renderExtra(v) {
    var root = $(v);
    if (root.dataset.gen === state.gen) { if (v === "moves") HM.refresh(); return; }
    root.dataset.gen = state.gen;
    root.innerHTML = (v === "money" ? Money : Moves).html(state.gen);
    linkNames(root, DEX[state.gen]);
    if (v === "moves") Moves.wire(root, state.gen, DEX[state.gen].rows.map(function (r) { return [r, rowId(r)]; }));
  }

  // ---------- walkthrough (walkthrough.js draws it; the text and maps load on first visit) ----------
  var walkGen = null;
  function renderWalk() {
    var g = state.gen, root = $("walk");
    if (walkGen === g) return;
    walkGen = g;
    root.innerHTML = '<p class="muted">Loading the walkthrough…</p>';
    Walkthrough.load(g, function (w) {
      if (state.gen !== g || walkGen !== g) return;
      if (!w) { walkGen = null; root.innerHTML = "<p>The walkthrough couldn't load. Check your connection and reload the page.</p>"; return; }
      Walkthrough.build(root, w, g, function (mon, form) {
        var r = DEX[g].rows.filter(function (x) { return x[1] === mon && (!form || x[2].toLowerCase().indexOf(form) >= 0); })[0], t = r && wayTo(r);
        return t && Walkthrough.hasRoute(g, t[0]) ? t : null;
      });
      linkNames(root, DEX[g]);
      // Catch reminders: <li data-mon="Species" data-form="west sea"> gets the guide's tickable sprite.
      root.querySelectorAll("li[data-mon]").forEach(function (li) {
        var n = li.dataset.mon, f = li.dataset.form, groups = {};
        groups[n] = DEX[g].rows.filter(function (r) {
          return (r[1] === n || baseName(r[3]) === n || baseName(r[3]).slice(-n.length - 1) === " " + n) && (!f || r[2].toLowerCase().indexOf(f) >= 0);
        });
        if (groups[n].length) addGuideSprites(li, groups);
      });
      unownList(root);
      refreshMarks();
      if (state.view === "walkthrough" && !jumpTo()) restoreScroll(g + "/walkthrough");
    });
  }
  // Checklist of the 28 Unown forms (Gen 4 walkthrough). Saved as "phase:unown-a", so ticks travel with exports but don't count as slots.
  function unownList(root) {
    var box = root.querySelector("[data-unown]"); if (!box) return;
    var h = '<p class="un-n" aria-live="polite"></p>';
    [["One room each", "friend"], ["Dead ends", "abcghjklmopqstuvwxyz"], ["Maniac Tunnel", "!?"]].forEach(function (g) {
      h += '<div class="un-g"><h4>' + g[0] + "</h4><div>" + g[1].split("").map(function (c) {
        var f = c === "!" ? "exclamation" : c === "?" ? "question" : c;
        return '<button type="button" data-un="phase:unown-' + f + '" aria-label="Unown ' + c.toUpperCase() + '"><img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/201' + (f === "a" ? "" : "-" + f) + '.png" alt="" loading="lazy"><b>' + c.toUpperCase() + "</b></button>";
      }).join("") + "</div></div>";
    });
    box.innerHTML = h;
    box.querySelectorAll("img").forEach(function (i) { i.addEventListener("error", function () { i.style.visibility = "hidden"; }); });
    box.addEventListener("click", function (e) { var b = e.target.closest("[data-un]"); if (b) setDone(b.dataset.un, b.getAttribute("aria-pressed") !== "true"); });
  }
  function updateUnown(done) {
    var L = document.querySelectorAll("[data-un]"), n = 0; if (!L.length) return;
    L.forEach(function (b) { var on = !!done[b.dataset.un]; if (on) n++; b.setAttribute("aria-pressed", on); });
    document.querySelector(".un-n").textContent = n === 28 ? "All 28 forms caught." : n + " of 28 caught. Tap a form to tick it.";
  }
  // #gen4/walkthrough/honey opens at that section.
  function jumpTo() {
    var m = /\/walkthrough\/(\w+)/.exec(location.hash), t = m && document.getElementById("w" + state.gen + "-" + m[1]);
    if (!t) return false;
    userScrolled = true;
    window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - headerBottom() - 8);
    return true;
  }
  // Contents links scroll in place, so the #gen address stays intact.
  $("walk").addEventListener("click", function (e) {
    var b = e.target.closest("[data-way]");
    if (b) return showRoute(DEX[state.gen].rows.filter(function (x) { return x[1] === b.dataset.way && x[2].toLowerCase().indexOf(b.dataset.form) >= 0; })[0]);
    var a = e.target.closest("a[data-to]"); if (!a) return;
    e.preventDefault();
    var t = document.getElementById(a.dataset.to);
    if (t) { userScrolled = true; window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - headerBottom() - 8); }
  });
  // Turn Pokémon names in the guide text into Bulbapedia links (first mention per section).
  function linkNames(root, d) {
    var names = {};
    d.rows.concat(d.unob).forEach(function (r) { names[r[1]] = 1; });
    var list = Object.keys(names).sort(function (a, b) { return b.length - a.length; })
      .map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); });
    if (!list.length) return;
    var re = new RegExp("(^|[^\\wÀ-ɏ])(" + list.join("|") + ")(?![\\wÀ-ɏ])");
    var seen = {};
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        while (p && p !== root) {
          if (p.tagName === "A" || p.tagName === "H2" || p.tagName === "TH" || p.tagName === "FIGURE") return NodeFilter.FILTER_REJECT;
          p = p.parentNode;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var text = node.nodeValue, frag = null, m;
      while ((m = re.exec(text))) {
        var name = m[2];
        var start = m.index + m[1].length;
        if (seen[name]) {
          frag = frag || document.createDocumentFragment();
          frag.appendChild(document.createTextNode(text.slice(0, start + name.length)));
          text = text.slice(start + name.length);
          continue;
        }
        seen[name] = 1;
        frag = frag || document.createDocumentFragment();
        frag.appendChild(document.createTextNode(text.slice(0, start)));
        var a = document.createElement("a");
        a.href = bulba(name); a.target = "_blank"; a.rel = "noopener"; a.className = "dex";
        a.title = name + " on Bulbapedia (sprites, forms, locations)";
        a.textContent = name;
        frag.appendChild(a);
        text = text.slice(start + name.length);
      }
      if (frag) { frag.appendChild(document.createTextNode(text)); node.parentNode.replaceChild(frag, node); }
    });
  }

  // ---------- tracker ----------
  function fillCarts() {
    var sel = $("cart"), carts = {};
    DEX[state.gen].rows.forEach(function (r) { if (r[5]) carts[r[5]] = 1; });
    sel.innerHTML = '<option value="">Any cart</option>';
    Object.keys(carts).sort().forEach(function (c) {
      var o = document.createElement("option"); o.value = c; o.textContent = c; sel.appendChild(o);
    });
  }
  // ---------- tracker search ----------
  // Accent-, case- and punctuation-insensitive: "flabebe", "farfetchd", "mt coronet", "route201" all match.
  // Every word must match. Scope: Pokémon (name, form, what to box, Dex number), Place (Where + encounter
  // places) or both (a row matches if all words match its names, or all words match its places).
  function foldChar(c) {
    if (/[’'.]/.test(c)) return "";
    var f = c.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    return /^[a-z0-9♀♂]+$/.test(f) ? f : " ";
  }
  // Folded text plus, for each folded char, the index of the original char it came from (for highlighting).
  function foldMap(text) {
    var out = "", map = [];
    for (var i = 0; i < text.length; i++) {
      var f = foldChar(text.charAt(i));
      for (var j = 0; j < f.length; j++) { out += f.charAt(j); map.push(i); }
    }
    return { s: out, map: map };
  }
  function fold(text) { return foldMap(text).s.replace(/\s+/g, " ").trim(); }
  function queryTokens(q) { return fold(q.replace(/#/g, " ")).split(" ").filter(Boolean); }
  function hasToken(hay, t) { return hay.indexOf(t) >= 0 || hay.replace(/ /g, "").indexOf(t) >= 0; }
  function nameHay(r) { return fold([r[1], r[2] === "—" ? "" : r[2], r[3]].join(" ")); }
  function placeHay(r, id) {
    var enc = (ENC[id] || []).map(function (l) { return l.split(": ")[0]; });
    return fold([r[4]].concat(enc).join(" "));
  }
  function matchesName(r, toks) {
    var hay = nameHay(r);
    return toks.every(function (t) { return /^\d+$/.test(t) ? +t === +r[0] || hasToken(hay, t) : hasToken(hay, t); });
  }
  function matchesPlace(r, id, toks) {
    var hay = placeHay(r, id);
    return toks.every(function (t) { return hasToken(hay, t); });
  }
  // Wraps every match of the query words in <mark>, working on the original (unfolded) text.
  function hl(text, toks) {
    text = String(text == null ? "" : text);
    if (!toks || !toks.length) return esc(text);
    var fm = foldMap(text), marks = [];
    toks.forEach(function (t) {
      if (/^\d+$/.test(t) && t.length < 2) return;
      var from = 0, k;
      while ((k = fm.s.indexOf(t, from)) >= 0) { marks.push([fm.map[k], fm.map[k + t.length - 1] + 1]); from = k + t.length; }
    });
    if (!marks.length) return esc(text);
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var out = "", pos = 0;
    marks.forEach(function (m) {
      if (m[1] <= pos) return;
      var a = Math.max(m[0], pos);
      out += esc(text.slice(pos, a)) + "<mark>" + esc(text.slice(a, m[1])) + "</mark>";
      pos = m[1];
    });
    return out + esc(text.slice(pos));
  }

  function renderTracker() {
    var d = DEX[state.gen], done = load(state.gen);
    var q = $("q").value, scope = $("qin").value, show = $("show").value, cart = $("cart").value;
    var toks = queryTokens(q), html = [], shown = 0, hits = {};
    d.rows.forEach(function (r) {
      var id = rowId(r), isDone = !!done[id];
      if (toks.length && ((scope !== "place" && matchesName(r, toks)) || (scope !== "name" && matchesPlace(r, id, toks)))) hits[id] = 1;
      if (show === "todo" && isDone) return;
      if (show === "done" && !isDone) return;
      if (cart && r[5] !== cart) return;
      var byName = false, byPlace = false;
      if (toks.length) {
        byName = scope !== "place" && matchesName(r, toks);
        byPlace = scope !== "name" && matchesPlace(r, id, toks);
        if (!byName && !byPlace) return;
      }
      shown++;
      var nt = byName ? toks : null, pt = byPlace ? toks : null;
      var map = placeLink(r[4] || "", r[5]);
      html.push(
        '<tr class="' + (isDone ? "is-done" : "") + '">' +
        '<td class="c-done"><input type="checkbox" data-id="' + esc(id) + '"' + (isDone ? " checked" : "") +
        ' aria-label="' + esc(r[1] + " " + (r[2] === "—" ? "" : r[2])) + ' done"></td>' +
        '<td class="num" title="National Dex number">#' + dexNo(r[0]) + "</td>" +
        '<td class="mon" data-k="Pokémon"><span class="dexno">#' + dexNo(r[0]) + ' </span><a href="' + bulba(r[1]) + '" target="_blank" rel="noopener" title="Sprites and forms on Bulbapedia">' + hl(r[1], nt) + "</a></td>" +
        '<td data-k="Form"' + (r[2] === "—" ? ' class="empty"' : "") + ">" + hl(r[2], nt) + "</td>" +
        '<td class="gender" data-k="Gender ratio">' + genderCell(r) + "</td>" +
        evYieldCell(r) +
        '<td data-k="Box">' + hl(r[3], nt) + "</td>" +
        evoCell(r) +
        '<td data-k="Where">' + hl(r[4], pt) + (map ? ' <a class="map" href="' + map + '" target="_blank" rel="noopener" title="Location page on Serebii PokéArth">map ↗</a>' : "") + howLine(r) + wayLine(r) + "</td>" +
        encCell(id, pt) +
        '<td class="cart" data-k="Cart">' + esc(r[5]) + "</td>" +
        '<td class="note' + (r[6] ? "" : " empty") + '" data-k="Notes">' + esc(r[6] || "") + "</td></tr>"
      );
    });
    var filters = [];
    if (show !== "all") filters.push($("show").options[$("show").selectedIndex].text);
    if (cart) filters.push(cart);
    $("rows").innerHTML = html.join("") ||
      '<tr><td colspan="12" class="muted">' + (toks.length
        ? "No " + (scope === "name" ? "Pokémon" : scope === "place" ? "places" : "Pokémon or places") + " match “" + esc(q.trim()) + "”" +
          (filters.length ? " with the filters " + esc(filters.join(", ")) + "." : ".")
        : "Nothing matches.") + "</td></tr>";
    $("qcount").textContent = toks.length || filters.length ? shown + " of " + d.rows.length + " slots" : "";
    // While searching, dim the box slots that don't match.
    Array.prototype.forEach.call(document.querySelectorAll("#boxes .slot[data-id]"), function (b) {
      b.classList.toggle("miss", state.view === "tracker" && toks.length > 0 && !hits[b.dataset.id]);
    });
    $("unob").innerHTML = d.unob.map(function (r) {
      return '<tr><td class="num">#' + dexNo(r[0]) + '</td><td><a href="' + bulba(r[1]) + '" target="_blank" rel="noopener">' + esc(r[1]) +
        "</a></td><td>" + esc(r[2]) + "</td><td>" + esc(r[4]) + "</td><td>" + esc(r[5]) + "</td></tr>";
    }).join("");
    $("unob-wrap").hidden = !d.unob.length;
    updateProgress();
  }
  function updateProgress() {
    var d = DEX[state.gen], done = load(state.gen), n = 0;
    d.rows.forEach(function (r) { if (done[rowId(r)]) n++; });
    var pct = d.rows.length ? Math.round(n * 100 / d.rows.length) : 0;
    $("pfill").style.width = pct + "%";
    $("pbar").setAttribute("aria-valuenow", pct);
    $("ptext").textContent = n + " / " + d.rows.length + " slots (" + pct + "%)" + (timeLeft == null ? "" : " · " + (timeLeft <= 0.04 ? "all done" : fmtH(timeLeft) + " left"));
    $("bcount").textContent = n + " / " + d.rows.length + " collected";
  }
  $("rows").addEventListener("click", function (e) {
    var b = e.target.closest("[data-route]"); if (!b) return;
    showRoute(DEX[state.gen].rows.filter(function (x) { return rowId(x) === b.dataset.route; })[0]);
  });
  function showRoute(r) {
    var w = r && wayTo(r);
    if (w) window.Walkthrough.openRoute(state.gen, "Route to " + r[1], w[0], w[1] >= 10 ? "About " + Math.round(w[1] / 5) * 5 + " steps." : "");
  }
  $("rows").addEventListener("change", function (e) {
    var cb = e.target; if (!cb.dataset.id) return;
    setDone(cb.dataset.id, cb.checked);
  });
  ["q", "qin", "show", "cart"].forEach(function (id) {
    $(id).addEventListener(id === "q" ? "input" : "change", renderTracker);
  });
  // Bring the search box and results into view (under the sticky header) when you start searching.
  function revealSearch(force) {
    // .search, not .toolbar: on phones the toolbar is display:contents and has no box of its own
    var tb = document.querySelector("#view-tracker .search"), hb = headerBottom(), top = tb.getBoundingClientRect().top;
    if (force || top < hb || top > window.innerHeight * 0.5) window.scrollTo(0, top + window.scrollY - hb - 8);
  }
  $("q").addEventListener("input", function () { if (this.value) revealSearch(false); });
  function goSearch() {
    if (state.view !== "tracker") { location.hash = "#gen" + state.gen + "/tracker"; fromHash(); }
    $("q").focus({ preventScroll: true });
    revealSearch(true);
  }
  $("go-search").addEventListener("click", goSearch);
  $("q").addEventListener("keydown", function (e) {
    if (e.key === "Escape" && this.value) { this.value = ""; renderTracker(); }
  });
  // "/" jumps to the search box on the tracker (unless you're already typing somewhere).
  document.addEventListener("keydown", function (e) {
    var t = e.target, typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
    if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && state.view === "tracker") { e.preventDefault(); goSearch(); }
  });


  // ---------- long press: how to get it ----------
  // Hold a box slot or a guide sprite (or right-click it) to see its tracker row in a pop-up, without ticking it.
  var HOLD = ".slot[data-id],.gsprite", mdlg = null, hold = null, swallow = false;
  function inner(td) { return td.replace(/^<td[^>]*>|<\/td>$/g, ""); }
  function monEntry(r, multi) {
    var id = rowId(r), done = !!load(state.gen)[id], map = placeLink(r[4] || "", r[5]);
    function item(k, v) { return v ? "<dt>" + k + "</dt><dd>" + v + "</dd>" : ""; }
    var where = r[4] ? esc(r[4]) + (map ? ' <a class="map" href="' + map + '" target="_blank" rel="noopener" title="Location page on Serebii PokéArth">map ↗</a>' : "") : "";
    return '<section class="md-entry">' + (multi ? "<h3>" + esc(r[1] + (r[2] === "—" ? "" : ", " + r[2])) + "</h3>" : "") + "<dl>" +
      item("Where", where + howLine(r) + wayLine(r)) + item("Encounter rate", inner(encCell(id))) + item("Evolution", inner(evoCell(r))) +
      item("What to box", esc(r[3])) + item("Game", esc(r[5])) + item("Notes", esc(r[6] || "")) + "</dl>" +
      '<button type="button" class="iconbtn md-done" data-done="' + esc(id) + '" aria-pressed="' + done + '">' + (done ? "Collected ✓ (tap to undo)" : "Mark collected") + "</button></section>";
  }
  function openMon(el) {
    var ids = el.dataset.id ? [el.dataset.id] : el.dataset.ids.split("\n");
    var rows = DEX[state.gen].rows.filter(function (r) { return ids.indexOf(rowId(r)) >= 0; });
    if (!rows.length) return;
    if (!mdlg) {
      mdlg = document.createElement("dialog"); mdlg.className = "wm-dlg rt-dlg md-dlg";
      mdlg.innerHTML = '<div class="wm-bar"><img alt="" width="56" height="56"><strong class="wm-dt"></strong><button type="button" class="iconbtn md-x" aria-label="Close">✕</button></div><div class="rt-body"></div>';
      mdlg.addEventListener("click", function (e) {
        var t = e.target, b = t.closest("[data-route]"), c = t.closest("[data-done]");
        if (t === mdlg || t.closest(".md-x") || t.closest("a.how")) return mdlg.close();
        if (b) return showRoute(DEX[state.gen].rows.filter(function (x) { return rowId(x) === b.dataset.route; })[0]);
        if (c) {
          var on = c.getAttribute("aria-pressed") !== "true"; setDone(c.dataset.done, on);
          c.setAttribute("aria-pressed", on); c.textContent = on ? "Collected ✓ (tap to undo)" : "Mark collected";
        }
      });
      document.body.appendChild(mdlg);
    }
    var one = rows.length === 1, r = rows[0], name = one ? r[1] : el.dataset.name || r[1];
    var old = mdlg.querySelector("img"), img = document.createElement("img"); img.alt = ""; img.width = img.height = 56; old.parentNode.replaceChild(img, old); setSprite(img, r);
    mdlg.querySelector(".wm-dt").textContent = (one || name === r[1] ? "#" + dexNo(r[0]) + " " : "") + name + (one && r[2] !== "—" ? ", " + r[2] : "");
    mdlg.setAttribute("aria-label", "How to get " + name);
    var body = mdlg.querySelector(".rt-body");
    body.innerHTML = rows.map(function (x) { return monEntry(x, !one); }).join("");
    if (!mdlg.open) mdlg.showModal();
    body.scrollTop = 0;
  }
  function dropHold() { if (hold) { clearTimeout(hold.t); hold = null; } }
  document.addEventListener("pointerdown", function (e) {
    swallow = false; dropHold();
    var b = e.target.closest && e.target.closest(HOLD);
    if (!b || e.button || !e.isPrimary) return;
    hold = { x: e.clientX, y: e.clientY, t: setTimeout(function () {
      hold = null; swallow = true;   // letting go must not tick the slot
      if (navigator.vibrate) navigator.vibrate(15);
      openMon(b);
    }, 450) };
  });
  document.addEventListener("pointermove", function (e) { if (hold && Math.abs(e.clientX - hold.x) + Math.abs(e.clientY - hold.y) > 12) dropHold(); });
  ["pointerup", "pointercancel"].forEach(function (t) { document.addEventListener(t, dropHold); });
  window.addEventListener("scroll", dropHold, { passive: true });
  document.addEventListener("keydown", function () { swallow = false; }, true);
  document.addEventListener("click", function (e) { if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener("contextmenu", function (e) {   // right-click, the menu key, and Android's own long press
    var b = e.target.closest && e.target.closest(HOLD);
    if (!b) { if (swallow) e.preventDefault(); return; }
    e.preventDefault(); if (hold && e.pointerType !== "mouse") return;   // the timer opens it
    dropHold(); if (!mdlg || !mdlg.open) openMon(b);
  });

  // ---------- shared toggle ----------
  function setDone(id, on) {
    var done = load(state.gen);
    if (on) done[id] = 1; else delete done[id];
    save(state.gen, done);
    refreshMarks();
  }
  // Update every view in place (box slots, tracker rows, guide steps, progress).
  function refreshMarks() {
    var done = load(state.gen);
    document.querySelectorAll(".slot[data-id]").forEach(function (b) {
      var on = !!done[b.dataset.id];
      b.classList.toggle("got", on); b.setAttribute("aria-pressed", on);
    });
    document.querySelectorAll(".box").forEach(function (box) {
      var ids = box.querySelectorAll(".slot[data-id]"), n = 0;
      ids.forEach(function (b) { if (done[b.dataset.id]) n++; });
      box.querySelector(".bc").textContent = n + "/" + ids.length;
      box.classList.toggle("full", n === ids.length);
    });
    document.querySelectorAll("#rows input[type=checkbox]").forEach(function (cb) {
      var on = !!done[cb.dataset.id];
      cb.checked = on; cb.closest("tr").classList.toggle("is-done", on);
    });
    updateSteps(done);
    updateGuideSprites(done);
    updateUnown(done);
    updateTime(done);
    updateProgress();
  }


  // ---------- time left ----------
  // One entry per row of each guide's speed-plan time table, in order.
  //   parts: guide Parts whose step Pokémon count towards this row
  //   carts: only rows whose Cart column matches   names: only these species
  //   under: Part heading(s) the row's time is shown under (default: parts)
  // A row with no Pokémon (or none matched) only goes down when its Done box is ticked.
  var TIME = {
    3: [{ carts: /^Sapphire/, under: [1] }, { carts: /FireRed/, under: [2] }, { carts: /^Ruby/, under: [1] },
        { parts: [3] }, { parts: [4] }, { parts: [5] }, { under: [6] }],
    4: [{ parts: [5] }, { parts: [3], carts: /^Diamond/ }, { parts: [3], carts: /^Pearl/ }, { parts: [1] }, { parts: [2] }, {}],
    5: [{ parts: [1] }, { parts: [2] }, { parts: [3], carts: /^White/ }, { parts: [3], carts: /^Black$/ },
        { carts: /^3DS/ }, { parts: [5] }, { parts: [6] }],
    6: [{ parts: [1] }, { parts: [2] }, { parts: [3] }, { parts: [4] }, {}],
    7: [{ carts: /^UM restart/ }, { parts: [1] }, { parts: [2] }, { parts: [3] }, { parts: [4] }, { parts: [4], names: /^Minior$/ }],
    8: [{ parts: [1] }, { parts: [2] }, { parts: [2] }, { parts: [3], carts: /^Shield/ }, { parts: [3], carts: /2nd profile/ },
        { parts: [5] }, { parts: [4] }, {}],
    9: [{ parts: [1] }, { parts: [2] }, { parts: [3], carts: /^Violet/ }, { parts: [4] }, { names: /^(Archaludon|Hydrapple|Terapagos|Gouging Fire|Raging Bolt)$/, under: [5] },
        { names: /^(Iron Boulder|Iron Crown)$/, under: [5] }, { names: /^Pecharunt$/, under: [5] }, { parts: [6] }, { parts: [6] }]
  };
  var phases = [], partHeads = [];
  function hoursOf(text) {
    var h = 0, re = /~?\s*(\d+(?:\.\d+)?)(?:\s*[–-]\s*(\d+(?:\.\d+)?))?\s*(h\b|hours?|min\b|minutes?)/gi, m;
    while ((m = re.exec(text))) {
      var v = m[2] ? (parseFloat(m[1]) + parseFloat(m[2])) / 2 : parseFloat(m[1]);
      h += /^m/i.test(m[3]) ? v / 60 : v;
    }
    return h;
  }
  function fmtH(h) {
    if (h <= 0.04) return "done";
    if (h < 1) return "~" + Math.max(5, Math.round(h * 60 / 5) * 5) + " min";
    return "~" + (h < 10 ? Math.round(h * 2) / 2 : Math.round(h)) + " h";
  }
  function buildTime(root, d) {
    phases = []; partHeads = [];
    var spec = TIME[state.gen] || [];
    // find the speed-plan time table
    var section = "", table = null;
    Array.prototype.some.call(root.children, function (el) {
      if (/^H[1-3]$/.test(el.tagName)) { section = el.textContent; return false; }
      if (!/^Speed plan|^Time estimates/i.test(section)) return false;
      var t = el.matches("table") ? el : el.querySelector && el.querySelector("table");
      if (t && /Time/.test(t.querySelector("tr").textContent)) { table = t; return true; }
      return false;
    });
    if (!table) return;
    // Pokémon per Part, from the guide's steps
    var partIds = {};
    steps.forEach(function (st) { if (!st.part) return; var p = partIds[st.part] = partIds[st.part] || {}; st.ids.forEach(function (id) { p[id] = 1; }); });
    var trs = Array.prototype.slice.call(table.querySelectorAll("tr"));
    var head = trs.shift();
    var th = document.createElement("th"); th.textContent = "Left"; head.appendChild(th);
    var stop = false, i = 0;
    trs.forEach(function (tr) {
      var cells = tr.children, label = cells[0].textContent.trim();
      var td = document.createElement("td"); td.className = "tleft"; tr.appendChild(td);
      if (stop) return;
      if (/^Total/i.test(label)) { stop = true; td.classList.add("ttotal"); phases.total = td; return; }
      var sp = spec[i] || {}, key = "phase:" + i; i++;
      var ids = null;
      if (sp.parts || sp.carts || sp.names) {
        ids = {};
        var pool = {};
        if (sp.parts) sp.parts.forEach(function (p) { Object.keys(partIds[p] || {}).forEach(function (id) { pool[id] = 1; }); });
        d.rows.forEach(function (r) {
          var id = rowId(r);
          if (sp.parts && !pool[id]) return;
          if (sp.carts && !sp.carts.test(r[5] || "")) return;
          if (sp.names && !sp.names.test(r[1])) return;
          ids[id] = 1;
        });
        ids = Object.keys(ids);
        if (!ids.length) ids = null;
      }
      var cb = document.createElement("input"); cb.type = "checkbox"; cb.className = "tdone";
      cb.title = "Mark this step done"; cb.setAttribute("aria-label", "Mark “" + label + "” done");
      cb.addEventListener("change", function () { setDone(key, cb.checked); });
      var span = document.createElement("span");
      td.appendChild(cb); td.appendChild(span);
      phases.push({ key: key, hours: hoursOf(tr.textContent.replace(label, "")), ids: ids, under: sp.under || sp.parts || [], cb: cb, out: span, tr: tr });
    });
    // Part headings
    Array.prototype.forEach.call(root.querySelectorAll("h2,h3"), function (h) {
      var m = h.textContent.match(/^Part\s*(\d+)/i); if (!m) return;
      var n = +m[1], mine = phases.filter(function (p) { return p.under.indexOf(n) >= 0; });
      if (!mine.length) return;
      var tag = document.createElement("span"); tag.className = "tpart";
      var own = mine.filter(function (p) { return p.under.length === 1; });
      var btn = null;
      if (own.length) {
        btn = document.createElement("button"); btn.type = "button"; btn.className = "tpart-done";
        btn.addEventListener("click", function () {
          var done = load(state.gen), all = own.every(function (p) { return done[p.key]; });
          own.forEach(function (p) { if (all) delete done[p.key]; else done[p.key] = 1; });
          save(state.gen, done); refreshMarks();
        });
      }
      h.appendChild(tag); if (btn) h.appendChild(btn);
      partHeads.push({ n: n, phases: mine, own: own, tag: tag, btn: btn, hours: hoursOf(h.firstChild.textContent.replace(/^[^(]*/, "")) });
    });
  }
  function phaseLeft(p, done) {
    if (done[p.key]) return 0;
    if (!p.ids) return p.hours;
    var left = 0; p.ids.forEach(function (id) { if (!done[id]) left++; });
    return p.hours * left / p.ids.length;
  }
  function updateTime(done) {
    var total = 0, full = 0;
    phases.forEach(function (p) {
      var l = phaseLeft(p, done); total += l; full += p.hours;
      p.cb.checked = !!done[p.key];
      p.out.textContent = fmtH(l);
      p.tr.classList.toggle("is-done", l <= 0.04);
      p.cb.title = p.ids ? "Tick to count this step done even if Pokémon are missing" : "Tick when this step is done";
    });
    if (phases.total) phases.total.textContent = fmtH(total);
    partHeads.forEach(function (ph) {
      var l = 0, full = 0;
      ph.phases.forEach(function (p) { l += phaseLeft(p, done) / p.under.length; full += p.hours / p.under.length; });
      if (ph.hours && full) l = ph.hours * l / full;  // match the heading's own estimate
      ph.tag.textContent = l <= 0.04 ? "✓ done" : fmtH(l) + " left";
      ph.tag.classList.toggle("ok", l <= 0.04);
      if (ph.btn) {
        var all = ph.own.every(function (p) { return done[p.key]; });
        ph.btn.textContent = all ? "Undo done" : "Mark done";
        ph.btn.setAttribute("aria-pressed", all);
      }
    });
    timeLeft = phases.length ? total : null;
  }
  var timeLeft = null;

  // ---------- sprites (PokeAPI) ----------
  var SPR = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
  var formCache = {};
  try { formCache = JSON.parse(localStorage.getItem("livingdex:sprites") || "{}"); } catch (e) {}
  function cacheForm(slug, url) {
    formCache[slug] = url || "";
    try { localStorage.setItem("livingdex:sprites", JSON.stringify(formCache)); } catch (e) {}
  }
  function setSprite(img, r) {
    var meta = r[7] || {}, base = SPR + r[0] + ".png";
    img.onerror = function () {
      if (img.src !== base) { img.src = base; return; }
      img.onerror = null; img.replaceWith(altText(r));
    };
    if (meta.f) {
      if (meta.f in formCache) { img.src = formCache[meta.f] || base; return; }
      img.src = base;
      fetch("https://pokeapi.co/api/v2/pokemon-form/" + meta.f + "/")
        .then(function (res) { if (!res.ok) throw 0; return res.json(); })
        .then(function (j) { var u = j.sprites && j.sprites.front_default; cacheForm(meta.f, u); if (u) img.src = u; })
        .catch(function () { cacheForm(meta.f, ""); });
    } else if (meta.fem) {
      img.src = SPR + "female/" + r[0] + ".png";
    } else {
      img.src = base;
    }
  }
  function altText(r) {
    var s = document.createElement("span"); s.className = "alt";
    s.textContent = r[1]; return s;
  }
  function shortTag(r) {
    var f = r[2] || "";
    if (f === "Male") return "♂"; if (f === "Female") return "♀";
    if (f === "—" || !f) return "";
    return f.replace(/ (Form|Forme|Cloak|Style|Pattern|Size|Plumage|Mode|Core|Flower|Sweet)\b/g, "").split(/[ \/]/)[0].slice(0, 6);
  }

  // ---------- boxes ----------
  function renderBoxes() {
    var d = DEX[state.gen], wrap = $("boxes");
    wrap.innerHTML = "";
    for (var b = 0; b * 30 < d.rows.length; b++) {
      var det = document.createElement("details");
      det.className = "box"; det.open = true;
      var sum = document.createElement("summary");
      sum.innerHTML = "<span>Box " + (b + 1) + '</span><span class="bc"></span>';
      det.appendChild(sum);
      var grid = document.createElement("div"); grid.className = "grid";
      for (var i = 0; i < 30; i++) {
        var r = d.rows[b * 30 + i];
        var btn = document.createElement("button");
        btn.type = "button";
        if (!r) { btn.className = "slot empty"; btn.disabled = true; btn.setAttribute("aria-hidden", "true"); grid.appendChild(btn); continue; }
        btn.className = "slot";
        btn.dataset.id = rowId(r);
        var label = r[1] + (r[2] && r[2] !== "—" ? " (" + r[2] + ")" : "");
        btn.title = "#" + r[0] + " " + label + "\nBox: " + r[3] + "\n" + r[4];
        btn.setAttribute("aria-label", label);
        var img = document.createElement("img");
        img.alt = ""; img.loading = "lazy"; img.decoding = "async"; img.width = 68; img.height = 56;
        btn.appendChild(img); setSprite(img, r);
        var t = shortTag(r);
        if (t) { var tg = document.createElement("span"); tg.className = "tag"; tg.textContent = t; btn.appendChild(tg); }
        grid.appendChild(btn);
      }
      det.appendChild(grid);
      wrap.appendChild(det);
    }
    refreshMarks();
  }
  $("boxes").addEventListener("click", function (e) {
    var b = e.target.closest(".slot[data-id]"); if (!b) return;
    setDone(b.dataset.id, !b.classList.contains("got"));
  });
  $("btoggle").addEventListener("click", function () {
    var boxes = document.querySelectorAll(".box");
    var anyOpen = Array.prototype.some.call(boxes, function (x) { return x.open; });
    boxes.forEach(function (x) { x.open = !anyOpen; });
    this.textContent = anyOpen ? "Expand all" : "Collapse all";
  });

  // ---------- guide steps ----------
  var steps = [];
  function baseName(box) {
    return box.replace(/\(.*?\)/g, "").replace(/^(Male|Female)\s+/, "").replace(/[♂♀]/g, "")
      .split(",")[0].replace(/\s+(any)$/, "").trim();
  }
  function formToken(f) {
    if (!f || f === "—" || f === "Male" || f === "Female") return "";
    return f.toLowerCase().replace(/\b(form|forme|cloak|style|pattern|size|plumage|mode|core|flower|sweet|sea)\b/g, "")
      .split("/")[0].trim();
  }
  // Small clickable sprites next to each Pokémon named in a step.
  // One click ticks the next uncollected slot of that species; when all are ticked, a click clears them.
  var gsprites = [];
  function addGuideSprites(it, groups) {
    var names = Object.keys(groups).sort(function (a, b) { return b.length - a.length; });
    function textNodes() {
      var w = document.createTreeWalker(it, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) { return n.parentNode.closest(".gsprite,.step-badge") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
      });
      var out = []; while (w.nextNode()) out.push(w.currentNode); return out;
    }
    names.forEach(function (n) {
      var re = new RegExp("(^|[^\\wÀ-ɏ])" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\wÀ-ɏ])");
      var node = null, m = null;
      textNodes().some(function (t) { m = re.exec(t.nodeValue); if (m) node = t; return !!m; });
      if (!node) return;
      var rows = groups[n];
      var show = rows.filter(function (r) { return r[1] === n; })[0] || rows[0];
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "gsprite";
      btn.dataset.ids = rows.map(rowId).join("\n");
      btn.dataset.name = n;
      var img = document.createElement("img"); img.alt = ""; img.loading = "lazy"; img.width = 32; img.height = 32;
      setSprite(img, show);
      btn.appendChild(img);
      if (rows.length > 1) { var c = document.createElement("span"); c.className = "gs-count"; btn.appendChild(c); }
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        var done = load(state.gen), list = btn.dataset.ids.split("\n");
        var next = list.filter(function (id) { return !done[id]; })[0];
        if (next) done[next] = 1; else list.forEach(function (id) { delete done[id]; });
        save(state.gen, done); refreshMarks();
      });
      var p = node.parentNode;
      if (p.tagName === "A" && p.textContent.trim() === n) { p.parentNode.insertBefore(btn, p); return; }
      p.insertBefore(btn, node.splitText(m.index + m[1].length));
    });
    gsprites = gsprites.concat(Array.prototype.slice.call(it.querySelectorAll(".gsprite")));
  }
  function updateGuideSprites(done) {
    gsprites.forEach(function (b) {
      var list = b.dataset.ids.split("\n"), n = 0;
      list.forEach(function (id) { if (done[id]) n++; });
      var all = n === list.length;
      b.classList.toggle("got", all); b.classList.toggle("part", n > 0 && !all);
      b.title = b.dataset.name + ": " + n + " of " + list.length + " collected. " + (all ? "Click to clear." : "Click to mark one collected.");
      b.setAttribute("aria-label", b.title);
      var c = b.querySelector(".gs-count"); if (c) c.textContent = n + "/" + list.length;
    });
  }
  function buildSteps(root, d) {
    steps = []; gsprites = [];
    var byName = {};   // species or base name -> row ids
    d.rows.forEach(function (r) {
      var id = rowId(r);
      [r[1], baseName(r[3])].forEach(function (n) {
        if (!n) return; (byName[n] = byName[n] || []).push(r);
      });
    });
    var names = Object.keys(byName).sort(function (a, b) { return b.length - a.length; });
    var re = names.map(function (n) {
      return [n, new RegExp("(^|[^\\wÀ-ɏ])" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\wÀ-ɏ])")];
    });
    var section = "";
    var EXCL = /what to box|can't|cannot|unobtainable|not obtainable|costly|event slots|slots you/i;
    Array.prototype.forEach.call(root.children, function (el) {
      if (/^H[1-3]$/.test(el.tagName)) { section = el.textContent; return; }
      if (!/^Part\s*\d/i.test(section) || EXCL.test(section)) return;
      var items = [];
      if (el.matches(".tablewrap")) {
        var heads = el.querySelector("tr") ? el.querySelector("tr").textContent : "";
        if (/\b(Time|Slots|Why|Status|Pattern)\b/.test(heads) && !/Catch|Get/.test(heads)) return;
        el.querySelectorAll("tr").forEach(function (tr) { if (tr.querySelector("td")) items.push(tr); });
      } else if (/^(UL|OL)$/.test(el.tagName)) {
        el.querySelectorAll(":scope > li").forEach(function (li) { items.push(li); });
      }
      items.forEach(function (it) {
        var text = (it.tagName === "TR" ? Array.prototype.map.call(it.children, function (c) { return c.textContent; }).join(" | ") : it.textContent).normalize("NFC"), low = text.toLowerCase(), hit = {}, ids = {};
        var masked = text;
        re.forEach(function (p) {
          if (p[1].test(masked)) {
            hit[p[0]] = 1;
            masked = masked.replace(new RegExp(p[1].source, "g"), "$1 ");  // so "Pyroar" doesn't re-match inside longer names
          }
        });
        var groups = {};
        Object.keys(hit).forEach(function (n) {
          var cands = byName[n];
          var withForm = cands.filter(function (r) { var t = formToken(r[2]); return t && low.indexOf(t) >= 0; });
          var hasFormRows = cands.some(function (r) { return formToken(r[2]); });
          var seenIds = {};
          groups[n] = (hasFormRows && withForm.length ? withForm : cands).filter(function (r) {
            var k = rowId(r); if (seenIds[k]) return false; seenIds[k] = 1; return true;
          });
          groups[n].forEach(function (r) { ids[rowId(r)] = 1; });
        });
        // Two names for the same slots (e.g. "Mankey" and "Annihilape"): keep one sprite, on the species' own name.
        var bySet = {};
        Object.keys(groups).forEach(function (n) {
          var k = groups[n].map(rowId).sort().join("\n"), own = groups[n].some(function (r) { return r[1] === n; });
          if (!bySet[k] || (own && !bySet[k].own)) bySet[k] = { n: n, own: own };
        });
        var keep = {}; Object.keys(bySet).forEach(function (k) { keep[bySet[k].n] = groups[bySet[k].n]; });
        addGuideSprites(it, keep);
        var list = Object.keys(ids);
        if (!list.length) return;
        var badge = document.createElement("span");
        badge.className = "step-badge";
        badge.title = "Box slots this step covers";
        var host = it.tagName === "TR" ? it.querySelector("td") : (it.querySelector(":scope > p") || it);
        host.insertBefore(badge, host.firstChild);
        var pm = section.match(/^Part\s*(\d+)/i);
        steps.push({ el: it, badge: badge, ids: list, part: pm ? +pm[1] : 0 });
      });
    });
  }
  function updateSteps(done) {
    steps.forEach(function (s) {
      var n = 0; s.ids.forEach(function (id) { if (done[id]) n++; });
      var ok = n === s.ids.length;
      s.badge.textContent = ok ? "✓" : n + "/" + s.ids.length;
      s.badge.classList.toggle("ok", ok);
      s.el.classList.toggle("step-done", ok);
    });
  }

  // ---------- export / import / reset ----------
  var bk = $("backup"), pending = null;
  function count(obj) { return Object.keys(obj || {}).filter(function (k) { return obj[k] && k.indexOf("phase:") !== 0; }).length; }
  function rowIds(g) {
    var ids = {}; (DEX[g].rows || []).forEach(function (r) { ids[rowId(r)] = 1; }); return ids;
  }
  function scopeGens() {
    var v = (document.querySelector('input[name="bk-scope"]:checked') || {}).value;
    return v === "gen" ? [state.gen] : GENS;
  }
  function payload() {
    var p = {}; scopeGens().forEach(function (g) { p[g] = load(g); });
    return { livingdex: 2, exported: new Date().toISOString(), progress: p };
  }
  function status(msg, bad) { var el = $("bk-status"); el.textContent = msg; el.classList.toggle("bad", !!bad); }
  function describe(prog) {
    return GENS.filter(function (g) { return prog[g] && count(prog[g]); }).map(function (g) {
      return DEX[g].label + ": " + count(prog[g]) + " / " + DEX[g].rows.length;
    }).join(" · ");
  }
  function refreshBackup() {
    var lbl = DEX[state.gen].label;
    $("bk-genlabel").textContent = lbl; $("bk-genlabel2").textContent = lbl;
    $("bk-summary").textContent = describe(payload().progress) || "Nothing ticked yet.";
  }
  function openBackup() {
    refreshBackup(); status("");
    if (bk.showModal) bk.showModal(); else bk.setAttribute("open", "");
  }
  $("backup-btn").addEventListener("click", openBackup);
  Array.prototype.forEach.call(document.querySelectorAll(".open-backup"), function (b) { b.addEventListener("click", openBackup); });
  bk.addEventListener("click", function (e) { if (e.target === bk) bk.close(); });
  Array.prototype.forEach.call(document.querySelectorAll('input[name="bk-scope"]'), function (r) { r.addEventListener("change", refreshBackup); });

  // Text codes: "LDX1:" + base64 of the JSON, so they survive chat apps and notes.
  function toCode(obj) {
    var bytes = new TextEncoder().encode(JSON.stringify(obj)), bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return "LDX1:" + btoa(bin);
  }
  function parseAny(text) {
    text = (text || "").trim();
    var m = text.match(/LDX1:([A-Za-z0-9+/=\s]+)/);
    if (m) {
      var bin = atob(m[1].replace(/\s+/g, "")), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      text = new TextDecoder().decode(bytes);
    }
    var data = JSON.parse(text);
    if (!data || typeof data.progress !== "object") throw new Error("not an export");
    var out = {};
    Object.keys(data.progress).forEach(function (g) {
      if (!DEX[g] || typeof data.progress[g] !== "object") return;
      var clean = {};
      Object.keys(data.progress[g]).forEach(function (id) { if (data.progress[g][id]) clean[id] = 1; });
      out[g] = clean;
    });
    if (!Object.keys(out).length) throw new Error("no gens");
    return out;
  }

  $("bk-download").addEventListener("click", function () {
    var gens = scopeGens();
    var name = "living-dex-" + (gens.length === 1 ? "gen" + gens[0] : "all") + "-" + new Date().toISOString().slice(0, 10) + ".json";
    var blob = new Blob([JSON.stringify(payload(), null, 1)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    status("Saved " + name + ".");
  });
  $("bk-copy").addEventListener("click", function () {
    var code = toCode(payload());
    function fallback() { $("bk-text").value = code; $("bk-text").select(); status("Couldn't reach the clipboard. The text is in the box below: copy it from there."); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(function () { status("Copied. Paste it into Import on the other device."); }, fallback);
    } else fallback();
  });

  function preview(text) {
    pending = null; $("bk-apply").disabled = true;
    var box = $("bk-preview");
    if (!text.trim()) { box.hidden = true; return; }
    try {
      pending = parseAny(text);
      var unknown = 0;
      Object.keys(pending).forEach(function (g) {
        var ids = rowIds(g); Object.keys(pending[g]).forEach(function (id) { if (!ids[id] && id.indexOf("phase:") !== 0) unknown++; });
      });
      box.textContent = "Found " + describe(pending) + (unknown ? " (" + unknown + (unknown === 1 ? " tick no longer matches a slot" : " ticks no longer match a slot") + "; kept but not shown)" : "");
      box.classList.remove("bad"); box.hidden = false; $("bk-apply").disabled = false;
    } catch (e) {
      box.textContent = "That isn't a living dex export."; box.classList.add("bad"); box.hidden = false;
    }
  }
  $("bk-text").addEventListener("input", function () { preview(this.value); });
  $("bk-file").addEventListener("change", function () {
    var f = this.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () { $("bk-text").value = r.result.length > 4000 ? "" : r.result; preview(r.result); if (pending) status("Loaded " + f.name + "."); };
    r.readAsText(f); this.value = "";
  });
  $("bk-apply").addEventListener("click", function () {
    if (!pending) return;
    var mode = (document.querySelector('input[name="bk-mode"]:checked') || {}).value;
    if (mode === "replace" && !confirm("Replace your ticks for " + Object.keys(pending).map(function (g) { return DEX[g].label; }).join(", ") + "? This can't be undone.")) return;
    Object.keys(pending).forEach(function (g) {
      var cur = mode === "merge" ? load(g) : {};
      Object.keys(pending[g]).forEach(function (id) { cur[id] = 1; });
      save(g, cur);
    });
    renderTracker(); refreshMarks(); refreshBackup();
    status("Imported (" + (mode === "merge" ? "merged" : "replaced") + ").");
    pending = null; $("bk-apply").disabled = true; $("bk-text").value = ""; $("bk-preview").hidden = true;
  });
  $("bk-reset").addEventListener("click", function () {
    if (confirm("Clear every tick for " + DEX[state.gen].label + "?")) {
      save(state.gen, {}); renderTracker(); refreshMarks(); refreshBackup(); status(DEX[state.gen].label + " cleared.");
    }
  });

  // Reopening the bare URL goes back to the last gen and view.
  if (!location.hash) {
    var last = (scrollMem.last || "").split("/");
    history.replaceState(null, "", "#gen" + (DEX[last[0]] ? last[0] : GENS[0]) + (last[1] === "tracker" ? "/tracker" : ""));
  }
  fromHash();
})();
