# LivingGenDex: notes for Claude

Static GitHub Pages site (repo root, branch `main`) with living dex guides and trackers for Gens 3–9.
Live site: https://jpcmarques.github.io/LivingGenDex/

## Files
- `index.html`, `style.css`, `app.js`: the whole app (no build step, no framework).
- `encounters.js`: generated `window.ENCOUNTERS = {rowId: ["Place: method rate", ...]}` for the tracker's
  "Encounter rate" column (PokeAPI data, Gens 3–8 Sword/Shield; SV and LA have none). Rebuild with
  `tools/encounter-rates/` (see its README) after editing rows or Where cells. Rates for Gallade (Ralts) and the Gen 5
  Timburr and Axew lines were added by hand from the decompilations: keep them if a rebuild drops them.
- `evolutions.js`: generated `window.EVOLUTIONS = {"num" or "num|pokeapiForm": "From X: method"}` for the tracker's
  "Evolution" column (PokeAPI evolution chains, current default method; regional forms name their game).
  Rebuild by pasting `tools/evolutions/browser.js` into a console on pokeapi.co.
- `travel.js`: hand-written `window.TRAVEL` for the tracker's "Get there" line under Where (`wayTo()` in app.js): quickest way to each
  place from the closest Fly / glide / taxi spot. Species entries win over place entries; place keys must match the Where cell exactly, or
  its start with `*`. If you edit a Where cell, update its key (`node tools/travel/check.js` lists rows without directions and unused keys).
  Gens 3–5 spots and step counts were measured on the decompilations' maps (`tools/travel/`); Gens 6–9 use Bulbapedia's fly lists.
- `routes.js`, `routes-gen{3,4,5}.js`: **generated** by `tools/travel/routes.py`: the map behind the tracker's "Show route" button (`openRoute()` in walkthrough.js). Run it again after editing a Gens 3–5 text in travel.js.
  Gens 6–9 have none: there are no tile maps for them.
- `data.js`: generated data. `window.DEX[gen] = {region, label, games, guide (HTML), rows, unob}`.
  - Row: `[num, name, form, box, where, cart, note, {f: pokeapiFormSlug|null, fem: bool}]`.
  - Row id (used for progress) = `num|name|form|box`. Don't change these casually: saved ticks depend on them.
- `walkthrough.js`: the Walkthrough tab (Gens 4, 5 and 6; Gen 3 has only the special Pokémon; `HAS`): loads `walkthrough-gen{N}.js` on first visit and draws its
  tile maps as SVG, plus marker switches, the enlarged view and the trainer's team pop-up (`openTeam()`: splits the marker text
  "Class Name (double battle): Species Lv, ..."; sprite, types and weaknesses come from the generated `mon` list, indexed by the marker's 5th field; `mon()` in make.py uses that game's type chart and the trainer Pokémon's Ability;
  `mon` entries also hold the EVs given; the 6th field is Def, Sp. Def per Pokémon: `stats()` in make.py repeats the games' own Nature and IV sums. Boss tables use it too).
