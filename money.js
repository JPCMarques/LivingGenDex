// Money tab: how to earn money for Poké Balls, one entry per gen. Hand-written; see CLAUDE.md for where the numbers come from.
// rows: [when, method (HTML), pays (text, already with the doubling item), number for the ball column or 0, quickest way there (optional)]. ball: Ultra Ball price.
(function () {
  "use strict";
  var M = {
    3: { ball: 1200,
      quick: "Get the Amulet Coin, then rematch Winston and Cindy on Route 104 while you play. After the credits, repeat the Elite Four: about 65,000 a run.",
      boost: ["<strong>Ruby, Sapphire and Emerald:</strong> your mom in Littleroot Town gives you the <strong>Amulet Coin</strong> after you beat Norman (5th badge).",
        "<strong>FireRed:</strong> Oak's aide on the upper floor of the Route 16 gate gives it to you once you own <strong>40 species</strong>. Without it, halve the FireRed amounts below."],
      rows: [
        ["R/S/E, any time", "<strong>Pickup.</strong> Keep a Zigzagoon or two in your party and check them for items. Nuggets sell for 5,000.", "varies", 0],
        ["R/S/E, after badge 5", "<strong>Rich Boy Winston and Lady Cindy, Route 104.</strong> Winston is north of Petalburg Woods, Cindy is by the beach south of it. Each has one weak Pokémon.", "10,800 each at first, rising to 14,400", 28800, "Winston: Fly to Rustboro City and leave south onto Route 104 (about 50 steps). Cindy: Fly to Petalburg City, leave west and go up the beach (about 70 steps). For both, Fly to Rustboro, battle Winston, then walk down through Petalburg Woods to Cindy."],
        ["R/S/E, after the League", "<strong>Elite Four and Champion.</strong> The best steady income.", "64,800 a run", 64800, "Fly to the Pokémon League in Ever Grande City (about 25 steps to Sidney)."],
        ["FireRed, Sevii Islands", "<strong>Lady Jacki and Lady Gillian, Resort Gorgeous</strong> (surf north from Five Island). Use the Vs. Seeker to battle them again and again.", "39,600 for both", 39600, "Fly to Five Island and surf straight north through the Water Labyrinth to the beach (about 45 steps). Jacki is on the west side, Gillian 10 steps east."],
        ["FireRed, after the League", "<strong>Elite Four and Champion.</strong> The stronger second-round teams pay more.", "58,200 a run, later 70,200", 58200, "Fly to the Indigo Plateau and walk in."]
      ],
      tips: ["Winston and Cindy want a rematch at random. In Emerald, once they're in your Match Call list, walk 255 steps, then re-enter Route 104: each has about a 1 in 3 chance.",
        "Cindy's and Winston's payout grows each time you beat them, so start early.",
        "<strong>FireRed in this guide</strong> stops long before the League, so prize money from the story is all you need there. The FireRed rows are for a full playthrough."],
      src: [["pret decompilations (Ruby, Emerald, FireRed)", "https://github.com/pret"], ["Bulbapedia: Amulet Coin", "https://bulbapedia.bulbagarden.net/wiki/Amulet_Coin"], ["Pokédollars in the Advance Generation", "https://pokemondungeon.com/library/making-pokedollars-in-the-advance-generation"]] },
    4: { ball: 1200,
      quick: "Get the Amulet Coin in Hearthome, then use the Vs. Seeker on the rich couple on Route 212, just south of town. Their two one-Pokémon teams pay 21,600 at first and 48,800 later.",
      boost: ["<strong>Amulet Coin:</strong> on the ground in <strong>Amity Square</strong>, Hearthome City. You need a cute Pokémon to enter: your starter, Pachirisu, Buneary or Drifloon all work.",
        "<strong>Luck Incense</strong> does the same: Ravaged Path, with Rock Smash and Surf. The two don't stack.",
        "<strong>Vs. Seeker:</strong> from your assistant friend on Route 207."],
      rows: [
        ["Platinum, from Hearthome", "<strong>Gentleman Jeremy and Socialite Reina, Route 212 (north),</strong> by the Pokémon Mansion wall. One Pokémon each.", "21,600 for both", 21600, "Fly to Hearthome City, leave by the south gate and go straight down Route 212 (about 150 steps). They stand 3 steps apart."],
        ["After Spear Pillar", "The same couple, with Lv. 45 teams.", "36,000 for both", 36000, "Same way: Hearthome City, then south."],
        ["After Stark Mountain", "The same couple, with Lv. 61 teams. <strong>The fastest farm in the game.</strong>", "48,800 for both", 48800, "Same way: Hearthome City, then south."],
        ["From Route 222", "<strong>Rich Boy Trey, Route 222.</strong> One Pokémon, towards the west end of the route.", "14,400, later 19,520", 14400, "Fly to Sunyshore City, leave by the west gate and follow Route 222 west (about 120 steps)."],
        ["After the League", "<strong>Elite Four and Cynthia.</strong> The higher amount starts once you finish Stark Mountain.", "78,560 a run, later 100,320", 78560, "Fly to the Pokémon League, north spot (about 10 steps to the Elite Four)."]
      ],
      tips: ["The Vs. Seeker recharges in 100 steps, so ride up and down next to the couple. Each trainer agrees to a rematch half the time.",
        "Rich Boy Jason and Lady Melissa stand on the same stretch of Route 212: with luck one Vs. Seeker use wakes several of them.",
        "<strong>Diamond and Pearl:</strong> the same trick works there with the same couple and with Trey. The amounts above are Platinum's.",
        "Honey costs 100 each, so a full <a href=\"#gen4/walkthrough/honey\">Honey Tree lap</a> is only 2,100."],
      src: [["pret/pokeplatinum", "https://github.com/pret/pokeplatinum"], ["Bulbapedia: Luck Incense", "https://bulbapedia.bulbagarden.net/wiki/Luck_Incense"], ["PokéBase: money in Pearl", "https://pokemondb.net/pokebase/432716/fastest-way-to-make-money-in-pokemon-pearl"]] },
    5: { ball: 1200,
      quick: "Battle in Nimbasa's stadiums every day during the story. Pick up the relics in the Abyssal Ruins when you get Dive: they sell for 1.7 million, which covers every ball you'll need.",
      boost: ["<strong>Black 2: Amulet Coin</strong> from the artist in Castelia City. Take the street from the fountain plaza towards Route 4 and enter the building on the west side.",
        "<strong>Black and White: Amulet Coin</strong> in Castelia City, from the dancers once you've beaten all three.",
        "<strong>Luck Incense</strong> does the same: Driftveil Market. The two don't stack."],
      rows: [
        ["From Nimbasa, daily", "<strong>Big Stadium and Small Court, Nimbasa City.</strong> New trainers every day, and their teams grow as you progress.", "about 5,000 a trainer, later 12,500", 12500, "Fly to Nimbasa City and go north. The Big Stadium is straight ahead (about 40 steps), the Small Court to the west (about 55)."],
        ["From Undella, any time", "<strong>Sell stones and pearls to the ore collector</strong> in a house in Undella Town (Black 2). He pays double: Nugget 10,000, Big Nugget 30,000, Star Piece 9,800, Comet Shard 60,000.", "varies", 0],
        ["With Dive, once per cart", "<strong>Relics from the Abyssal Ruins,</strong> under Undella Bay. 32 relics lie on the floors. In Black 2, sell them to the billionaire in Icirrus City's Pokémon Center (after the League).", "1,706,000 in total", 1706000],
        ["After the League", "<strong>Elite Four and Iris</strong> (Black 2, normal mode). The higher amount is for the rematch teams.", "79,280, then 102,240 a run", 102240, "Fly to the Pokémon League and walk in."],
        ["After the League, spring", "<strong>Cynthia,</strong> in her Undella Town villa, once a day.", "31,200", 31200, "Fly to Undella Town. The villa is just west of the Pokémon Center (about 20 steps)."]
      ],
      tips: ["Don't sell relics at a Poké Mart: only the collector pays these prices. The current sweeps you out of the ruins after a while, so plan a few trips.",
        "<strong>Black:</strong> sell the relics in Undella Town instead. The Riches family in the same town also battles you daily, with one more member each day.",
        "<strong>White:</strong> you stop before the League, so use the stadiums if you run low."],
      src: [["fuddlesworth/pokebw2", "https://github.com/fuddlesworth/pokebw2"], ["Smogon: BW tips", "https://smogon.com/ingame/guides/bw_tips"], ["Bulbapedia: Amulet Coin", "https://bulbapedia.bulbagarden.net/wiki/Amulet_Coin"]] },
    6: { ball: 1200,
      quick: "Take the Amulet Coin in Parfum Palace, then battle at the Battle Chateau on Route 7. After the credits, use the Elite Four or Restaurant Le Wow.",
      boost: ["<strong>Amulet Coin:</strong> Parfum Palace, 2nd floor, by the fireplace.",
        "<strong>Prize Money Power</strong> (O-Power) from Mr. Bonding in Cyllage City's hotel. It stacks with the coin and gets stronger as you use it: ×1.5, then ×2, then ×3. It lasts about 3 minutes.",
        "<strong>Luck Incense</strong> (Coumarine City) does the same as the coin. The two don't stack."],
      rows: [
        ["Story, from Route 7", "<strong>Battle Chateau.</strong> Trainers come and go all the time, and richer ones appear as your title rises.", "varies: 2,400 to 24,000 a battle", 0, "Fly to Camphrier Town and go west along Route 7. The Chateau is halfway down the route."],
        ["After the League", "<strong>Elite Four and Diantha,</strong> with the coin only. With a level 3 Prize Money Power on for every battle it would be 385,920.", "about 128,600 a run", 128640, "Fly to the Pokémon League and walk in."],
        ["After the League", "<strong>Restaurant Le Wow, Lumiose City</strong> (Hibernal Avenue). Entry costs 100,000. A perfect meal gives 25 Balm Mushrooms, which sell for 156,250. The prize money comes on top.", "56,250 profit plus prizes", 56250, "Fly to Lumiose City and take a Gogoat or taxi to the restaurant."]
      ],
      tips: ["Turn the Prize Money Power on just before a champion-level battle, not before a walk or a cutscene.",
        "At Le Wow, each course gives fewer mushrooms if your Pokémon faint or if you miss the turn target, so bring two strong Pokémon.",
        "The Gold Writ (+50% winnings at the Chateau) costs 100,000. Skip it unless you plan a long session.",
        "In the short Vivillon restarts you don't need any of this: the starting money is enough."],
      src: [["Bulbapedia: Battle Chateau", "https://bulbapedia.bulbagarden.net/wiki/Battle_Chateau"], ["Bulbapedia: Restaurant Le Wow", "https://bulbapedia.bulbagarden.net/wiki/Restaurant_Le_Wow"], ["PokéCommunity: E4 farming", "https://www.pokecommunity.com/threads/effective-method-to-farm-the-e4-for-pokecash.313945/"], ["Le Wow winnings", "https://www.gamingreality.com/2013/11/how-to-make-quick-money-in-pokemon-x.html"]] },
    7: { ball: 800,
      quick: "Throw the Pyukumuku back every day for 20,000. After the credits, Episode Rainbow Rocket gives you 55 Big Nuggets: 1.1 million.",
      boost: ["<strong>Amulet Coin:</strong> Paniola Ranch, behind the red truck south of the Pokémon Nursery.",
        "<strong>Roto Prize Money</strong> (from Roto Loto) triples prize money and stacks with the coin.",
        "<strong>Luck Incense</strong> (Konikoni City, 11,000) does the same as the coin. The two don't stack."],
      rows: [
        ["From Hano Beach, daily", "<strong>Pyukumuku chucking.</strong> Talk to the man on the beach and throw six Pyukumuku into the sea. Two minutes, no battles.", "20,000", 20000],
        ["Story, once each", "<strong>Pokédex requests.</strong> People ask to see a Pokédex entry; you don't need the Pokémon with you. Abra (Hau'oli Pokémon Center) 10,000, Salazzle (Heahea clothes shop) 10,000, Minior (Malie clothes shop) 10,000, Garchomp (Route 16) 20,000.", "50,000 for these four", 50000],
        ["Akala, from Route 8", "<strong>Chase Wimpod</strong> on the coast below Route 8 with Tauros. The spot can hold a Big Pearl, Nugget or Big Nugget.", "4,000 to 20,000", 0],
        ["Po Town, daily", "<strong>Office Worker Royce</strong> gives you a Big Nugget each day.", "20,000", 20000],
        ["After the League, once", "<strong>Episode Rainbow Rocket.</strong> Wicke gives you 55 Big Nuggets at the end.", "1,100,000", 1100000],
        ["Poni Island, any time", "<strong>Smash the rocks on Poni Breaker Coast</strong> with Tauros and sell the Stardust, Star Pieces and Comet Shards. Leave and come back to repeat.", "up to 200,000 in 10 min, by one guide's count", 0]
      ],
      tips: ["Rainbow Rocket starts after the Ultra Beast event in Poni Grove. Do that one first, then this, and you're stocked up for the rest of the post-game.",
        "In Ultra Moon, which also gets a full story, the same 1.1 million is waiting."],
      src: [["Samurai Gamers: earning money", "https://samurai-gamers.com/pokemon-ultra-sun-and-moon/earning-money-guide/"], ["Smogon: Gen 7 tips", "https://www.smogon.com/ingame/guides/sm_usm_tips"], ["GameWith: earn money", "https://gamewith.net/pokemon-usum/59646"]] },
    8: { ball: 800,
      quick: "In Sword and Shield, sell treasures from the Wild Area during the story, then win the Galarian Star Tournament: 1,000,000 the first time. In Legends: Arceus, craft and sell Star Pieces.",
      boost: ["<strong>Amulet Coin:</strong> Motostoke Outskirts.",
        "<strong>G-Max Gold Rush:</strong> if you have a Gigantamax Meowth, use the move three times in a Dynamax battle while it holds the coin. At a high level it can hit the 99,999 cap per battle. It isn't needed.",
        "Legends: Arceus has no prize-money items."],
      rows: [
        ["Sword/Shield, story", "<strong>Sell Max Raid rewards and Wild Area treasures.</strong> Stardust and spare TRs sell well. Keep the Exp. Candy you need.", "varies", 0],
        ["Stow-on-Side, daily", "<strong>The buyer by the market</strong> asks for one item a day and pays far more than a shop.", "2,000 to 30,000", 0],
        ["Bridge Field", "<strong>Digging Duo.</strong> Pay them Watts and sell the pearls, Nuggets and bones they find. Use this if you have Watts to spare.", "varies", 0],
        ["After the League", "<strong>Champion Cup, Wyndon Stadium.</strong> You can repeat it, and each win also gives random Poké Balls.", "varies", 0, "Fly to Wyndon Stadium and talk to the receptionist inside."],
        ["After both DLC stories", "<strong>Galarian Star Tournament.</strong> The first win pays a one-time bonus.", "1,000,000 once, then 200,000–300,000 a run", 1000000, "Fly to Wyndon Stadium and talk to Leon inside."],
        ["Legends: Arceus, after the Crimson Mirelands", "<strong>Space-time distortions.</strong> Collect the Red, Blue and Green Shards and Stardust, craft <strong>Star Pieces</strong> and sell them for 5,000 each. The recipe costs 10,000 in Jubilife Village.", "10,000–20,000 a distortion", 0],
        ["Legends: Arceus, late story", "<strong>The Miss Fortune sisters.</strong> These bandits drop Nuggets (10,000 each). They move around Obsidian Fieldlands: go back to the village to reset them.", "varies", 0, "Travel to the Obsidian Fieldlands, open the map there and jump to the camp closest to them."]
      ],
      tips: ["<strong>Legends: Arceus:</strong> you craft most of your balls, and every catch you report pays money. Selling items matters only for bag space and the Gingko Guild.",
        "Distortions also hold Pokémon this guide needs, so enter every one you see.",
        "Treasures that only exist to be sold in Legends: Arceus: Stardust 1,000, Star Piece 5,000, Nugget 10,000, Comet Shard 15,000."],
      src: [["Game8: Sword and Shield money", "https://game8.co/games/pokemon-sword-shield/archives/273691"], ["Bulbapedia: Galarian Star Tournament", "https://bulbapedia.bulbagarden.net/wiki/Galarian_Star_Tournament"], ["GameWith: Legends Arceus money", "https://gamewith.net/pokemon-legends-arceus/article/show/31324"]] },
    9: { ball: 800,
      quick: "Get the Amulet Coin early and pick up everything that sparkles. Once all three stories are done, the Academy Ace Tournament pays about 100,000 every 10 minutes.",
      boost: ["<strong>Amulet Coin:</strong> beat 5 trainers in <strong>West Province (Area Three)</strong>, then talk to the League representative by Medali's Pokémon Center.",
        "<strong>Happy Hour</strong> (Hisuian Zoroark) doubles prize money again and stacks with the coin.",
        "<strong>Make It Rain</strong> (Gholdengo) adds a little extra each time you use it."],
      rows: [
        ["Story", "<strong>Pick up sparkling items</strong> and sell the Stardust, Star Pieces and Nuggets. Sell spare Pokémon materials too.", "varies", 0],
        ["Story and later", "<strong>Tera Raids.</strong> Sell the mushrooms and pearls. Higher-star raids drop better ones.", "250 to 10,000 an item", 0],
        ["After all three stories", "<strong>Academy Ace Tournament.</strong> Four single battles in a row. One strong Pokémon with the coin is enough.", "about 105,600 a run", 105600, "Fly to Mesagoza and go up the long stairs to the academy."],
        ["Same, with Happy Hour", "Open each battle with a Hisuian Zoroark's Happy Hour, then sweep.", "about 217,600 a run", 217600],
        ["The Teal Mask, once", "<strong>Billy and O'Nare.</strong> Find the rich couple seven times around Kitakami.", "600,000 to 814,000 in money and items", 600000, "In Kitakami, fly to Mossui Town to start. They move to a new place after each meeting."]
      ],
      tips: ["Some teachers in the tournament pay more once you've caught Terapagos in The Indigo Disk.",
        "Item-copying glitches are left out on purpose: this site doesn't use exploits."],
      src: [["Game8: Scarlet and Violet money", "https://game8.co/games/Pokemon-Scarlet-Violet/archives/397325"], ["Bulbapedia: Academy Ace Tournament", "https://bulbapedia.bulbagarden.net/wiki/Academy_Ace_Tournament"], ["Bulbapedia: Amulet Coin", "https://bulbapedia.bulbagarden.net/wiki/Amulet_Coin"]] }
  };

  function ul(a) { return "<ul>" + a.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>"; }
  window.Money = {
    html: function (g, d) {
      var m = M[g]; if (!m) return "";
      return "<h2>Money for Poké Balls</h2><p>" + m.quick + "</p>" +
        "<h3>Double your prize money first</h3>" + ul(m.boost) +
        "<p>Give the coin to a Pokémon that takes part in the battle. It only affects trainer battles, not items you sell.</p>" +
        "<h3>Best methods, in the order you unlock them</h3>" +
        '<div class="tablewrap"><table class="stack"><tr><th>When</th><th>How</th><th>Pays</th><th>Ultra Balls</th></tr>' +
        m.rows.map(function (r) {
          return "<tr><td>" + r[0] + "</td><td>" + r[1] + (r[4] ? '<span class="way"><b>Get there:</b> ' + r[4] + "</span>" : "") + '</td><td data-l="Pays">' + r[2] + '</td><td class="n' + (r[3] ? "" : " none") + '" data-l="Ultra Balls">' + (r[3] ? "≈ " + Math.floor(r[3] / m.ball).toLocaleString("en-US") : "—") + "</td></tr>";
        }).join("") + "</table></div>" +
        '<p class="muted small">Prize money is shown with the Amulet Coin. An Ultra Ball costs ' + m.ball.toLocaleString("en-US") + (g === "8" ? " in Sword and Shield" : "") + ".</p>" +
        "<h3>Good to know</h3>" + ul(m.tips) +
        '<h3>Sources</h3><p class="small">' + m.src.map(function (s) { return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + "</a>"; }).join(" · ") + "</p>";
    }
  };
})();
