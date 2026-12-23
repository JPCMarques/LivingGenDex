# Places tab data

    export POKEEMERALD=... POKEFIRERED=... POKEPLATINUM=... POKEBW2=... PKHEX=... TRAVEL_OUT=/some/temp/folder
    for g in emerald firered platinum black2; do python3 tools/places/maps.py $g; done
    python3 tools/places/make.py <PokeAPI data/v2/csv> [-v]     # after yields.js; -v lists doubtful matches and places without a map

`maps.py` draws whole maps with the readers of `tools/tms`. `make.py` turns PokeAPI encounters into places and finds each map's PokeAPI area by its wild Pokémon and name
(`SAME` and `STILL` hold the names that differ and places with one waiting Pokémon). Ruby and Sapphire use Emerald's maps, Diamond and Pearl Platinum's, Black and White Black 2's.
Legends: Arceus and Scarlet/Violet come from PKHeX: levels only, no rates.

`places-gen{N}.js`: `{meth: [names], mon: [[sprite id, dex, name, [types], base HP, catch rate, "EVs", gender]], games: [[name, [[place, [[area, [map indexes], [[method, [[mon, rate, lowest, highest, condition?]]]]]]]]]]}`.
Rate: a percentage, `[["morning", 20], ...]`, or 0 when it has none. `places-maps-gen{N}.js`: maps in the walkthrough's format.
Raise `?v=` in `script()` in places.js when the data changes.
