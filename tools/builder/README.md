# Builder data

    POKEAPI_CSV=/path/to/pokeapi/data/v2/csv python3 tools/builder/make.py

Writes `builder-gen3.js` to `builder-gen9.js`. Run `tools/tms/make.py` first if TM or tutor lists changed: names must match.

- `make.py`: stats, types, Abilities and learnsets as they were in each game (PokeAPI "past" and changelog tables).
- `rules.py`: what each move is worth beyond its power, for the story and for competitive play. Edit this to change suggestions.
- `lamoves.txt`: Legends: Arceus power, accuracy and PP.

`BUILD[gen] = {types, chart, abil, mon, games}`
- `mon`: `[pokeapiId, dex, name, types, stats, abilities, weight, prevIndex, evolution text, flags, eggGroups, slug]`.
  Flags: 1 legendary, 2 mythical, 4 obtainable in that generation, 8 in this site's tracker, 16 can evolve from prev in this generation.
- `games[].moves`: `[name, type, 0 physical / 1 special / 2 status, power, accuracy, PP, story value, competitive value, damage rule, tags, note]`.
- `games[].learn[mon]`: strings of base-36 pairs: level-up (move + level), machine, tutor, Egg, reminder or form change.
