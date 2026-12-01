# Encounter rates (tracker "Encounter rate" column)

`encounters.js` is generated; rebuild it after changing rows or Where cells in `data.js`.
Run the node steps from this folder.

1. `node 1-queries.js` → `queries.json`, `rowmap.json`. For each row in Gens 3–8 (not LA/SV carts): the boxed
   species, the PokeAPI version from the Cart column, and the places named in Where.
2. The shell can't reach pokeapi.co, so open any page on https://pokeapi.co in a browser, run
   `window.__Q = <queries.json>;` then paste `2-browser.js`. Save `window.__OUT` as `out.json` here.
3. `node 3-build.js` → `../../encounters.js`.

PokeAPI has no rates for Scarlet/Violet or Legends: Arceus, so those rows stay blank.
`queries.json`, `rowmap.json` and `out.json` are scratch files; don't commit them.
