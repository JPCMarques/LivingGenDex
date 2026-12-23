// Where each game sells each Ball, for the catch calculator in the Places tab. "Ball: [note] place; place": story order, any badge limit in the note.
// Gens 3 to 5 come from the games' own shop lists (Diamond, Pearl, Black, White and Gens 6 to 9: Bulbapedia's Ball pages). A place in Gens 3 to 5 needs a zone in tools/tms/fix.py (BALL) for its drawn route.
(function () {
  "use strict";
  function parse(t) {
    var o = {}; t.trim().split("\n").forEach(function (l) { var i = l.indexOf(": "), m = /^\[(.+?)\] /.exec(l.slice(i + 2)); o[l.slice(0, i).trim()] = { note: m ? m[1] : "", at: l.slice(i + 2 + (m ? m[0].length : 0)).split("; ").filter(Boolean) }; }); return o;
  }
  var RSE = parse(`
    Poké Ball: Oldale Town; Petalburg City; Rustboro City; Slateport City; Mauville City; Lilycove Department Store 2F
    Great Ball: Slateport City; Mauville City; Verdanturf Town; Fallarbor Town; Lavaridge Town; Fortree City; Lilycove Department Store 2F
    Ultra Ball: Fortree City; Lilycove Department Store 2F; Mossdeep City; Sootopolis City; Pokémon League
    Net Ball: Mossdeep City
    Dive Ball: Mossdeep City
    Nest Ball: Verdanturf Town
    Repeat Ball: [after you help Devon] Rustboro City
    Timer Ball: [after you help Devon] Rustboro City`),
    PT = parse(`
    Poké Ball: [any Poké Mart] Sandgem Town; Jubilife City; Veilstone Department Store
    Great Ball: [any Poké Mart from 3 badges; the Department Store has no limit] Hearthome City; Solaceon Town; Veilstone Department Store
    Ultra Ball: [any Poké Mart from 5 badges; the Department Store has no limit] Veilstone Department Store; Canalave City; Snowpoint City
    Net Ball: Oreburgh City; Floaroma Town; Eterna City; Hearthome City; Solaceon Town; Pokémon League
    Nest Ball: Eterna City; Hearthome City; Solaceon Town; Pastoria City; Pokémon League
    Dusk Ball: Solaceon Town; Pastoria City; Celestic Town; Snowpoint City; Pokémon League
    Quick Ball: Pastoria City; Celestic Town; Canalave City; Snowpoint City; Pokémon League
    Timer Ball: Celestic Town; Canalave City; Snowpoint City; Pokémon League
    Repeat Ball: Canalave City; Pokémon League`),
    B2 = parse(`
    Poké Ball: [any Pokémon Center] Aspertia City; Virbank City; Castelia City
    Great Ball: [any Pokémon Center from 1 badge] Virbank City; Castelia City; Nimbasa City
    Ultra Ball: [any Pokémon Center from 5 badges; the mall has no limit] Shopping Mall Nine; Mistralton City; Opelucid City
    Net Ball: Virbank City; Castelia City; Driftveil City; Shopping Mall Nine; Humilau City; Pokémon League
    Dive Ball: Undella Town; Humilau City
    Nest Ball: Castelia City; Driftveil City; Lentimas Town; Shopping Mall Nine; Pokémon League; Accumula Town
    Dusk Ball: Driftveil City; Lentimas Town; Shopping Mall Nine; Opelucid City; Victory Road; Pokémon League; Icirrus City
    Quick Ball: Shopping Mall Nine; Opelucid City; Victory Road; Pokémon League; Icirrus City; Accumula Town
    Timer Ball: Shopping Mall Nine; Opelucid City; Victory Road; Pokémon League; Icirrus City
    Repeat Ball: Victory Road; Pokémon League; Accumula Town`),
    BW = parse(`
    Poké Ball: [any Pokémon Center] Accumula Town; Striaton City; Nacrene City
    Great Ball: [any Pokémon Center from 1 badge] Striaton City; Nacrene City; Castelia City
    Ultra Ball: [any Pokémon Center from 5 badges] Shopping Mall Nine; Mistralton City; Icirrus City
    Net Ball: Nacrene City; Castelia City; Driftveil City; Shopping Mall Nine; Pokémon League
    Dive Ball: [after the League] Undella Town
    Nest Ball: Castelia City; Driftveil City; Shopping Mall Nine; Pokémon League
    Dusk Ball: Driftveil City; Shopping Mall Nine; Opelucid City; Pokémon League
    Quick Ball: Shopping Mall Nine; Opelucid City; Pokémon League
    Timer Ball: Shopping Mall Nine; Opelucid City; Pokémon League
    Repeat Ball: Pokémon League`),
    XY = parse(`
    Poké Ball: [any Pokémon Center] Aquacorde Town; Santalune City; Lumiose City
    Great Ball: [any Pokémon Center from 1 badge] Santalune City; Lumiose City; Camphrier Town
    Ultra Ball: [any Pokémon Center from 3 badges] Shalour City; Coumarine City; Lumiose City
    Net Ball: Cyllage City; Lumiose City, North Boulevard; Lumiose City, Poké Ball Boutique; Snowbelle City
    Dive Ball: Lumiose City, Poké Ball Boutique
    Nest Ball: Cyllage City; Lumiose City, North Boulevard; Lumiose City, Poké Ball Boutique; Snowbelle City
    Dusk Ball: Cyllage City; Lumiose City, Poké Ball Boutique; Snowbelle City
    Quick Ball: Coumarine City; Lumiose City, Poké Ball Boutique; Snowbelle City
    Timer Ball: Coumarine City; Lumiose City, South Boulevard; Lumiose City, Poké Ball Boutique; Snowbelle City
    Repeat Ball: Coumarine City; Lumiose City, Poké Ball Boutique; Snowbelle City`),
    US = parse(`
    Poké Ball: [any Pokémon Center] Hau'oli City; Heahea City; Malie City
    Great Ball: [any Pokémon Center after 1 trial] Hau'oli City; Heahea City; Malie City
    Ultra Ball: [any Pokémon Center after 4 trials] Konikoni City; Malie City; Seafolk Village
    Net Ball: Paniola Town
    Dive Ball: Route 8; Festival Plaza
    Nest Ball: Route 2; Thrifty Megamart
    Dusk Ball: Route 8; Festival Plaza
    Quick Ball: Route 8; Festival Plaza
    Timer Ball: Paniola Town; Thrifty Megamart; Festival Plaza
    Repeat Ball: Paniola Town; Festival Plaza`),
    SS = parse(`
    Poké Ball: [any Pokémon Center] Wedgehurst; Motostoke; Hammerlocke
    Great Ball: [any Pokémon Center from 1 badge] Turffield; Hulbury; Hammerlocke
    Ultra Ball: [any Pokémon Center from 5 badges] Circhester; Spikemuth; Wyndon
    Net Ball: [Watt Traders ask 50 W] Motostoke, lower Pokémon Center; Wild Area, Watt Traders
    Dive Ball: [Watt Traders ask 50 W] Hammerlocke, south Pokémon Center; Wild Area, Watt Traders
    Nest Ball: [Watt Traders ask 50 W] Motostoke, lower Pokémon Center; Wild Area, Watt Traders
    Dusk Ball: [Watt Traders ask 50 W] Hammerlocke, south Pokémon Center; Wild Area, Watt Traders
    Quick Ball: [Watt Traders ask 50 W] Wild Area, Watt Traders; Wyndon, south Pokémon Center
    Timer Ball: [Watt Traders ask 50 W] Hammerlocke, south Pokémon Center; Wild Area, Watt Traders
    Repeat Ball: [Watt Traders ask 50 W] Wild Area, Watt Traders; Wyndon, south Pokémon Center`),
    SV = {};
  [["Poké Ball", 0], ["Great Ball", 1], ["Ultra Ball", 5], ["Net Ball", 2], ["Dive Ball", 5], ["Nest Ball", 3], ["Repeat Ball", 3], ["Timer Ball", 8], ["Dusk Ball", 7], ["Quick Ball", 6]].forEach(function (b) {
    SV[b[0]] = { note: "any Pokémon Center" + (b[1] ? " from " + b[1] + " badge" + (b[1] > 1 ? "s" : "") : ""), at: ["Mesagoza", "Levincia", "Medali"] };
  });
  window.BALLSHOPS = { "Emerald": RSE, "Ruby": RSE, "Sapphire": RSE,
    "FireRed": parse(`
    Poké Ball: Viridian City; Pewter City; Cerulean City; Vermilion City
    Great Ball: Lavender Town; Celadon Department Store 2F; Saffron City; Fuchsia City; Cinnabar Island; Pokémon League
    Ultra Ball: Fuchsia City; Cinnabar Island; Three Island; Four Island; Pokémon League; Six Island; Seven Island
    Repeat Ball: [only after the League, once the Network Machine works] Two Island
    Timer Ball: [only after the League, once the Network Machine works] Two Island`),
    "Platinum": PT, "Diamond": PT, "Pearl": PT, "Black 2": B2, "White 2": B2, "Black": BW, "White": BW, "X": XY, "Y": XY, "Ultra Sun": US, "Ultra Moon": US, "Sword": SS, "Shield": SS, "Scarlet, Violet": SV };
})();
