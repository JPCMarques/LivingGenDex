# Travel distances

Measures how far every map is from each Fly landing spot, with all field moves. `travel.js` was written by hand from these results.

- `g3.py`: Emerald (`POKEEMERALD` = pret/pokeemerald checkout). Writes `r3.pkl`.
- `fly.py 4 0 1`, `fly.py 5 0 1`: Platinum and Black 2 (`POKEPLATINUM`, `POKEBW2`, as for `tools/walkthrough`). `fly.py 4 0 2` and `4 1 2` split the work.
- `q.py <gen> <map>[*][:n] ...`: closest Fly spots and the way there. `*` = to the first grass, `:n` = show the way from the n closest.
- `check.js`: run from this folder; lists tracker rows without directions and unused keys in `travel.js`.

Output goes to `TRAVEL_OUT` (default: current folder); don't commit it. Boulders that must fill a hole and maps on rails (Castelia, the bridges) aren't crossed.

`run(..., goals={(map, x, y): name})` in both files measures the way to a tile next to a person instead of to the first grass (used for the Money tab).

## Drawn routes
`python3 tools/travel/routes.py 3|4|5` (same environment variables) writes `routes-gen{N}.js` (maps and which map goes with which text) and `routes.js`
(hashes of the texts that have one, so the tracker knows where to show its button). `-v` lists what each text was matched to: **check that list after editing `travel.js`**.
A text is matched by its Fly spot and step count; `SPEC` at the top gives the goal where that isn't enough. If a text changes and this isn't run again, its button disappears.
