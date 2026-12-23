// Moves tab: catcher setups (C), TM lists (data in tms.js), and the Move Reminder and Deleter of every game (M). Hand-written; see CLAUDE.md.
// rows: [game, Reminder place, Reminder price, Deleter place]. menu: true when the game has a menu instead of the two people.
(function () {
  "use strict";
  var B = "https://bulbapedia.bulbagarden.net/wiki/";
  var SRC = [["Bulbapedia: Move Reminder", B + "Move_Reminder"], ["Bulbapedia: Move Deleter", B + "Move_Deleter"]];
  var PD = "https://pokemondb.net/", BT = ["Bulbapedia: Catch rate", B + "Catch_rate"], PA = ["PokéAPI: learnsets and encounters", "https://github.com/PokeAPI/pokeapi"];
  var TSRC = { 3: [BT, PA], 4: [["Pokémon Database: Diamond and Pearl TMs", PD + "diamond-pearl/tms"], BT, PA], 5: [["Pokémon Database: Black 2 and White 2 TMs", PD + "black-white-2/tms"], ["Black and White TMs", PD + "black-white/tms"], BT, PA],
    6: [["Pokémon Database: X and Y TMs", PD + "x-y/tms"], ["Serebii: X and Y TMs", "https://www.serebii.net/xy/tmhm.shtml"], BT, PA], 7: [["Pokémon Database: Ultra Sun and Ultra Moon TMs", PD + "ultra-sun-ultra-moon/tms"], BT, PA],
    8: [["Bulbapedia: Gen 8 TMs", B + "List_of_TM_locations_in_Generation_VIII"], ["Smogon: Sword and Shield TM locations", "https://www.smogon.com/ingame/guides/swsh_tms_locations"], BT, PA],
    9: [["Pokémon Database: Scarlet and Violet TMs", PD + "scarlet-violet/tms"], ["Bulbapedia: TM Machine", B + "TM_Machine"], ["Charlie Intel: DLC TMs", "https://www.charlieintel.com/pokemon/pokemon-scarlet-violet-tm-guide-how-to-craft-all-tm-locations-213831/"], BT, PA] };
  var HS = ["Bulbapedia: Heart Scale", B + "Heart_Scale"];
  var EARLIER = "The Reminder teaches moves the species learns by leveling up, up to its current level. It can't teach moves that only an earlier evolution learns.";
  var M = {
    3: { farm: ["<strong>Ruby, Sapphire, Emerald: fish with the Super Rod in Ever Grande City</strong> or on Route 128. 40 in 100 bites are Luvdisc, and half of those hold a Heart Scale. Fly to Ever Grande City and cast by the water. The Good Rod works too, at 20 in 100.",
        "<strong>Steal it:</strong> use a Pokémon with Thief (TM46), Covet or Trick and nothing in its hands, then take the item off it after the battle. Or just catch the Luvdisc.",
        "<strong>Emerald only:</strong> lead with a <strong>Compound Eyes</strong> Pokémon such as Nincada (Route 116), even fainted. Then 60% of Luvdisc hold one, so about 1 bite in 4 pays.",
        "<strong>FireRed: go to Mt. Moon B1F,</strong> the tunnels between the ladders. Every wild Pokémon there is a Paras: half hold a TinyMushroom and 1 in 20 a Big Mushroom. With Thief you can pay the Reminder about once every 3 or 4 Paras. Fly to the Pokémon Center on Route 4: the cave is next to it.",
        "<strong>Same floor in FireRed:</strong> the hidden mushrooms grow back after 1,500 steps, so check them with the Itemfinder each time you come."],
      quick: "In Hoenn the Reminder is in Fallarbor Town and the Deleter is in Lilycove City. You need the Deleter: Pal Park refuses any Pokémon that knows an HM move.",
      rows: [
        ["Ruby, Sapphire, Emerald", "<strong>Fallarbor Town,</strong> the house in the north-west corner", "1 Heart Scale", "<strong>Lilycove City,</strong> the house just east of the Department Store"],
        ["FireRed", "<strong>Two Island,</strong> the house next to the Joyful Game Corner", "1 Big Mushroom or 2 TinyMushrooms", "<strong>Fuchsia City,</strong> the house just west of the Pokémon Center"],
        ["HeartGold, SoulSilver (Pal Park stop)", "<strong>Blackthorn City,</strong> the house west of the Poké Mart", "1 Heart Scale", "Same house"]
      ],
      scales: ["<strong>Hidden on the ground:</strong> three on Route 109's beach and three on Route 128. Use the Itemfinder.",
        "<strong>Unlimited:</strong> wild Luvdisc hold one half the time. Fish on Route 128 or at Ever Grande City with the Good Rod (20%) or Super Rod (40%)."],
      need: ["<strong>Before Pal Park (Part 6),</strong> delete Cut, Fly, Surf, Strength, Flash, Rock Smash, Waterfall and Dive from everything you migrate. Use Lilycove for Emerald.",
        "<strong>Before Poké Transfer to Black 2,</strong> check again: it also refuses HM moves. In HeartGold and SoulSilver, go to Blackthorn City; in Platinum, to Canalave City."],
      tips: ["In Emerald, the Deleter won't remove Surf from the only Pokémon you own that knows it. Teach Surf to a second one first.", EARLIER],
      src: [HS, ["pret decompilations", "https://github.com/pret"]] },
    4: { farm: ["<strong>Fastest: dig in the Underground.</strong> About 1 in 30 treasures is a Heart Scale and every wall hides 2 to 4. New walls appear as you go, and you find Shards, Fossils and evolution stones on the way. Use your radar and dig every sparkle you pass.",
        "<strong>With the Super Rod: fish at the Pokémon League</strong> (south spot) or on Route 224. Fifteen in 100 bites are Luvdisc.",
        "Bring a Pokémon with <strong>Thief or Covet</strong> and nothing in its hands. Steal, take the item off it, run and cast again. Lead with <strong>Compound Eyes</strong>, even fainted: it raises the chance of a held item from 50% to 60%. That's about 1 Heart Scale in 11 bites.",
        "Ask at the <strong>Solaceon News Press</strong> every day you're nearby: it costs nothing."],
      quick: "The Reminder is in Pastoria City and the Deleter is in Canalave City. Visit the Deleter before Poké Transfer, because it refuses Pokémon that know HM moves.",
      rows: [
        ["Platinum, Diamond, Pearl", "<strong>Pastoria City,</strong> the house north-east of the Poké Mart", "1 Heart Scale", "<strong>Canalave City,</strong> the house south of the Pokémon Center"]
      ],
      scales: ["<strong>Hidden on the ground (Platinum):</strong> two on Route 213, right next to Pastoria, and two on Route 222. Use the Dowsing Machine.",
        "<strong>Daily (Platinum):</strong> show the Pokémon News Press in Solaceon Town the Pokémon it asks for. The reward can be a Heart Scale or a few Poké Balls.",
        "<strong>Unlimited:</strong> dig in the Underground, or fish up Luvdisc with the Super Rod on Route 224 or at the Pokémon League (15%). Half of them hold one."],
      need: ["<strong>Before Poké Transfer to Black 2,</strong> clear every HM move from the boxed Pokémon: Cut, Fly, Surf, Strength, Defog, Rock Smash, Waterfall and Rock Climb.",
        "Check Pokémon you caught too, not only your HM users: some learn a move like Surf or Defog by themselves."],
      tips: ["Eggs and Pokémon with a single move can't use the Deleter.", EARLIER],
      src: [HS, ["pret/pokeplatinum", "https://github.com/pret/pokeplatinum"]] },
    5: { farm: ["<strong>Before the League:</strong> show the woman in Driftveil City the move she asks for once a day, and look for the hidden ones on the ground.",
        "<strong>After the League, with the Super Rod:</strong> Fly to Humilau City in Black 2 and fish from the town. 60 in 100 bites are Luvdisc. In Black and White, fish in the rippling spots at Undella Town: 40 in 100.",
        "Lead with a <strong>Compound Eyes</strong> Pokémon, that knows <strong>Thief</strong> (TM46), such as Galvantula: 60% of Luvdisc then hold one instead of 50%. Steal it, or catch the Luvdisc.",
        "That's about 1 Heart Scale every 3 bites in Humilau."],
      quick: "In Black 2 both stand at the Pokémon World Tournament, south-west of Driftveil City. In Black and White both are in Mistralton City.",
      rows: [
        ["Black 2", "<strong>Pokémon World Tournament,</strong> the stall furthest south-west", "1 Heart Scale", "<strong>Pokémon World Tournament,</strong> the next stall to the east"],
        ["Black, White", "<strong>Mistralton City,</strong> the house east of the Pokémon Center", "1 Heart Scale", "Same house"]
      ],
      scales: ["<strong>Daily:</strong> a woman in Driftveil City gives you one if you show her a Pokémon with the move she asks for.",
        "<strong>Repeatable:</strong> the treasure hunter on Route 13.",
        "<strong>Unlimited:</strong> fish up Luvdisc with the Super Rod at Undella Town, Route 13 or Humilau City (60% in Black 2). Half of them hold one."],
      need: ["<strong>Before Poké Transporter:</strong> the Guide's final check asks for no HM moves, so make one last stop at the Deleter.",
        "<strong>Keldeo:</strong> never delete Secret Sword from the one in Resolute Form."],
      tips: ["The Pokémon World Tournament opens after you beat Clay in Driftveil, so there is no Deleter in Black 2 before that.", EARLIER],
      src: [HS, ["fuddlesworth/pokebw2", "https://github.com/fuddlesworth/pokebw2"]] },
    6: { farm: ["<strong>Use the Old Rod, not a better one.</strong> At Ambrette Town, Cyllage City, Shalour City, Route 8, Route 12 and Azure Bay every single bite is a Luvdisc, at Lv. 15.",
        "Fly to Ambrette Town or Cyllage City and cast from the shore.",
        "Lead with a <strong>Compound Eyes</strong> Vivillon that knows <strong>Thief</strong> (TM46): 60% of them then hold a Heart Scale instead of 50%, and it steals it itself. In this game the item from a wild Pokémon goes straight to your Bag, so you can cast again at once.",
        "That's 3 Heart Scales every 5 bites."],
      quick: "Both live in the same house in Dendemille Town. You only need them to tidy up your team: nothing in this guide depends on them.",
      rows: [
        ["X, Y", "<strong>Dendemille Town,</strong> the house north-east of the Pokémon Center", "1 Heart Scale", "Same house"]
      ],
      scales: ["<strong>Hidden, and it comes back:</strong> Route 8. Use the Dowsing Machine.",
        "<strong>Repeatable:</strong> smash rocks with Rock Smash, or fish up Luvdisc: half of them hold one."],
      need: [],
      tips: ["HM moves still can't be overwritten in X and Y, so the Deleter is the way to get rid of Cut or Strength.",
        "A Pokémon hatched in X or Y can also relearn the moves it hatched with, Egg Moves included.", EARLIER],
      src: [HS] },
    7: { farm: ["<strong>Buy a meal at each restaurant you pass.</strong> Seafolk Village gives 1 Heart Scale for 500, Konikoni City 2 for 1,040, and the Sushi High Roller in Malie City 4 for 4,000.",
        "<strong>Need more? Fish on Route 9,</strong> right outside Konikoni City. In Ultra Sun and Ultra Moon half of all bites there are Luvdisc.",
        "Lead with a <strong>Compound Eyes</strong> Pokémon that knows <strong>Thief</strong> (TM46), such as Butterfree: 60% of Luvdisc then hold one instead of 50%, and the stolen item goes straight to your Bag. That's about 3 in 10 bites.",
        "Pass by <strong>Hano Beach</strong> each day for the hidden one."],
      quick: "The Reminder is on Mount Lanakila, just before the Pokémon League. The Deleter is in the Hau'oli City Pokémon Center.",
      rows: [
        ["Ultra Sun, Ultra Moon", "<strong>Mount Lanakila,</strong> in the Pokémon Center", "1 Heart Scale", "<strong>Hau'oli City,</strong> in the Pokémon Center"]
      ],
      scales: ["<strong>Hidden, and it comes back:</strong> Hano Beach, where you also throw Pyukumuku for <a href=\"#gen7/money\">money</a>.",
        "<strong>Repeatable:</strong> the restaurants in Konikoni City and Seafolk Village, and the fishing spots on Routes 7, 8 and 9. Half of all wild Luvdisc hold one."],
      need: [],
      tips: ["There are no HM moves in Alola, so any move can be replaced without the Deleter.",
        "The Reminder here is generous: it teaches any level-up move, even one from a higher level than your Pokémon has reached."],
      src: [HS, ["SegmentNext: Heart Scales", "https://segmentnext.com/pokemon-ultra-sun-and-moon-heart-scales-farming-guide"]] },
    8: { quick: "Both services are free. In Sword and Shield, talk to Jack in any Pokémon Center. In Legends: Arceus, change moves from the menu.",
      rows: [
        ["Sword, Shield", "<strong>Any Pokémon Center:</strong> Jack, at the counter on the left", "Free", "Jack does this too"],
        ["Legends: Arceus", "<strong>No one needed:</strong> open the Pokémon's moves in the menu, outside battle", "Free", "Same menu: swap the move out"]
      ],
      scales: [], need: [],
      tips: ["In Sword and Shield, Jack also brings back moves taught with a TR, so you don't need a second TR.",
        "In Legends: Arceus, a move your Pokémon has learned once stays available for good.",
        "In Sword and Shield, special moves on Brilliant Pokémon can't be relearned, so don't overwrite one you want to keep."],
      src: [] },
    9: { quick: "Scarlet and Violet have neither person. Every Pokémon can remember or forget moves from its own summary, for free, at any time outside battle.",
      rows: [
        ["Scarlet, Violet", "<strong>No one needed:</strong> press X, pick the Pokémon, open Check Summary, go right to Moves and Stats, then choose Change Moves → Remember Moves", "Free", "Same menu: Forget Moves"]
      ],
      scales: [], need: [],
      tips: ["The list holds level-up moves up to the Pokémon's current level, and any TM move it has already learned.",
        "Special moves on Pokémon from Tera Raids can't be remembered once they're gone, so don't overwrite one you want to keep."],
      src: [["RPG Site: relearning moves", "https://www.rpgsite.net/feature/13533-pokemon-scarlet-violet-move-relearning-how-to-learn-forgotten-or-skipped-moves-without-a-tutor-or-relearner-npc"]] }
  };

  // ---------- catcher setups ----------
  // [game, Pokémon (HTML, bold = names), where to get it, [[move, how]...], why / upgrade]. bw: links the Pokémon names.
  var C = {
    3: { rows: [
        ["Emerald, Ruby, Sapphire", "Gloom", "Oddish, Route 117 in Emerald or Route 119 in Ruby and Sapphire", [["Sleep Powder", "Lv. 18"], ["Stun Spore", "Lv. 16"], ["Acid", "Lv. 24"], ["Giga Drain", "TM19, Route 123"]],
          "Ready early, and Grass and Poison moves are weak enough to chip most targets. No easy Pokémon here learns False Swipe: Zangoose (Ruby) gets it at Lv. 55.", "Ultimate: <strong>Smeargle</strong> from Emerald's Artisan Cave (after the League). In double battles, Sketch Spore from your Shroomish (Lv. 54) and False Swipe from Zangoose."],
        ["FireRed", "Parasect + Scyther", "Paras: Mt. Moon B1F. Scyther: Safari Zone, or the Celadon Game Corner", [["Spore", "Parasect, Lv. 27 (Paras, Lv. 25)"], ["Stun Spore", "Parasect, Lv. 7"], ["False Swipe", "Scyther, Lv. 16"]],
          "Spore never misses. Put the target to sleep with Parasect, then switch to Scyther and cut it down to 1 HP.", "After the League, breed a male Scyther with a female Paras on Four Island: the baby knows False Swipe, so one Pokémon does it all."]],
      balls: "Timer Balls get better every turn, up to 4× after 30 turns. Use Net Balls on Water and Bug types, and Repeat Balls on species you already own.",
      tips: ["For the roaming Latias or Latios, bring Mean Look: Zubat learns it at Lv. 36, Golbat at Lv. 42."] },
    4: { rows: [
        ["Platinum, Diamond, Pearl (story)", "Kricketune", "Route 206 in Platinum, Route 212 in Diamond and Pearl, or evolve any Kricketot at Lv. 10", [["False Swipe", "TM54, Veilstone Department Store, $2,000"], ["Sing", "Lv. 18"], ["Fury Cutter", "Lv. 10"], ["Taunt", "Lv. 38 (Platinum)"]],
          "Weakens and puts to sleep in one slot, for almost no effort. Sing only hits 55% of the time.", ""],
        ["Platinum, Diamond, Pearl (after the National Dex)", "Paras or Parasect", "Great Marsh, Lv. 28–30, on days when it's the special Pokémon", [["Spore", "already knows it when caught"], ["False Swipe", "TM54, Veilstone Department Store, $2,000"], ["Stun Spore", "Lv. 6"]],
          "The best one in Sinnoh: Spore never misses and works on every type.", "Prefer something sturdier? Teach Ralts Hypnosis at Lv. 43, then make a male one <strong>Gallade</strong> with TM54 and TM73 Thunder Wave."]],
      balls: "Quick Ball on turn 1 (4×), then Dusk Balls at night or in caves (3.5×). Timer Balls for long battles.",
      tips: ["Mesprit and Cresselia run on their first turn, so use a Quick Ball or a fast Pokémon with Mean Look."] },
    5: { rows: [
        ["Black 2, White 2, Black, White (story)", "Watchog", "Patrat, Route 19 in Black 2 and White 2, Route 1 in Black and White", [["Super Fang", "Lv. 22 (Patrat, Lv. 21)"], ["Hypnosis", "Lv. 18"], ["Mean Look", "Lv. 36 (Patrat, Lv. 31)"], ["Thunder Wave", "TM73, Nimbasa City, $10,000"]],
          "Found on the first route. Super Fang halves the target's HP and can never knock it out.", ""],
        ["Black 2, White 2, Black, White (from Mistralton)", "Fraxure + Watchog", "Axew, Mistralton Cave, Lv. 29–31", [["False Swipe", "already knows it when caught (Lv. 24)"], ["Hypnosis", "Watchog"]],
          "Fraxure gives you False Swipe without TM54, which comes late in Black 2. Use Super Fang and Hypnosis first, then finish with False Swipe.", ""]],
      balls: "Quick Ball on turn 1 (5×), then Dusk Balls at night or in caves (3.5×), or Timer Balls from turn 10 (4×).",
      tips: ["Sleep counts more from this generation on: 2.5× instead of 2×."] },
    6: { rows: [
        ["X, Y (early)", "Vivillon", "Scatterbug, Route 2, Lv. 12 to evolve fully", [["Sleep Powder", "Move Reminder in Dendemille Town, 1 Heart Scale"], ["Stun Spore", "Move Reminder"], ["Struggle Bug", "Lv. 12"]],
          "With the Ability Compound Eyes, Sleep Powder hits almost every time.", ""],
        ["X, Y (best)", "Gallade", "Male Ralts, Route 4, in the red and yellow flowers (5%)", [["False Swipe", "TM54, Sycamore's lab in Lumiose City"], ["Hypnosis", "as Ralts, Lv. 45, before it evolves"], ["Thunder Wave", "TM73, Route 10"], ["Taunt", "TM12, Lysandre Labs"]],
          "Everything on one strong Pokémon. Stop Ralts from evolving with B until it learns Hypnosis, then use a Dawn Stone on Kirlia.", "Until Lv. 45, Thunder Wave does the job."]],
      balls: "Quick Ball on turn 1 (5×), then Dusk Balls at night or in caves (3.5×), or Timer Balls from turn 10 (4×).",
      tips: [] },
    7: { rows: [
        ["Ultra Sun, Ultra Moon", "Parasect", "Paras, Brooklet Hill (20%), or Lush Jungle", [["Spore", "Lv. 22"], ["False Swipe", "TM54, from Kukui after you beat Hala"], ["Stun Spore", "Lv. 6"], ["Absorb", "Lv. 11"]],
          "Complete by the second island, and Spore never misses. Watch out for Fire and Flying moves: both hit it for 4×.", "For Ultra Beasts, just throw Beast Balls (5×)."]],
      balls: "Quick Ball on turn 1 (5×), Dusk Balls at night or in caves (3×), Timer Balls from turn 10 (4×), and Beast Balls only for Ultra Beasts.",
      tips: ["A sleeping or paralyzed Pokémon calls for help much less often, so use your status move first. To make a Pokémon call on purpose, skip it and use an Adrenaline Orb."] },
    8: { rows: [
        ["Sword, Shield", "Gallade", "Male Ralts or Kirlia, Rolling Fields in the Wild Area", [["Hypnosis", "Ralts, Lv. 9"], ["False Swipe", "Lv. 23, or TM94 in Motostoke, $10,000"], ["Thunder Wave", "TM14, Rotom Rally reward"], ["Heal Pulse", "Lv. 49: keeps a target alive if it hurts itself"]],
          "You can start building it right after your first visit to the Wild Area. Evolve Kirlia with a Dawn Stone.", "No Dawn Stone yet? Kirlia with Hypnosis plus any Pokémon with TM94 works the same way."],
        ["Legends: Arceus", "Parasect", "Paras, Crimson Mirelands", [["Spore", "Lv. 29"], ["False Swipe", "Zisu, at the training grounds in Jubilife Village"], ["Stun Spore", "Lv. 5"]],
          "Only for Pokémon you have to battle, like alphas and legendaries. For everything else, sneak up and throw from behind: a back strike is faster.", ""]],
      balls: "Sword and Shield: Quick Ball on turn 1 (5×), Dusk Balls at night or in caves (3×), Timer Balls from turn 10 (4×). Legends: Arceus: Heavy, Leaden and Gigaton Balls from close by on a Pokémon that hasn't seen you.",
      tips: [] },
    9: { rows: [
        ["Scarlet, Violet", "Breloom", "Shroomish, Lv. 23 to evolve", [["Spore", "Change Moves → Remember Moves in its summary, free, as Breloom"], ["False Swipe", "TM057, from Jacq at the academy"], ["Stun Spore", "Remember Moves"], ["Mach Punch", "for everyday battles"]],
          "Ready as soon as Shroomish evolves, and Spore never misses.", "<strong>Gallade</strong> is the second choice: Hypnosis, False Swipe at Lv. 23 and TM082 Thunder Wave. Use it on Grass types, which ignore Spore."]],
      balls: "Quick Ball on turn 1 (5×), Dusk Balls at night or in caves (3×), Timer Balls from turn 10 (4×).",
      tips: ["Tera Raid Pokémon are caught automatically when you win, so you don't need a catcher there."] }
  };
  var PASS = "<p>Some moves only come from an Egg. Leave a female of the species with a male of the same Egg Group that knows the move, and the baby hatches with it. ";
  var EGG = {
    3: PASS + "In Ruby, Sapphire and Emerald the Day Care is on <strong>Route 117</strong>; in FireRed it's on <strong>Four Island</strong>.</p>",
    4: PASS + "The Day Care is in <strong>Solaceon Town</strong>.</p>",
    5: PASS + "The Day Care is on <strong>Route 3</strong>, east of Nacrene City.</p>",
    6: PASS + "From this generation on the mother can pass it too. The Day Care is on <strong>Route 7</strong>.</p>",
    7: PASS + "The mother can pass it too. The Nursery is at <strong>Paniola Ranch</strong>.</p>",
    8: PASS + "The mother can pass it too. The Nursery is on <strong>Route 5</strong>, with a second one in <strong>Bridge Field</strong>. Two Pokémon of the same species also teach each other: leave one with an empty move slot at the Nursery with one that knows the Egg Move. Legends: Arceus has no Eggs.</p>",
    9: "<p>Some moves only come from another Pokémon. The easy way: give a <strong>Mirror Herb</strong> to a Pokémon with an empty move slot, then start a <strong>picnic</strong> with one that already knows the move. The Mirror Herb is sold at Delibird Presents. You can also breed them at a picnic.</p>"
  };
  function catcher(g) {
    var c = C[g], old = +g < 6;
    var tips = ["<strong>False Swipe</strong> always leaves at least 1 HP. It does nothing to Ghost types, so use weak moves on those.",
      old ? "Sleep is the best status, then paralysis. Both make every ball work better." : "Sleep is the best status, then paralysis. Grass types ignore powder and spore moves, and Electric types can't be paralyzed.",
      "Keep your catcher well above the target's level. It survives longer, and False Swipe does the job in one hit."];
    return c.rows.map(function (r) {
      return '<div class="setup"><p class="setup-g">' + r[0] + "</p><h4>" + r[1] + "</h4><p><strong>Where:</strong> " + r[2] + '.</p><ul class="setup-m">' +
        r[3].map(function (m) { return "<li><strong>" + m[0] + "</strong> <span>" + m[1] + "</span></li>"; }).join("") + "</ul><p>" + r[4] + (r[5] ? "</p><p>" + r[5] : "") + "</p></div>";
    }).join("") + "<h3>Which ball</h3><p>" + c.balls + "</p>" + sec("Catching tips", tips.concat(c.tips));
  }

  // ---------- TMs ----------
  var MONEY = '<svg class="tm-ico" viewBox="0 0 20 20" role="img" aria-label="Can be bought"><title>Can be bought</title><circle cx="10" cy="10" r="9.2" fill="#2e8b46"/><path d="M7.6 15.5V4.6h3.1a3.1 3.1 0 0 1 0 6.2H5.4M5.4 13.2h6" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ONCE = '<svg class="tm-ico" viewBox="0 0 20 20" role="img" aria-label="Only one in the game"><title>Only one in the game</title><path d="M10 .5l2.300 1.900 2.900-.6 1 2.800 2.800 1-.6 2.900 1.900 2.300-1.900 2.300.6 2.900-2.800 1-1 2.800-2.900-.6L10 21.100l-2.300-1.900-2.900.6-1-2.800-2.800-1 .6-2.900L-.3 10.800l1.900-2.300L1 5.600l2.800-1 1-2.800 2.900.6z" transform="translate(.500 0) scale(.95)" fill="#b87a08"/><path d="M8.200 7.500l2.300-1.700v8.400" fill="none" stroke="#fff" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var AGAIN = '<svg class="tm-ico" viewBox="0 0 20 20" role="img" aria-label="Can be had again"><title>Can be had again</title><circle cx="10" cy="10" r="9.2" fill="#4a6fb3"/><path d="M14.300 8.200A4.700 4.700 0 1 0 14.700 11M14.700 5.200v3.200h-3.200" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CUR = { C: ["coins", "Game Corner Coins"], BP: ["BP", "Battle Points"], W: ["W", "Watts"], LP: ["LP", "League Points"] };
  var NOTE = {
    tutor: "A tutor teaches the move on the spot, no TM needed. " + ONCE + " means that tutor teaches it only once per save file. Prices are per Pokémon.",
    used: "<strong>A TM breaks after one use here.</strong> Think twice before using one marked " + ONCE + ". HMs never break. The price in brackets after Game Corner Coins is what they cost if you buy them at the counter (50 for 1,000), without playing.",
    keep: "TMs never break in these games, so one copy is enough. " + ONCE + " means there is a single copy to find; you can't miss out by using it. HMs work the same way.",
    tr: "TRs break after one use, but none of them is one of a kind: the Watt Traders' stock changes every day, and raids drop them too.",
    craft: "TMs break after one use, but once you've found one you can craft it again at any TM Machine for League Points and materials. Beating Team Star also unlocks many recipes. Places are where to find the first copy."
  };
  function how(h) {   // [filter key, icon, text]
    var m = /^(\$|C|BP|W|LP)(\d+)$/.exec(h);
    if (!h) return ["once", ONCE, ""];
    if (h[0] === "x") return ["buy", '<span class="tm-cur">' + h.slice(2) + "</span>", ""];
    if (!m) return ["again", AGAIN, h.slice(2)];
    var n = (+m[2]).toLocaleString("en-US");
    if (m[1] === "$") return ["buy", MONEY, n];
    return [m[1] === "LP" ? "again" : "buy", '<span class="tm-cur" title="' + CUR[m[1]][1] + '">' + CUR[m[1]][0] + "</span>", n + (m[1] === "C" ? ' <span class="tm-yen">(' + MONEY + " " + (m[2] * 20).toLocaleString("en-US") + ")</span>" : "")];   // 50 Coins cost 1,000 at every Game Corner
  }
  function slug(n) { return n.toLowerCase().replace(/[^a-z0-9]/g, ""); }
  // Drawn routes to a TM: the first place in its text, then the one after "also".
  // Move tutors: a drawn route in Gens 3-5 (keys "<game index>_tut:<place>", see tools/tms/fix.py TUT), a page with a map in Gens 6-8.
  var SER = "https://www.serebii.net/pokearth/alola/", BUL = "https://bulbapedia.bulbagarden.net/wiki/";
  var TUTORAT = {
    "Laverre City": ["Fly to Laverre City", BUL + "Laverre_City"],
    "Snowbelle City": ["Fly to Snowbelle City", BUL + "Snowbelle_City"],
    "Route 21": ["Fly to Snowbelle City and walk onto Route 21", BUL + "Kalos_Route_21"],
    "Big Wave Beach": ["Glide to Big Wave Beach, west of Route 2. The tutor is in the blue and white tent", SER + "bigwavebeach.shtml"],
    "Heahea Beach": ["Glide to Heahea City: the beach is on its west side. The tutor is in the blue and white tent", SER + "heaheabeach.shtml"],
    "Ula'ula Beach": ["South of Route 12, or ride Mantine there from Heahea Beach. The tutor is in the blue and white tent", SER + "ula'ulabeach.shtml"],
    "Battle Tree": ["West of Poni Gauntlet, after becoming Champion", BUL + "Battle_Tree"],
    "Seafolk Village": ["Glide to Seafolk Village", BUL + "Seafolk_Village"],
    "Hano Grand Resort": ["Glide to the Hano Grand Resort", BUL + "Hano_Grand_Resort"],
    "Hau'oli City": ["Glide to Hau'oli City", BUL + "Hau%27oli_City"],
    "Master Dojo, Isle of Armor": ["Take a Flying Taxi to the Master Dojo", BUL + "Master_Dojo"],
    "Circhester": ["Take a Flying Taxi to Circhester", BUL + "Circhester"],
    "Wyndon": ["Take a Flying Taxi to Wyndon", BUL + "Wyndon"],
    "Hammerlocke": ["Take a Flying Taxi to Hammerlocke", BUL + "Hammerlocke"],
    "Motostoke": ["Take a Flying Taxi to Motostoke", BUL + "Motostoke"],
    "Zisu, training grounds in Jubilife Village": ["Return to Jubilife Village: the training grounds are inside it", BUL + "Jubilife_Village"]
  };
  function tutorWay(g, L, r) {
    var p = r[5].split(":")[0].replace(/ \([^)]*\)/g, ""), n = L.n.split(":")[0], A = window.TMS[g], i = 0, w;
    while (i < A.length && A[i].n !== n) i++;
    w = TUTORAT[p.replace(", after becoming Champion", "")];
    if (w) return '<span class="tut-way">' + w[0] + '. <a href="' + w[1] + '" target="_blank" rel="noopener" aria-label="Map of ' + p + '">map ↗</a></span>';
    return window.Walkthrough.spotBtn(g, i + "_tut:" + p, r[1] + " tutor", p);
  }
  // What the tutors charge and the quickest way to get it, shown above each tutor list.
  // Gens 3-5 numbers come from the decompilations (BP table, Underground weights, scripts); the rest from the sources listed.
  var FREE = "Nothing to farm: every tutor here is free.";
  var PAY = {
    "Emerald: tutors": ["Battle Points", "Only the two tutors in Battle Frontier Lounge 7 charge (16, 24 or 48 BP a move). The others are free, once each.", [
      "<strong>No trained team? Battle Factory.</strong> You borrow Pokémon, so any save can start right away. A round of 7 wins pays 3 BP in Single and 4 in Double, then a little more every other round. In Single, the 21st win in a row is the Factory Head, worth 10 extra: 20 BP for 21 battles.",
      "<strong>Fewest battles: Battle Pike.</strong> Two rounds of 14 rooms, many without a fight, and the Pike Queen waits at the end of the second: 12 BP in all. Only the first time is this quick, as she's next due after 140 rooms.",
      "<strong>Strong Lv. 50 team: Battle Palace or Battle Pyramid.</strong> 4 or 5 BP from the very first round, the best starting pay. Three rounds with the boss give 23 and 26 BP.",
      "<strong>With 3 Silver Symbols, bet.</strong> The gambler in Lounge 3 doubles 5, 10 or 15 BP if you win the challenge he names. It changes every day. Bet 15 on a Battle Dome day: only 4 battles for 15 BP profit.",
      "Keep your streak going: every facility pays more per round the longer it lasts, up to 15 BP."]],
    "FireRed: tutors": ["Poké Doll", "Every tutor is free. Only Copycat in Saffron City wants an item, a Poké Doll.", [
      "Buy one for 1,000 on the 4th floor of the Celadon Department Store. There's nothing to farm."]],
    "Platinum: tutors": ["Shards", "Most moves cost 8 Shards in the colors shown. Dragon and starter moves are free.", [
      "<strong>Dig in the Underground.</strong> With the National Dex about 7 in 100 treasures are Shards, the same chance for each color, and 1 in 100 is a Star Piece. Dig everything out of each wall and that is about 1 Shard every 3 walls. Before the National Dex it takes about twice as long, so wait if you can.",
      "<strong>Keep every Star Piece.</strong> Mr. Fuego at the Fuego Ironworks (north of Floaroma Town, needs Surf) gives you one Shard of each color for each, up to 10 at a time.",
      "<strong>Once a day:</strong> the man in Area 6 of the Great Marsh gives you a random Shard.",
      "<strong>Need one color?</strong> Traders in the Underground sometimes sell Shards for a Sphere of size 20 to 25: Red, Blue and Green want their own color, Yellow wants a Prism Sphere. Bury small Spheres to make them grow.",
      "<strong>On your way:</strong> Mt. Coronet hides several of each color, so use the Dowsing Machine there."]],
    "Black 2, White 2: tutors": ["Shards", "Each town wants one color: Driftveil Red, Lentimas Blue, Humilau Yellow, Nacrene Green. The special moves are free.", [
      "<strong>Red Shards: start with 10 free ones</strong> from the gentleman in the Nimbasa City Pokémon Center.",
      "<strong>Dust clouds in Relic Passage or Reversal Mountain.</strong> In these two places the only items in them are Shards, in 6 of 10 clouds. Walk or cycle back and forth: a cloud has a 1 in 10 chance to appear every 20 steps, so expect a Shard about every 330 steps. Relic Passage starts right by the Pokémon World Tournament.",
      "<strong>Lose at the Pokémon World Tournament.</strong> You get one random Shard each time you lose, so enter with a weak Pokémon and lose the first battle. Dull, but you never leave empty-handed.",
      "<strong>Every day, for money:</strong> Antique Shops in Join Avenue. Buy the Chunks (500 to 2,000 each): Shards are among the things inside.",
      "You can't pick the color with any of these. If you're short of one, keep the others for the next town."]],
    "Ultra Sun, Ultra Moon: tutors": ["BP", "Beach tutors and the Battle Tree charge 4 to 16 BP a move. The rest are free. Beach Points and Battle Points are the same currency.", [
      "<strong>Mantine Surf, one long good run.</strong> You can start after Melemele Island. BP rise sharply above about 80,000 points, so one run of 100,000 beats two of 50,000. 145,000 points pay 50 BP, the most you can get.",
      "<strong>Practice at Ula'ula, then farm at Heahea Beach.</strong> The Ula'ula course is the easiest to score high on. Once you reach about 180,000 there, the Akala course gives the same BP and ends sooner.",
      "<strong>To score high:</strong> ride straight up and down the waves for speed, and don't repeat a trick right away, as it loses about a third of its value.",
      "<strong>Prefer battles?</strong> The Battle Tree's normal course pays 48 BP for its 20 battles, 20 of them for the last. The Super course pays 7 a battle after the 50th."]],
    "Sword, Shield: tutors": ["Armorite Ore", "Only the Master Dojo tutor charges: 5 Armorite Ore a move. The rest are free.", [
      "<strong>Max Raid Battles on the Isle of Armor.</strong> A win often gives 1 to 3 Ore. No raid lit up? Throw a Wishing Piece into any den on the island.",
      "<strong>Digging Ma</strong> turns up in a random spot on the island. Pay 1 Ore, and stop while you're ahead: if her shovel breaks you get nothing.",
      "<strong>Pick up the sparkles</strong> in the Soothing Wetlands, Brawlers' Cave, Courageous Cavern and Potbottom Desert.",
      "Don't give Ore to Digging Pa until you have your moves: he takes 7 at a time and pays in Watts."]],
    "Legends: Arceus: tutor": ["Money", "Zisu charges money, up to 4,000 a move.", [
      'See the <a href="#gen8/money">Money tab</a> for the quickest ways to earn it.']]
  };
  var PAYSRC = {
    "Black 2, White 2: tutors": [["Phenomenon", BUL + "Phenomenon"], ["Join Avenue", BUL + "Join_Avenue"], ["PWT", BUL + "Pok%C3%A9mon_World_Tournament"]],
    "Ultra Sun, Ultra Moon: tutors": [["PokéBase", "https://pokemondb.net/pokebase/338063/any-tips-for-mantine-surfing"], ["Smogon", "https://www.smogon.com/forums/goto/post?id=7609766"], ["Battle Tree", BUL + "Battle_Tree"]],
    "Sword, Shield: tutors": [["Game8", "https://game8.co/games/pokemon-sword-shield/archives/290731"], ["Serebii", "https://www.serebii.net/swordshield/diggingpadiggingma.shtml"], ["Armorite Ore", BUL + "Armorite_Ore"]]
  };
  function payHtml(n) {
    var p = PAY[n]; if (!p) return "<p>" + FREE + "</p>";
    return '<section class="tut-pay"><h3>How to get ' + (p[0] === "Poké Doll" ? "the " : "") + p[0] + "</h3><p>" + p[1] + "</p>" + (p[2].length > 1 ? "<ol><li>" + p[2].join("</li><li>") + "</li></ol>" : "<p>" + p[2][0] + "</p>") +
      (PAYSRC[n] ? '<p class="tut-src">Sources: ' + PAYSRC[n].map(function (x) { return '<a href="' + x[1] + '" target="_blank" rel="noopener">' + x[0] + "</a>"; }).join(", ") + "</p>" : "") + "</section>";
  }
  function ways(g, li, L, r) {
    if (L.use === "tutor") return tutorWay(g, L, r);
    return r[5].split("; also ").slice(0, 2).map(function (p, k) { return window.Walkthrough.spotBtn(g, li + "_" + r[0] + "_" + k, r[0] + " " + r[1], p.charAt(0).toUpperCase() + p.slice(1), k ? "Route to the other one" : ""); }).join("");
  }
  function tmTable(L, type, show, g, li) {
    var out = "", last = "", n = 0;
    L.rows.forEach(function (r) {
      var h = how(r[6]);
      if (type && r[2] !== type || show && h[0] !== show) return;
      n++;
      if (r[2] !== last) { out += '<tr class="tm-t"><th colspan="4" scope="colgroup"><i class="ty ty-' + r[2].toLowerCase() + '">' + r[2] + "</i></th></tr>"; last = r[2]; }
      out += '<tr data-mv="' + slug(r[1]) + '"><td><strong>' + r[1] + '</strong> <span class="tm-n">' + r[0] + '</span></td><td class="tm-p">' + (r[4] > 0 ? "<b>" + r[4] + "</b> " : r[4] < 0 ? "<b>Varies</b> " : "") + "<span>" + { P: "Physical", S: "Special", T: "Status" }[r[3]] + '</span></td><td class="tm-h">' + h[1] + (h[2] ? " <span>" + h[2] + "</span>" : "") + "</td><td>" + r[5] + ways(g, li, L, r) + "</td></tr>";
    });
    return n ? '<div class="tablewrap"><table class="tms"><tr><th>Move</th><th>Power</th><th>How</th><th>Where</th></tr>' + out + "</table></div>" : "<p>No moves match these filters.</p>";
  }
  function tmHtml(g) {
    var A = window.TMS[g], types = {};
    A[0].rows.forEach(function (r) { types[r[2]] = 1; });
    return "<h2>TMs, HMs and tutors</h2>" + (g === "8" ? "<p>Legends: Arceus has no TMs: pick it below to see what Zisu teaches.</p>" : "") + (A.length > 1 ? "<p>Pick a game. Move tutors have their own lists.</p>" : "") +
      '<div class="toolbar tm-bar">' + (A.length > 1 ? '<select data-tm="game" aria-label="Game">' + A.map(function (x, i) { return '<option value="' + i + '">' + x.n + "</option>"; }).join("") + "</select>" : "") +
      '<select data-tm="type" aria-label="Type"><option value="">All types</option>' + Object.keys(types).sort().map(function (t) { return "<option>" + t + "</option>"; }).join("") + "</select>" +
      '<select data-tm="show" aria-label="How to get it"><option value="">Any way to get it</option><option value="buy">Can be bought</option><option value="once">Only once</option><option value="again">Can be had again</option></select></div><div data-tms></div>';
  }
  function tmDraw(root, g) {
    var v = function (k) { var e = root.querySelector('[data-tm="' + k + '"]'); return e ? e.value : ""; };
    var L = window.TMS[g][+v("game") || 0];
    var has = {}; L.rows.forEach(function (r) { has[how(r[6])[0]] = 1; });
    var key = [];
    if (L.rows.some(function (r) { return r[6][0] === "$"; })) key.push(MONEY + " can be bought for the price shown");
    L.rows.some(function (r) {
      var m = /^(C|BP|W|LP)\d/.exec(r[6]);
      if (m) key.push('<span class="tm-cur">' + CUR[m[1]][0] + "</span> costs " + CUR[m[1]][1]);
      return m;
    });
    if (has.once) key.push(ONCE + " only one in the game");
    if (L.rows.some(function (r) { return r[6][0] === "r"; })) key.push(AGAIN + " free, and you can get it again");
    root.querySelector("[data-tms]").innerHTML = '<p class="tm-key">' + key.map(function (k) { return "<span>" + k + "</span>"; }).join("") + "</p><p>" + NOTE[L.use] + "</p>" + (L.use === "tutor" ? payHtml(L.n) : "") + tmTable(L, v("type"), v("show"), g, +v("game") || 0);
  }

  function sec(title, a) { return a.length ? "<h3>" + title + "</h3><ul>" + a.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" : ""; }
  window.Moves = {
    html: function (g) {
      var m = M[g]; if (!m) return "";
      return '<p class="mv-nav"><button type="button" data-go="mv-catch">Catcher</button><button type="button" data-go="mv-tms">TMs and tutors</button><button type="button" data-go="mv-hm">HM helpers</button><button type="button" data-go="mv-rem">Move Reminder</button>' + (m.farm ? '<button type="button" data-go="mv-farm">Farm its items</button>' : "") + '<button type="button" data-go="mv-egg">Egg Moves</button></p>' +
        '<h2 id="mv-catch">Recommended catcher</h2>' + catcher(g) + tmHtml(g).replace("<h2>", '<h2 id="mv-tms">') + window.HM.html(g) + '<h2 id="mv-rem">Move Reminder and Move Deleter</h2>' + "<p>" + m.quick + "</p>" +
        (g === "9" ? "" : "<p>The <strong>Reminder</strong> brings back a move your Pokémon forgot or skipped. The <strong>Deleter</strong> removes a move for good, HM moves included, and is always free.</p>") +
        '<div class="tablewrap"><table class="stack"><tr><th>Game</th><th>Move Reminder</th><th>Costs</th><th>Move Deleter</th></tr>' +
        m.rows.map(function (r) {
          return "<tr><td>" + r[0] + '</td><td data-l="Reminder">' + r[1] + '</td><td data-l="Costs">' + r[2] + '</td><td data-l="Deleter">' + r[3] + "</td></tr>";
        }).join("") + "</table></div>" +
        sec("When this guide needs them", m.need) + (m.farm ? '<h3 id="mv-farm">Farming them quickly</h3><ol>' + m.farm.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>" : "") + sec("Where to get Heart Scales", m.scales) + sec("Good to know", m.tips) +
        '<h2 id="mv-egg">Egg Moves</h2>' + EGG[g] +
        '<h3>Sources</h3><p class="small">' + SRC.concat(TSRC[g], m.src).map(function (s) { return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + "</a>"; }).join(" · ") + "</p>";
    },
    slug: slug,
    how: how,
    // #gen3/moves/0_thunderbolt: list index and move; or reminder, egg, tms, catcher.
    jump: function (root, g, key) {
      var id = { reminder: "mv-rem", egg: "mv-egg", tms: "mv-tms", catcher: "mv-catch", hm: "mv-hm" }[key], m = /^(\d+)_(\w+)$/.exec(key), el = id && document.getElementById(id);
      if (m) {
        root.querySelectorAll("[data-tm]").forEach(function (e) { e.value = e.dataset.tm === "game" ? m[1] : ""; });
        tmDraw(root, g);
        el = root.querySelector('tr[data-mv="' + m[2] + '"]');
        if (el) el.classList.add("hit");
      }
      if (!el) return;
      if (m) window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - window.innerHeight / 3);
      else el.scrollIntoView();
    },
    // Called after html() is on the page.
    wire: function (root, g, rows) {
      window.HM.wire(root, g, rows);
      root.querySelectorAll("[data-tm]").forEach(function (e) { e.addEventListener("change", function () { tmDraw(root, g); }); });
      root.querySelectorAll("[data-go]").forEach(function (b) { b.addEventListener("click", function () { document.getElementById(b.dataset.go).scrollIntoView(); }); });
      tmDraw(root, g);
    }
  };
})();
