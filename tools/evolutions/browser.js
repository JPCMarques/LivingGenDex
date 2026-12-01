// Rebuilds evolutions.js (tracker "Evolution" column). The shell can't reach pokeapi.co, so paste this into
// the console of any page on https://pokeapi.co. When it finishes, window.__EVOLUTIONS_JS holds the complete
// file: save it as evolutions.js in the repo root.
//
// Source: /api/v2/evolution-chain/*. For each evolved species, the methods are grouped by evolved form
// (regional forms, Lycanroc, Basculegion...). In each group the current default method(s) (is_default) are
// kept; several are joined with " or ". Regional forms get the region and its game. The pre-evolution's form
// is named only when it matters (Galarian Linoone, Own Tempo Rockruff, White-Striped Basculin...).
// Keys: National Dex number, or "num|pokeapiForm" when a form evolves differently from the base form.
(async () => {
  const idOf = u => +u.split("/").filter(Boolean).pop();
  const T = s => s.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  const ITEM = { "kings-rock": "King's Rock", "deep-sea-tooth": "Deep Sea Tooth", "deep-sea-scale": "Deep Sea Scale", "dragon-scale": "Dragon Scale", "up-grade": "Up-Grade",
    "dubious-disc": "Dubious Disc", "razor-claw": "Razor Claw", "razor-fang": "Razor Fang", "oval-stone": "Oval Stone", "black-augurite": "Black Augurite", "peat-block": "Peat Block",
    "galarica-cuff": "Galarica Cuff", "galarica-wreath": "Galarica Wreath", "sweet-apple": "Sweet Apple", "tart-apple": "Tart Apple", "syrupy-apple": "Syrupy Apple",
    "cracked-pot": "Cracked Pot", "chipped-pot": "Chipped Pot", "unremarkable-teacup": "Unremarkable Teacup", "masterpiece-teacup": "Masterpiece Teacup",
    "auspicious-armor": "Auspicious Armor", "malicious-armor": "Malicious Armor", "scroll-of-darkness": "Scroll of Darkness", "scroll-of-waters": "Scroll of Waters",
    "leaders-crest": "Leader's Crest", "metal-alloy": "Metal Alloy", "prism-scale": "Prism Scale", "reaper-cloth": "Reaper Cloth", "whipped-dream": "Whipped Dream", "linking-cord": "Linking Cord" };
  const IT = x => x ? (ITEM[x.name] || T(x.name)) : "";
  const MOVE = x => T(x.name).replace("Ancientpower", "Ancient Power");
  const TOD = { day: "during the day", night: "at night", dusk: "at dusk", "full-moon": "on a full-moon night" };
  function txt(d) {
    const t = d.trigger.name, e = [];
    if (d.min_happiness) e.push("with high friendship"); if (d.min_affection) e.push("with high affection"); if (d.min_beauty) e.push("with high Beauty");
    if (d.held_item) e.push("holding " + IT(d.held_item)); if (d.known_move) e.push("knowing " + MOVE(d.known_move));
    if (d.known_move_type) e.push("knowing a " + T(d.known_move_type.name) + "-type move");
    if (d.party_species) e.push("with " + T(d.party_species.name) + " in the party"); if (d.party_type) e.push("with a " + T(d.party_type.name) + "-type in the party");
    if (d.relative_physical_stats === 1) e.push("with Attack > Defense"); if (d.relative_physical_stats === -1) e.push("with Attack < Defense"); if (d.relative_physical_stats === 0) e.push("with Attack = Defense");
    if (d.needs_overworld_rain) e.push("in the rain"); if (d.turn_upside_down) e.push("with the console upside down");
    if (d.near_special_rock) e.push("near the " + (d.evolved_pokemon_form && /glaceon/.test(d.evolved_pokemon_form.name) ? "Ice" : "Moss") + " Rock");
    if (d.location && !d.near_special_rock) e.push("at " + T(d.location.name));
    if (d.min_steps) e.push("after walking " + d.min_steps + " steps with Let's Go");
    if (d.needs_multiplayer) e.push("in a Union Circle");
    if (d.time_of_day && TOD[d.time_of_day]) e.push(TOD[d.time_of_day]);
    if (d.gender === 1) e.push("(♀ only)"); if (d.gender === 2) e.push("(♂ only)");
    let base;
    if (t === "level-up" || t === "in-battle-level-up") base = d.min_level ? "Lv. " + d.min_level : "Level up";
    else if (t === "use-item") base = "Use " + IT(d.item);
    else if (t === "trade") base = "Trade" + (d.trade_species ? " for " + T(d.trade_species.name) : "");
    else if (t === "spin") base = "Spin holding a Sweet";
    else if (t === "shed") base = "Empty party slot + Poké Ball when Nincada evolves";
    else if (t === "agile-style-move") base = "Use " + (d.used_move ? MOVE(d.used_move) : "Psyshield Bash") + " in agile style " + (d.min_move_count || 20) + " times, then level up";
    else if (t === "strong-style-move") base = "Use " + (d.used_move ? MOVE(d.used_move) : "Barb Barrage") + " in strong style " + (d.min_move_count || 20) + " times, then level up";
    else if (t === "use-move") base = "Use " + (d.used_move ? MOVE(d.used_move) : "the move") + " " + (d.min_move_count || 20) + " times, then level up";
    else if (t === "recoil-damage") base = "Lose " + (d.min_damage_taken || 294) + "+ HP to recoil without fainting, then level up";
    else if (t === "take-damage") base = "Take " + (d.min_damage_taken || 49) + "+ damage, then pass under the stone arch in Dusty Bowl";
    else if (t === "three-critical-hits") base = "Land 3 critical hits in one battle";
    else if (t === "three-defeated-bisharp") base = "Defeat 3 Bisharp holding a Leader's Crest, then level up";
    else if (t === "tower-of-darkness") base = "Clear the Tower of Darkness";
    else if (t === "tower-of-waters") base = "Clear the Tower of Waters";
    else if (t === "gimmighoul-coins") base = "Level up with 999 Gimmighoul Coins";
    else if (t === "meltan-candies") base = "400 Meltan Candy (Pokémon GO only)";
    else base = T(t);
    return (base + (e.length ? " " + e.join(" ") : "")).trim();
  }
  const REG = { alola: "in Alola (Sun/Moon, Ultra Sun/Ultra Moon)", galar: "in Galar (Sword/Shield)", hisui: "in Hisui (Legends: Arceus)", paldea: "in Paldea (Scarlet/Violet)" };
  const KEEP = { alola: "Alolan", galar: "Galarian", hisui: "Hisuian", paldea: "Paldean", "own-tempo": "Own Tempo", "white-striped": "White-Striped" };

  const list = await (await fetch("/api/v2/evolution-chain?limit=2000")).json();
  const urls = list.results.map(r => new URL(r.url).pathname), chains = [];
  let i = 0;
  await Promise.all(Array.from({ length: 10 }, async () => {
    while (i < urls.length) { const u = urls[i++]; for (let t = 0; t < 3; t++) { try { chains.push(await (await fetch(u)).json()); break; } catch (e) {} } }
  }));
  const EV = {}, regOf = {};
  const walk = (n, from) => {
    const id = idOf(n.species.url);
    n.evolution_details.forEach(d => { if (d.region) regOf[(d.evolved_pokemon_form && d.evolved_pokemon_form.name) || n.species.name] = d.region.name; });
    if (from) EV[id] = { from, rows: n.evolution_details.map(d => ({ def: !!d.is_default, ef: d.evolved_pokemon_form && d.evolved_pokemon_form.name,
      rf: d.required_pokemon_form && d.required_pokemon_form.name, t: txt(d) })) };
    n.evolves_to.forEach(c => walk(c, id));
  };
  chains.forEach(c => walk(c.chain, null));

  const res = {};
  for (const [id, o] of Object.entries(EV)) {
    const groups = {};
    o.rows.forEach(r => { (groups[r.ef || ""] = groups[r.ef || ""] || []).push(r); });
    const keys = Object.keys(groups), defKey = keys.includes("") ? "" : keys[0];
    for (const k of keys) {
      let pick = groups[k].filter(r => r.def); if (!pick.length) pick = groups[k];
      let t = [...new Set(pick.map(r => r.t))].join(" or ");
      if (k && regOf[k] && REG[regOf[k]]) t += " " + REG[regOf[k]];
      const rf = pick.map(r => r.rf).filter(x => x && /-/.test(x))[0];
      const e = { f: o.from, t };
      if (rf) { const m = Object.keys(KEEP).find(s => rf.endsWith("-" + s)); if (m) e.p = KEEP[m]; }
      if (id === "867") e.t = "Take 49+ damage, then walk under the stone arch in Dusty Bowl";
      if (id === "869") e.t = "Spin holding a Sweet (the Sweet, time of day and spin set the form)";
      if (id === "292") e.t = "have an empty party slot and a Poké Ball when Nincada evolves at Lv. 20";
      if (k === defKey) res[id] = e;
      if (k && id !== "869") res[id + "|" + k] = e;
    }
  }
  for (const k of Object.keys(res)) if (k.includes("|")) { const b = res[k.split("|")[0]], e = res[k]; if (b && b.t === e.t && b.f === e.f && b.p === e.p) delete res[k]; }

  const names = {}, need = [...new Set(Object.values(res).map(e => e.f))];
  i = 0;
  await Promise.all(Array.from({ length: 10 }, async () => {
    while (i < need.length) { const n = need[i++]; const j = await (await fetch("/api/v2/pokemon-species/" + n)).json(); names[n] = j.names.find(x => x.language.name === "en").name; }
  }));
  const body = Object.entries(res).map(([k, e]) => "  " + JSON.stringify(k) + ": " + JSON.stringify("From " + (e.p ? e.p + " " : "") + names[e.f] + ": " + e.t)).join(",\n");
  window.__EVOLUTIONS_JS = "// How each Pokémon evolves from its pre-evolution, keyed by National Dex number or \"num|pokeapiForm\".\n" +
    "// Generated Dec 2026 from PokeAPI evolution chains: the current default method (is_default), regional forms\n" +
    "// noted with the game they evolve in. Shown in the tracker's \"Evolution\" column. Rebuild: tools/evolutions/browser.js\n" +
    "window.EVOLUTIONS = {\n" + body + "\n};\n";
  console.log("done:", Object.keys(res).length, "entries");
})();
