// Step 2: paste into the console of a page on https://pokeapi.co (same origin, so no CORS issues),
// after setting  window.__Q = <contents of queries.json>;
// It fetches /api/v2/pokemon/{n}/encounters per species and leaves the result in window.__OUT
// (a JSON string). Save that string as out.json next to this file.
//
// Query format: "speciesNum#version#Place A~Place B". Each place is matched to PokeAPI location
// areas whose name contains its slug ("Route 201" -> "...-route-201-..."). Gen 4 style slot data is
// summed per condition: time of day / season / weather / weekday are shown as a breakdown, default
// states (no swarm, radar off, empty GBA slot, radio off) are assumed, and other conditions (swarm,
// Poké Radar, dual-slot, story flags) are listed only when they raise the rate. Gifts and one-time
// encounters are skipped.
(async () => {
  const VERS = { sword: ["sword", "the-isle-of-armor-sword", "the-crown-tundra-sword"], shield: ["shield", "the-isle-of-armor-shield", "the-crown-tundra-shield"] };
  const DEF = new Set(["swarm-no", "radar-off", "slot2-none", "radio-off", "great-marsh-daily-slot-none", "item-none", "other-none", "story-progress-none"]);
  const grp = v => /^time-(morning|day|night)$/.test(v) ? "tod" : /^time-minute/.test(v) ? "minute" : /^time-\d/.test(v) ? "hour" : /^weather-/.test(v) ? "weather"
    : /^(season|weekday|swarm|radar|slot2|radio)-/.test(v) ? v.split("-")[0] : /^(honey-tree|headbutt-tree|friend-safari)/.test(v) ? v.split("-").slice(0, 2).join("-")
    : /^great-marsh-daily/.test(v) ? "marsh" : v;
  const AXES = new Set(["tod", "season", "weekday", "minute", "hour", "weather"]);
  const DOM = {
    tod: ["time-morning", "time-day", "time-night"], season: ["season-spring", "season-summer", "season-autumn", "season-winter"],
    weekday: ["weekday-sunday", "weekday-monday", "weekday-tuesday", "weekday-wednesday", "weekday-thursday", "weekday-friday", "weekday-saturday"],
    minute: ["time-minute-00-to-19", "time-minute-20-to-39", "time-minute-40-to-59"]
  };
  const ML = { walk: "Walking", "dark-grass": "Dark grass", "old-rod": "Old Rod", "good-rod": "Good Rod", "super-rod": "Super Rod", surf: "Surfing", "rock-smash": "Rock Smash", headbutt: "Headbutt",
    "grass-spots": "Rustling grass", "cave-spots": "Dust cloud", "bridge-spots": "Bridge shadow", "super-rod-spots": "Fishing (ripples)", "surf-spots": "Surfing (ripples)",
    "yellow-flowers": "Yellow flowers", "purple-flowers": "Purple flowers", "red-flowers": "Red flowers", "rough-terrain": "Rough terrain", sos: "SOS call",
    "bubbling-spots": "Fishing (bubbling spot)", overworld: "Overworld", "overworld-water": "Overworld (water)", "overworld-flying": "Overworld (flying)",
    "overworld-special": "Overworld (special)", "overworld-flying-special": "Overworld (flying, special)", "overworld-water-special": "Overworld (water, special)",
    horde: "Horde", "honey-tree": "Honey tree", "roaming-grass": "Roaming", "roaming-water": "Roaming", wanderer: "Wanderer", "wanderer-water": "Wanderer (water)",
    "overworld-dirt": "Overworld (dirt)", "hidden-grotto": "Hidden Grotto", "island-scan": "Island Scan", "feebas-tile-fishing": "Fishing (Feebas tiles)",
    seaweed: "Diving (seaweed)", "sos-from-bubbling-spot": "SOS (bubbling spot)", "berry-trees": "Berry tree", "headbutt-low": "Headbutt (low)",
    "headbutt-normal": "Headbutt", "headbutt-high": "Headbutt (high)" };
  const SKIP = new Set(["gift", "gift-egg", "static", "only-one", "npc-trade", "pokeflute", "squirt-bottle", "wailmer-pail", "devon-scope", "snag", "snag-rematch",
    "max-raid", "dynamax-adventure", "colosseum-bonus-disc-us", "colosseum-bonus-disc-jpn", "pokespot"]);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const VL = v => ({ "swarm-yes": "swarm", "radar-on": "Poké Radar", "slot2-ruby": "Ruby in slot 2", "slot2-sapphire": "Sapphire in slot 2", "slot2-emerald": "Emerald in slot 2",
    "slot2-firered": "FireRed in slot 2", "slot2-leafgreen": "LeafGreen in slot 2", "radio-hoenn": "Hoenn Sound", "radio-sinnoh": "Sinnoh Sound" }[v]
    || v.replace(/^great-marsh-daily-slot-.*/, "on its Great Marsh day").replace(/^(story-progress|other|item)-/, "").replace(/-/g, " "));
  const AXL = v => v.replace(/^time-|^season-|^weekday-|^weather-/, "").replace(/^minute-/, "min ").replace(/-/g, " ");
  const rate = (es, st) => { let s = 0; for (const e of es) if (e.c.every(v => st[grp(v)] !== undefined ? st[grp(v)] === v : DEF.has(v))) s += e.p; return Math.min(s, 100); };
  const combos = ax => { let out = [{}]; for (const [a, vals] of Object.entries(ax)) { const n = []; for (const o of out) for (const v of vals) n.push({ ...o, [a]: v }); out = n; } return out; };
  function describe(es) {
    const ax = {}, sp = new Set();
    for (const e of es) for (const v of e.c) { const g = grp(v); if (AXES.has(g)) (ax[g] = ax[g] || new Set()).add(v); else if (!DEF.has(v)) sp.add(v); }
    for (const k in ax) ax[k] = DOM[k] || [...ax[k]];
    const sc = combos(ax), base = sc.map(s => [s, rate(es, s)]), by = {};
    base.forEach(([s, r]) => { (by[r] = by[r] || []).push(Object.values(s).map(AXL).join(" ")); });
    const rs = Object.keys(by).map(Number);
    const txt = rs.length === 1 ? (rs[0] ? rs[0] + "%" : "") : rs.filter(r => r > 0).sort((a, b) => b - a).map(r => by[r].join("/") + " " + r + "%").join(", ");
    const mx = Math.max(...base.map(b => b[1])), vars = [];
    for (const v of sp) { const r = Math.max(...sc.map(s => rate(es, { ...s, [grp(v)]: v }))); if (r > mx) vars.push(VL(v) + " " + r + "%"); }
    return [txt, vars];
  }
  const fix = s => s.replace(/\(before hall of fame (\d+)%; hall of fame (\d+)%\)/g, (m, a, b) => a === b ? a + "%" : "before Hall of Fame " + a + "%, after " + b + "%")
    .replace(/\b(\d+) (\d+) different unown caught/g, "$1–$2 Unown caught")
    .replace(/\b([Bb]?)(\d+)f(small)?\b/g, (m, b, n, sm) => b.toUpperCase() + n + "F" + (sm ? " small" : ""))
    .replace(/Pwt/g, "PWT").replace(/pokemon/g, "Pokémon").replace(/ · Walking/g, " · Main — Walking");

  const Q = window.__Q, cache = {}, sp = [...new Set(Q.map(q => q.split("#")[0]))];
  let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (i < sp.length) { const n = sp[i++]; for (let t = 0; t < 3; t++) { try { cache[n] = await (await fetch("/api/v2/pokemon/" + n + "/encounters")).json(); break; } catch (e) {} } }
  }));
  const res = {};
  for (const q of Q) {
    const [n, v, pl] = q.split("#"), vers = VERS[v] || [v], data = cache[n] || [], lines = [];
    for (const place of pl.split("~")) {
      const slug = place.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[.']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const re = new RegExp("(^|-)" + slug + "(-|$)"), per = [];
      for (const a of data.filter(a => re.test(a.location_area.name))) {
        const ent = {};
        for (const d of a.version_details) {
          if (!vers.includes(d.version.name)) continue;
          for (const e of d.encounter_details) { if (SKIP.has(e.method.name)) continue; (ent[e.method.name] = ent[e.method.name] || []).push({ p: e.chance, c: e.condition_values.map(c => c.name) }); }
        }
        const parts = [];
        for (const [m, es] of Object.entries(ent)) {
          const [t, vars] = describe(es);
          if (!t && !vars.length) continue;
          parts.push((ML[m] || cap(m.replace(/-/g, " "))) + (t ? " " + t : "") + (vars.length ? " (" + vars.join("; ") + ")" : ""));
        }
        if (parts.length) {
          const suf = a.location_area.name.replace(/^(hoenn|sinnoh|unova|kalos|alola|galar)-/, "").replace(re, "-").replace(/^-+|-+$/g, "").replace(/(^|-)area$/, "").replace(/-/g, " ").trim();
          per.push([suf, parts.join(", ")]);
        }
      }
      if (!per.length) continue;
      if (per.length === 1 || per.every(p => p[1] === per[0][1])) lines.push(place + ": " + per[0][1]);
      else lines.push(place + ": " + per.slice(0, 3).map(p => (p[0] ? cap(p[0]) + " — " : "") + p[1]).join(" · ") + (per.length > 3 ? " · +" + (per.length - 3) + " more areas" : ""));
    }
    if (lines.length) res[q] = lines.map(fix);
  }
  window.__OUT = JSON.stringify(res);
  console.log("done:", Object.keys(res).length, "of", Q.length, "queries have rates");
})();
