# Walkthrough generator

Builds `walkthrough-gen4.js` (Platinum) and `walkthrough-gen5.js` (Black 2) from the community decompilations. Only layout
data is used (tile types, warps, items, trainers, encounters); no game graphics end up in this repo.

    git clone --depth 1 https://github.com/pret/pokeplatinum
    git clone --depth 1 --filter=blob:none --sparse https://github.com/fuddlesworth/pokebw2   # huge: check out only
        # /generated/ /res/text/ /res/trainers/data/ /res/field/*/*.json /res/field/scripts/ /res/field/maps/**/{*.csv,data.json,model.glb}
        # /res/field/props/*/models/**/{data.json,model.glb}
    POKEPLATINUM=/path POKEBW2=/path python3 tools/walkthrough/make.py

- `core.py`: reads both games' maps into one letter per tile, and walks them (Dijkstra) for the red routes. Routes in both games use the floor heights in the map files (`alt`, `walk`), so a route never hops between a bridge and the path below it. Black 2 also has two-layer tiles (`layer`), 2x2 boulders and holes that a boulder must fill (`hole`).
- `build.py`: `Ctx.panel(id, title, zones, routes, pins, abilities)` crops a map and adds markers. Castelia has no tile grid; `rail_space` draws its rails.
- `maps_gen4.py`, `maps_gen5.py`: every map panel. An anchor is a warp target, `zone>target#n`, `zoneA|zoneB` (border), `@x,y` or a character's id. A leg without a walkable path is left out and reported. Ability `push` also solves Strength boulders and numbers each push as a pin; `fit=n` crops the map to the route.
- `text-gen4.md`, `text-gen5.md`: the text. `@ id id` = maps, `> trainer_file` = boss table, `!catch` = catch list, `!honey` = Munchlax tree finder, `[] ` = checklist, `(B3)` = Bulbapedia part 3.
- Optional areas: `O()` panels in both map files (Strength boulders are solved for you); `slide()` in `maps_gen4.py` solves ice floors (Snowpoint Temple).
- Honey Trees: `TREES` and `honey()` in `maps_gen4.py`; the list order is the route order.
- `make.py`: weaknesses (Gen 2-5 chart), catch lists (first area in story order; `Z4`/`Z5` areas per section, `X4`/`X5` gifts and events).

Map format: `{t: title, w, h, g: run-length tiles, m: [[kind, x, y, text]], p: pins [[x, y, text, own number]], r: routes [x, y, x, y...], l: labels}`.
Tiles: `#` blocked, `.` path, `g` grass, `d` dark/very tall grass, `w` water, `s` sand, `n` snow, `m` mud, `i` ice, `b` bridge, `B` building,
`D` door, `v^<>` ledges, `F` waterfall, `C` Rock Climb, `S` bike slope, `O` hole for a boulder (Black 2).
Markers: `i` item, `h` hidden item, `t` trainer, `r` Rock Smash rock, `c` Cut tree, `o` boulder, `P`/`M`/`G` Pokémon Center, Mart, Gym.