- `special.js`: hand-written "Special Pokémon" entries (Gens 3–6): the last section of the Walkthrough tab (Gen 3's tab has nothing else). `mon` lists the tracker species that get a "How to get it" link
  to `#gen{N}/walkthrough/{id}` (`howLine()` in app.js, `special()` and `specialHtml()` in walkthrough.js). Conditions were read from the decompilations.
- `walkthrough-gen4.js` (Platinum), `walkthrough-gen5.js` (Black 2, White 2 notes): **generated**, don't edit. Text lives in
  `tools/walkthrough/text-gen{N}.md`, map panels in `maps_gen{N}.py` (routes in both games follow floor heights and solve Strength boulders), catch lists and boss tables in `make.py`; see the README there. The last section, "Optional areas" (map ids start with `o`), covers side caves, towers and ruins.
  Gen 4 also has three sections with ids of their own, which don't count as `sec`: "Honey Tree route" (`w4-honey`) "Unown: all 28 forms" (`w4-unown`) and, last, "Great Marsh: full guide" (`w4-greatmarsh`; maps from `marsh()` in maps_gen4.py, which also counts the item lap's steps; `!marshcal` = Area 1's 32-day calendar, `marshCal()` in walkthrough.js; catch odds came from solving the Safari battle turn by turn). `!unown` is its checklist (`unownList()` in app.js; ticks are `phase:unown-a` keys in `livingdex:gen4`, so they're exported but don't count as slots); `ruins()` in maps_gen4.py draws the seven rooms.
- `walkthrough-gen6.js` (X, Y notes): **generated** by `tools/walkthrough/xy.py` from `text-gen6.md` and `trainers-gen6.js`. No maps: `!fights place` lines make tappable trainer buttons (`data-team`, `Battle.open()`), `> name` boss tables, catch lists are in `CATCH`.
  No reusable tile maps of X/Y exist: Dittobase's terms forbid copying its maps or reading them with bots (link only), Bulbapedia's and Serebii's are copyrighted, so routes link out. Real maps would need the user's own cartridge dump.
- `places.js`: the Places tab (every gen): pick a place, see its map (Gens 3–5) and wild Pokémon with rate, levels, EVs and gender; clicking one opens the catch calculator (`chance()`, `balls()`: one formula per generation).
  Data: `places-gen{N}.js` and `places-maps-gen{N}.js`, **generated** by `tools/places` (see its README), loaded on the first visit. Settings in `localStorage["livingdex:places"]`. Serebii links show only for pages the tracker already links to.
- `balls.js`: hand-written `BALLSHOPS[game]`: where each Ball is sold, shown in the catch calculator. Gens 3–5 places get a drawn route (`<game index>_ball:<place>` in `routes-tm`; zones in `BALL` in `tools/tms/fix.py`, so add new places there and rebuild); Gens 6–9 link to Serebii or Bulbapedia.
- `money.js`: the Money tab (every gen): hand-written methods, renders through `Money.html(gen)`. Prize amounts for Gens 3–5 were computed from the
  decompilations (last Pokémon's level × 4 × class value, ×2 for doubles, ×2 with the Amulet Coin); Gens 6–9 come from the sources listed in each entry. No glitches.
  Trainer rows have a "Get there" line (5th value); Gens 3–5 step counts come from `tools/travel` with `goals` (see its README).
  `COINS` holds the Game Corner section (Gens 3 and 4; the others say there is none). Slot returns come from `tools/coins/make.py`, which runs the decompilations' own slot code with a blind player and a player who aims for 7s.
- `moves.js`: the Moves tab (every gen), top to bottom: recommended catcher setups (`C`; levels, places and learnsets checked against PokeAPI), TM lists with
  game / type / how filters (`tmHtml()`, `tmDraw()`), and Move Reminder and Move Deleter places, prices, Heart Scales and how to farm them (`M`, `farm`). `Moves.html(gen)`, then `Moves.wire()`.
  Black 2's Reminder and Deleter are at the PWT, not Mistralton (that's Black and White).
- `hm.js`: "HM helpers" in the Moves tab (Gens 3–6): the fewest Pokémon that carry the HMs you need, four each (`solve()`; checked against brute force). Works from `Builder.data()` and `Builder.ticked()`; cost = badges needed + evolving (`effort()`).
  Options (collected only, evolving, starters, legendaries, HMs left out per game) in `localStorage["livingdex:hm"]`. Link: `#gen{N}/moves/hm`.
- `tms.js`: **generated** `window.TMS[gen] = [{n: game, use, rows: [TM, move, type, P/S/T, power, place, how]}]`, sorted by type, then power. Places and prices live in
  `tools/tms/places.txt`; `tools/tms/make.py` adds type and power as they were in that game (PokeAPI CSVs). Icons: money = can be bought, gold 1 = only one in the game, blue arrow = can be had again.
  Gens 3–5 places were checked against the decompilations (Diamond, Pearl, Black and White lists come from Pokémon Database), Gens 6–9 come from the sources on the page.
- `routes-tm.js`, `routes-tm-gen{3,4,5}.js`: **generated** by `tools/tms/routes.py` (see `tools/tms/ROUTES.md`): drawn routes from the closest Fly spot to every TM (shops too) and every EV spot.
  `routes-tm.js` is the small index (`TM_ROUTE_IDS`) that decides where a "Show route" button appears (`Walkthrough.spotBtn()`), the big files load on the first click. Keys: `<list index>_<TM>_<0|1>` and `<game index>_ev:<place>[#<level>]`.
  Move tutors use keys `<game index>_tut:<place>`: zones in `TUT` in `tools/tms/fix.py`, whose names must match the place in `places.txt` up to the first `:` (brackets dropped). Run it again after editing `places.txt`, the order of the TM lists or `progress.txt`. Diamond/Pearl use Platinum's maps and Black/White Black 2's, with a note; Gens 6–9 have none.
- `tms.js` also holds HMs and move tutor lists (`use: "tutor"`, named "Game: tutors"). `tutorWay()` in moves.js draws their Show route button (Gens 6–8: `TUTORAT`, a line plus a page with a map); `PAY` holds how to farm what they charge (Shards, BP, Armorite Ore), sources in `PAYSRC`. `Moves.jump()` handles `#gen3/moves/<list>_<moveslug>`, `/reminder`, `/egg`, `/tms`, `/catcher`.
- `builder.js`: the Builder tab (every gen): four moves for one Pokémon, or a team from the ticked slots. `best()` scores sets with the damage formula against
  likely opponents (`targets()`), `late()`/`LATE` lists places that open after the League, `src()` the move-source switches, `opt.sure` prefers moves that can't miss. Raise `VER` when the data format changes.
- `builder-gen{3..9}.js`: **generated** by `tools/builder/make.py` (format in its README), loaded only when the tab opens. Move values live in `tools/builder/rules.py`;
  what opens with N badges in `tools/builder/progress.txt` (places, field moves, evolution items), used by the badge filter (`cap()`, `within()`, `minLevel()` in builder.js) and for EV spots (`G.ev`).
  EV items are hand-written in `ITEMS` in builder.js.
- Builder "EVs it has now" (`evNow()`, `evRange()`): from the typed stats (`data-st`) and optional IVs (`data-iv`) it tries every IV and EV total that gives the number, caps the ranges at 510 in total, then counts battles at the best reachable EV spot (`opt.boost`: Macho Brace, Power item, Pokérus).
- Test after ANY edit to `openRoute()` that every Show route button in the tracker, Moves and Builder still opens a map.
- Builder: "Pick from" (`opt.pool`: ticked / obtainable / tracker), "Good for" and the starter show only for teams; `goal()` and `starts()` ignore them for one Pokémon, which always gets a story set.
- Builder blacklist: the red "no" button on a team card adds the Pokémon's slug to `opt.ban[gen]`; `lineOf()` also blocks what it evolves from and into, not its sister evolutions. Only the suggested teams use it.
- `battle.js`: the "My team" overlay (bottom right, every page and generation) and the picks against each trainer Pokémon: in the trainer pop-up (`popup()`, called by `openTeam()`), in the boss tables (`tables()`, `[data-boss]` = the trainer's
  marker text) and through the overlay's search (any trainer in Gens 3–6, any "Pokémon level" list in every gen). `damage()` was checked against @smogon/calc; `plan()` ranks by turns needed + HP lost. Also adds "Strong against" (types its attacks hit for double) and its moves.
  `battle()` plays a whole battle turn by turn (beam search): HP carries over, switches and items give a free hit, only items the shops sell by then (`SHOPS`, by the trainer's badge count) are used; under 5% HP counts as fainted.
  PP count in every plan (`pp`/`mk` in the state; moves' own PP, no PP Ups, Pressure takes 2) and carry over between League fights, since shops sell nothing that restores them.
  Items setting (`mode()`, Gens 3–6, "Healing items" in the overlay): 0 allowed, 1 none in battles, 2 none in the League either. In mode 2 `league()` plays all five fights in a row (`journey()`: HP, fainted and PP carry over; in Gens 5 and 6 it also finds the best order), used by the boss tables (`bare()`) and by the pop-ups of League members in every Gens 3–6 game; `retry()` is the quick version for `advise()`.
  `fight()` is what's shown: `battle()` once per team member as the one sent out first, best result wins (the party's order is never assumed); `starts()` says who to put first. `advise()` uses plain `battle()` for speed.
  Opponents follow each generation's trainer AI: `sendOut()` (who comes after a KO) and `switches()` (chance of switching mid-battle), ported from pokeemerald `battle_ai_switch_items.c`, pokeplatinum `trainer_ai.c` + `battle_lib.c` and
  github.com/fuddlesworth/pokebw2 `src/battle/client/client.c`, bugs included, and checked against a line-by-line port on ~3,000 random match-ups. Random switches happen on the turn their chances add up to 50%, lower ones show as "may switch to". Gens 6–9: Gen 5's rule for KOs only (a guess).
  `F.order` = the order they come out (one can appear twice); each stay starts with an `in` step, `foe` = it switches while you attack.
  `bosses()` fills the walkthrough's tables and healing boxes (`.bt-heal`; the League also counts healing between fights). `advise()` (lost, or more than `MANY` items): quickest fixes by estimated time: levels, moves (single-copy TMs get an alternative), swaps with ticked Pokémon (`ticks()`, typed levels in `livingdex:team`'s `box`). Runs only when its box scrolls into view.
  While a modal dialog is open the overlay lives inside it (`home()`), otherwise it couldn't be clicked. Uses `Builder.data/learn/stats/abil`.
- `trainers-gen{3,4,5}.js`: **generated** by `tools/battle/make.py` (format in its docstring): every trainer of Emerald, Ruby/Sapphire, FireRed, Platinum and Black 2/White 2 with IVs, Nature, Ability slot, moves and the badges you hold by then (from `tools/builder/progress.txt`; -1 unknown). Raise `VER` in battle.js when it changes. No data for Diamond/Pearl, Black/White, OR/AS and Gens 7–9.
- `trainers-gen6.js` (X and Y): **generated** by `tools/battle/xy.py` from `xy-trainers.txt` (transcribed from the community spreadsheet "X/Y Sheets"; Gym Leaders and the League checked against Serebii and Bulbapedia) and `xy-places.txt` (place and badges per trainer; `skip` = Multi Battle partner). A 6th value on a Pokémon = its Mega form, used from the start and sent out last. Sky Trainers use only Pokémon allowed in Sky Battles (`sky`, `GROUNDED`, `LOWMOVES` in battle.js).
- `seen.js`: the Seen tab (Gen 4 only, `Seen.has()`): mark missing Sinnoh Dex numbers (text box or grid), get the quickest trip (`plan()`: least time per new Pokémon), story sightings, and every way per Pokémon.
  `seen-gen4.js` (trainers, wild rates, one-offs; Platinum) and `routes-seen-gen4.js` (drawn routes, keys `seen:<spot>` in `spotBtn()`) are **generated** by `tools/seen/make.py`, which reuses `tools/tms/routes.py`. Story battles' badges, the rest of the hand-written facts (`STORY`, `SPECIAL`, partners) are in that file.
  Rule behind it: a missing Pokémon means its trainers weren't beaten; Leaders and Gym trainers are gone after the badge; places that need the National Dex are left out; Vs. Seeker rematch levels open with the story (`UN`).
- `sidebar.js`: the collapsible index (left column from 1100px, drawer with an "Index" button below that), built from h2/h3 or, in the Tracker, from the boxes. Only on pages longer than three screens.
- Sprites load from PokeAPI at runtime (nothing stored in the repo).

## Saved state (browser only)
- `localStorage["livingdex:gen{N}"]` = `{rowId: 1, "phase:{i}": 1}`. `phase:` keys are ticked speed-plan rows.
- `livingdex:sprites` caches form sprite URLs.
- `livingdex:walkmap` = `{i, h, t}`: which map markers show (items, hidden items, trainers).
- `livingdex:builder`: the Builder tab's choices (Pokémon per gen, level, nature, goal, sources).
- `livingdex:team` = `{gen: {g: game index, m: [{i: slug, l: level, a: ability index, v: [move names], auto}], it: items setting 0/1/2}}`: the team overlay. `livingdex:index` = "0" when the index is hidden on wide screens.
- `livingdex:seen` = `{miss: [National Dex ids], b: badges, st: starter, story, grid}`: the Seen tab.
- `livingdex:honeyid`: Trainer ID typed into the Munchlax tree finder (`honey()` in walkthrough.js).
- `livingdex:scroll` = `{last: "gen/view", pos: {"gen/view": {y, a, o}}}`: scroll spot per gen and view, restored on
  reload. `a` anchors to the tracker row (`r:rowId`) or guide block (`g:index`) at the top of the screen, `o` its
  offset under the header; `y` is the pixel fallback. Opening the bare URL goes to `last`.
- Export / Import dialog: file or `LDX1:` base64 text code, merge or replace, per gen or all.

## Features in app.js
- Hash routing `#gen{N}[/tracker|/walkthrough[/honey]|/places|/seen|/money|/moves[/target]|/builder]` (`/honey` opens the Gen 4 Honey Tree section, `jumpTo()`). Guide, Tracker and Walkthrough keep separate scroll positions (saved, see above).
- Tracker search (`#q` + scope `#qin`: name or place / Pokémon / place): accent-, case- and punctuation-insensitive
  (`fold()`), every word must match, Dex numbers work, matches get `<mark>` (`hl()`), box slots that don't match
  are dimmed (`.slot.miss`). "/" or the Search button by the boxes jumps to it. Sticky under the header (`--top-h`, kept in step by a
  ResizeObserver): the whole toolbar on desktop, only the `.search` row on phones (toolbar is display:contents there).
- Tracker "Nat. Dex" column (`dexNo()`, #0387 style); on phones it's hidden and shown before the name instead.
- Tracker "Gender ratio" column: `GENDER_RATE` in app.js (PokeAPI gender_rate per Dex number, female eighths,
  x = genderless; #916 hand-fixed). Also shows the boxed species' ratio when it differs (Ralts for Gallade).
- Tracker "EVs given" column (`evYieldCell()`): EVs for defeating the row's Pokémon, and the boxed one when that differs. `yields.js` is **generated** by `tools/yields/make.py` (also has catch rates); Gens 3–5 differences come from the decompilations. Legends: Arceus rows stay blank.
- Long press (450 ms), right-click or the menu key on a box slot or guide sprite opens `openMon()`: the tracker row(s) as a pop-up (where, route, rate, evolution, notes, Mark collected). `swallow` stops the release from ticking the slot.
- Box tracker (30-slot boxes), tracker table, step badges (`buildSteps`), guide sprites that tick slots.
- Time left (`TIME` table in app.js): one entry per row of each guide's speed-plan time table. Rows with
  Pokémon shrink as slots are ticked; rows without Pokémon only clear via their Done tick.
- Walkthrough catch reminders: `<li data-mon="Species" data-form="west sea">` get the guide's tickable sprites (`renderWalk`).
- `placeLink()`: "map ↗" links to Serebii PokéArth, built from name patterns (dirs: hoenn/3rd, sinnoh/4th,
  unova, kalos, alola, galar, hisui, paldea, kitakami, terarium). Slugs keep ' . - like Serebii
  (n'scastle, mt.pyre); `SLUG_FIX` maps places Serebii files elsewhere. All generated URLs verified Dec 2026;
  re-check after editing Where cells (the shell can't reach serebii.net, so fetch from a browser on serebii.net).

## Guide rules (all gens)
Legal, non-shiny Pokémon only; every HOME-supported form and gender difference; box base forms, evolve on
Switch. No exploits, except: DNS Mystery Gift for DS events, and FireRed ACE (Deoxys ×4 via Aurora Ticket,
Wishmaker Jirachi via PKHeX + Gen 3 ACE Pokémon Builder) as long as Pokémon stay legal. No Pokémon GO.
Gen 3 uses only GBA games (Emerald home cart, Ruby, Sapphire, FireRed ACE); Pal Park via HGSS.

## Workflow
- Guide source for Gens 3, 8, 9 was markdown; Gens 4–7 came from docs. The generator lived outside the repo,
  so edit `data.js` directly (or rebuild it with a script) and keep row ids stable.
- Test with Playwright against `file://.../index.html#genN` before pushing.
- Commit as JPCMarques and push to `main`.
