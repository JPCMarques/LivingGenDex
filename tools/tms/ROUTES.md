# Drawn routes to TMs and EV spots

`routes.py` finds where each TM in `places.txt` is given, sold or lying in the games' own scripts, then the shortest walk from the closest Fly spot, and draws the maps on the way.

    export POKEEMERALD=... POKERUBY=... POKEFIRERED=... POKEPLATINUM=... POKEBW2=...   # decompilations
    export TRAVEL_OUT=/some/temp/folder
    for g in emerald ruby firered platinum diamond black2 black; do python3 tools/tms/routes.py $g -v; done
    python3 tools/tms/routes.py pack      # writes routes-tm.js and routes-tm-gen{3,4,5}.js

- `gba.py`: Gen 3 maps (dives, currents, ice, spin tiles, holes, mansion switches). `ds.py`: Gens 4 and 5.
- `fix.py`: places the scripts can't tell (goals, titles, closed doors, notes) and the EV spots.
- `-v` lists anything without a route. Expected: FireRed TM10 (Pickup only) and 18 TMs of Black and White, whose maps aren't in the Black 2 decompilation in the same shape.

Other keys: `ev:<place>` (EV spots), `ball:<place>` (Ball shops, `BALL` in fix.py) and `tut:<place>` (move tutors, `TUT` in fix.py; `TUTEND` is the last pin's text when the tutor has no exact tile). Black/White's Driftveil route stops at the market: the house isn't known by tile, only as the one to its right.
