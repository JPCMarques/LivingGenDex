// Step 3: node 3-build.js  (needs rowmap.json from step 1 and out.json from step 2) -> ../../encounters.js
const fs = require("fs");
const out = JSON.parse(fs.readFileSync("out.json", "utf8")), rm = JSON.parse(fs.readFileSync("rowmap.json", "utf8"));
const E = {}; let n = 0;
for (const [q, ids] of Object.entries(rm)) {
  let lines = out[q]; if (!lines) continue;
  // Sword/Shield: PokeAPI "walk" = hidden (!) grass encounters, "overworld" = visible symbol spawns.
  if (/#(sword|shield)#/.test(q)) lines = lines.map(l => l.replace(/\bOverworld \(water\)/g, "Seen on water").replace(/\bOverworld\b/g, "Seen in grass").replace(/\bWalking\b/g, "Hidden in grass"));
  for (const id of ids) { E[id] = lines; n++; }
}
const body = Object.entries(E).map(([k, v]) => "  " + JSON.stringify(k) + ": " + JSON.stringify(v)).join(",\n");
fs.writeFileSync("../../encounters.js", "// Wild encounter rates for the tracker, keyed by row id (num|name|form|box).\n// Generated Dec 2026 from PokeAPI encounter data for each row's game and suggested places (Gens 3-8, Sword/Shield).\nwindow.ENCOUNTERS = {\n" + body + "\n};\n");
console.log("rows with rates:", n);
