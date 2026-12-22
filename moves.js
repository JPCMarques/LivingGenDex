// Moves tab: Move Reminder and Move Deleter of every game, one entry per gen. Hand-written; see CLAUDE.md.
// rows: [game, Reminder place, Reminder price, Deleter place]. menu: true when the game has a menu instead of the two people.
(function () {
  "use strict";
  var B = "https://bulbapedia.bulbagarden.net/wiki/";
  var SRC = [["Bulbapedia: Move Reminder", B + "Move_Reminder"], ["Bulbapedia: Move Deleter", B + "Move_Deleter"]];
  var HS = ["Bulbapedia: Heart Scale", B + "Heart_Scale"];
  var EARLIER = "The Reminder teaches moves the species learns by leveling up, up to its current level. It can't teach moves that only an earlier evolution learns.";
  var M = {
    3: { quick: "In Hoenn the Reminder is in Fallarbor Town and the Deleter is in Lilycove City. You need the Deleter: Pal Park refuses any Pokémon that knows an HM move.",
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
    4: { quick: "The Reminder is in Pastoria City and the Deleter is in Canalave City. Visit the Deleter before Poké Transfer, because it refuses Pokémon that know HM moves.",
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
    5: { quick: "In Black 2 both stand at the Pokémon World Tournament, south-west of Driftveil City. In Black and White both are in Mistralton City.",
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
    6: { quick: "Both live in the same house in Dendemille Town. You only need them to tidy up your team: nothing in this guide depends on them.",
      rows: [
        ["X, Y", "<strong>Dendemille Town,</strong> the house north-east of the Pokémon Center", "1 Heart Scale", "Same house"]
      ],
      scales: ["<strong>Hidden, and it comes back:</strong> Route 8. Use the Dowsing Machine.",
        "<strong>Repeatable:</strong> smash rocks with Rock Smash, or fish up Luvdisc: half of them hold one."],
      need: [],
      tips: ["HM moves still can't be overwritten in X and Y, so the Deleter is the way to get rid of Cut or Strength.",
        "A Pokémon hatched in X or Y can also relearn the moves it hatched with, Egg Moves included.", EARLIER],
      src: [HS] },
    7: { quick: "The Reminder is on Mount Lanakila, just before the Pokémon League. The Deleter is in the Hau'oli City Pokémon Center.",
      rows: [
        ["Ultra Sun, Ultra Moon", "<strong>Mount Lanakila,</strong> in the Pokémon Center", "1 Heart Scale", "<strong>Hau'oli City,</strong> in the Pokémon Center"]
      ],
      scales: ["<strong>Hidden, and it comes back:</strong> Hano Beach, where you also throw Pyukumuku for <a href=\"#gen7/money\">money</a>.",
        "<strong>Repeatable:</strong> the restaurants in Konikoni City and Seafolk Village, and the fishing spots on Routes 7, 8 and 9. Half of all wild Luvdisc hold one."],
      need: [],
      tips: ["There are no HM moves in Alola, so any move can be replaced without the Deleter.",
        "The Reminder here is generous: it teaches any level-up move, even one from a higher level than your Pokémon has reached."],
      src: [HS] },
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

  function sec(title, a) { return a.length ? "<h3>" + title + "</h3><ul>" + a.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" : ""; }
  window.Moves = {
    html: function (g) {
      var m = M[g]; if (!m) return "";
      return "<h2>Move Reminder and Move Deleter</h2><p>" + m.quick + "</p>" +
        (g === "9" ? "" : "<p>The <strong>Reminder</strong> brings back a move your Pokémon forgot or skipped. The <strong>Deleter</strong> removes a move for good, HM moves included, and is always free.</p>") +
        '<div class="tablewrap"><table class="stack"><tr><th>Game</th><th>Move Reminder</th><th>Costs</th><th>Move Deleter</th></tr>' +
        m.rows.map(function (r) {
          return "<tr><td>" + r[0] + '</td><td data-l="Reminder">' + r[1] + '</td><td data-l="Costs">' + r[2] + '</td><td data-l="Deleter">' + r[3] + "</td></tr>";
        }).join("") + "</table></div>" +
        sec("When this guide needs them", m.need) + sec("Where to get Heart Scales", m.scales) + sec("Good to know", m.tips) +
        '<h3>Sources</h3><p class="small">' + SRC.concat(m.src).map(function (s) { return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + "</a>"; }).join(" · ") + "</p>";
    }
  };
})();
