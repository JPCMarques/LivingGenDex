"""Hand-written parts for routes.py. GOAL[(game, 'TMnn_k')] = (zone,) for a door, (zone, x, y, kind) for a spot, None for no route (k: 0 = first place in the text, 1 = after "also").
MORE = maps of the walkthrough to show after the drawn ones; LINK[game] = [(zone, x, y, zone, x, y)]: ways that scripts open (ferries, lifts); OPEN = tiles a script opens."""
GOAL={
 ('emerald','HM03_0'):('PETALBURG_CITY_WALLYS_HOUSE',),('emerald','HM08_0'):('MOSSDEEP_CITY_STEVENS_HOUSE',),
 ('emerald','HM04_0'):('RUSTURF_TUNNEL',23,5,'npc'),('ruby','HM04_0'):('RUSTURF_TUNNEL',23,5,'npc'),
 ('emerald','TM49_0'):('LILYCOVE_CITY_HARBOR',),('ruby','TM49_0'):('LILYCOVE_CITY_HARBOR',),('firered','TM10_0'):None,
 ('black2','TM27_0'):('aspertia_city_gym',),('black2','HM03_0'):('route_6_2',),
 ('black2','TM44_0'):('castelia_city_18',),('black2','TM45_0'):('castelia_city_28',),
 ('black2','TM61_0'):('celestial_tower_2',),('black2','TM65_0'):('celestial_tower_2',),('black2','TM02_0'):('dragonspiral_tower_2',),
}
MORE={('black2','TM61_0'):['oT1'],('black2','TM65_0'):['oT1','oT2','oT3']}
TITLE={'pwt':'PWT','pwt_2':'Pokémon World Tournament','castelia_city_3':'Gym Street','castelia_city_4':'Castelia’s north street','castelia_city_5':'Mode Street','castelia_city_6':'Castelia Street','castelia_city_7':'Narrow Street','castelia_city_12':'Thumb Pier','castelia_city_18':'the Game Freak building','castelia_city_28':'the building','castelia_city':'Castelia City: Oceanfront Road',
 'icirrus_city':'Icirrus City','moor_of_icirrus':'Moor of Icirrus','bridge_gate_gate_9':'Marine Tube gate','ns_castle_2':'N’s Castle','ns_castle':'N’s Castle','plasma_frigate':'Plasma Frigate','route_23_3':'the house','route_6_2':'the Season Research Lab','lentimas_town_3':'the house','driftveil_city_7':'Driftveil Market','aspertia_city_9':'Aspertia Trainers’ School','aspertia_city_gym':'the Gym','shopping_mall':'Shopping Mall Nine','celestial_tower_2':'Celestial Tower','dragonspiral_tower_2':'Dragonspiral Tower','pinwheel_forest_2':'Pinwheel Forest, inside',
 'pokemon_league':'Pokémon League','veilstone_city_prize_exchange':'the prize exchange','floaroma_town_middle_house':'the middle house','survival_area_south_house':'the south house','canalave_city_southeast_house':'the south-east house','celestic_town_cave':'Celestic Town cave','veilstone_city_galactic_warehouse':'Galactic Warehouse','pokemon_mansion':'Pokémon Mansion','pokemon_mansion_office':'Pokémon Mansion office','grand_lake_route_213_lobby':'Hotel Grand Lake lobby','grand_lake_route_213_northwest_house':'Hotel Grand Lake, north-west house','galactic_hq_1f':'Galactic HQ 1F','galactic_hq_2f':'Galactic HQ 2F','galactic_hq_3f':'Galactic HQ 3F','galactic_hq_4f':'Galactic HQ 4F','galactic_hq_b1f':'Galactic HQ B1F','galactic_hq_b2f':'Galactic HQ B2F','old_chateau_corridor':'Old Chateau, upstairs corridor','old_chateau_back_middle_east_room':'Old Chateau, 4th room','fuego_ironworks_building':'Fuego Ironworks, inside','old_chateau':'Old Chateau',
 'ROUTE114_FOSSIL_MANIACS_HOUSE':'Fossil Maniac’s house','RUSTBORO_CITY_CUTTERS_HOUSE':'Cutter’s house','PETALBURG_CITY_WALLYS_HOUSE':'Wally’s house','MOSSDEEP_CITY_STEVENS_HOUSE':'Steven’s house','LILYCOVE_CITY_HARBOR':'the harbor (S.S. Tidal)','FALLARBOR_TOWN_COZMOS_HOUSE':'Cozmo’s house','ROUTE121_SAFARI_ZONE_ENTRANCE':'Safari Zone entrance','GRANITE_CAVE_STEVENS_ROOM':'Granite Cave, Steven’s room','ROUTE110_TRICK_HOUSE_ENTRANCE':'the Trick House','INDIGO_PLATEAU_EXTERIOR':'Pokémon League','SEAFLOOR_CAVERN_ENTRANCE':'Seafloor Cavern, entrance','FUCHSIA_CITY_WARDENS_HOUSE':'the Warden’s house','SAFFRON_CITY_MR_PSYCHICS_HOUSE':'Mr. Psychic’s house','CELADON_CITY_GAME_CORNER_PRIZE_ROOM':'Celadon prize exchange','ROUTE2_EAST_BUILDING':'Route 2 gate','ROUTE12_NORTH_ENTRANCE_2F':'Route 12 gate, upper floor','MT_PYRE_EXTERIOR':'Mt. Pyre, outside'}
for r_,n_ in(('1F_1R','1F'),('1F_2R','1F, back room'),('B1F_1R','B1F'),('B1F_2R','B1F, last room')): TITLE['METEOR_FALLS_'+r_]='Meteor Falls '+n_
for r_,n_ in(('ENTRANCE','entrance'),('INNER','inner room'),('STAIRS','stairs'),('LOWER','lower room'),('ICE','ice room')): TITLE['SHOAL_CAVE_LOW_TIDE_'+r_+'_ROOM']='Shoal Cave, '+n_
for i in(1,2,3,4,5): TITLE[f'veilstone_store_{i}f']=f'Veilstone Department Store {i}F'
LINK={'platinum':[('canalave_city',45,751,'iron_island',100,502)],'black2':[('castelia_city_6',15,17,'castelia_city_4',15,62),('castelia_city_6',15,16,'castelia_city_4',15,62)]}
OPEN={}
SHUT={}
AVOID={'black2':{'clay_tunnel','reversal_mountain_8','reversal_mountain_9','reversal_mountain_10','reversal_mountain_11','reversal_mountain_12','reversal_mountain_13'}}
NOFLY={'black2':{'unity_tower'}}
NOTE={}
OLDNOTE={'diamond':'Drawn on Platinum’s map: a few details can differ in Diamond and Pearl.','black':'Drawn on Black 2’s map: a few details can differ in Black and White.'}

# ---------- fixes found with -v ----------
GOAL[('platinum','TM90_1')]=('old_chateau_back_east_room',10,4,'ball'); TITLE['old_chateau_back_east_room']='Old Chateau, 5th room'
LINK['platinum']+=[('iron_island_b1f_right_room',11,23,'iron_island_b1f_right_room',11,24)]
# maps of the walkthrough that also solve the Strength puzzle, in place of the last drawn one
for k in('TM01_0','TM31_1','TM70_1'): MORE['platinum',k]=[1,'oOg']
MORE['black2','TM84_0']=[1,'oI1']; MORE['black2','TM06_0']=[3,'oS1','oS2']; MORE['black2','TM02_0']=['oR2','oR3','oR4']
NOTE['black2','TM02_0']='TM02 is on the floor above the last map.'
# ---------- Diamond and Pearl: Platinum's maps ----------
for a,b in list(GOAL.items()):
    if a[0]=='platinum': GOAL['diamond',a[1]]=b
for a,b in list(MORE.items()):
    if a[0]=='platinum': MORE['diamond',a[1]]=b
LINK['diamond']=LINK['platinum']; TITLE['route_212_house']='the shard house'; TITLE['trainers_school']='Trainers’ School'
for k in('TM49_0','TM21_1','TM36_1'): GOAL['diamond',k]=('veilstone_city_galactic_warehouse',)
for k in('TM11_0','TM07_0','TM37_0','TM18_0'): GOAL['diamond',k]=('route_212_house',)
GOAL['diamond','HM05_0']=('great_marsh_6',); GOAL['diamond','TM10_1']=('trainers_school',)
# ---------- Black and White: Black 2's maps, up to the place itself ----------
A=dict(l.split() for l in '''TM81 route_7|TM89 route_13|TM95 -|TM66 route_16|TM46 wellspring_cave|TM56 tubeline_bridge|TM63 dragonspiral_tower_2|TM01 -|TM60 gear_station|TM12 -|TM41 route_4|TM02 -|TM25 icirrus_city_pokemon_center|TM24 p2_laboratory|TM93 -|TM72 -|TM57 route_7
TM73 nimbasa_city_pokemon_center|TM52 wellspring_cave|TM31 -|TM47 wellspring_cave|TM94 pinwheel_forest|TM08 route_14|TM50 route_11|TM38 icirrus_city_pokemon_center|TM35 abundant_shrine|TM43 tubeline_bridge|TM59 gear_station|TM11 mistralton_city_pokemon_center|TM61 celestial_tower_2|HM02 -|TM40 mistralton_city@69,329|TM88 gear_station|TM58 -|TM30 relic_castle|TM65 celestial_tower_2
TM22 pinwheel_forest_2|TM53 route_12|TM86 pinwheel_forest_2|TM26 relic_castle|TM28 route_4|TM14 icirrus_city_pokemon_center|TM13 giant_chasm_2|TM79 -|TM07 mistralton_city_pokemon_center|TM64 gear_station|TM68 shopping_mall|TM15 shopping_mall|HM04 -|TM42 route_8|TM67 nacrene_city_2|TM48 gear_station|HM01 -|TM49 musical_theater|TM54 nuvema_town_lab|TM21 nimbasa_city_pokemon_center
TM10 nuvema_town_lab|TM27 nimbasa_city_pokemon_center|TM45 -|TM32 route_18|TM70 castelia_city_7@13,48|TM17 nuvema_town_lab|TM77 gear_station|TM05 -|TM20 nimbasa_city_pokemon_center|TM90 twist_mountain_5|TM87 gear_station|TM75 dreamyard|TM83 -|TM34 gear_station|TM36 route_8|TM84 route_6|TM09 route_15|TM06 route_17|TM85 dreamyard|TM29 route_13|TM03 giant_chasm_2|TM51 gear_station|TM04 relic_castle
TM16 nimbasa_city_pokemon_center|TM33 nimbasa_city_pokemon_center|TM44 castelia_city_6|TM19 route_18|TM92 abundant_shrine|TM71 challengers_cave|TM80 mistralton_cave|TM39 desert_resort_2|TM23 gear_station|TM69 chargestone_cave_2|TM37 mistralton_city_pokemon_center|TM91 twist_mountain_5|TM74 nimbasa_city_pokemon_center|HM03 twist_mountain_5|HM06 -|TM55 -|HM05 route_18|TM18 mistralton_city_pokemon_center'''.replace('\n','|').split('|'))
SHOPS=('_pokemon_center','shopping_mall')
for k,z in A.items():
    if z=='-': GOAL['black',k+'_0']=None; continue
    z,_,c=z.partition('@')
    if c: GOAL['black',k+'_0']=(z,*map(int,c.split(',')),'npc')
    elif z.endswith('_pokemon_center'): GOAL['black',k+'_0']=(z,11,18,'shop')
    elif z=='shopping_mall': GOAL['black',k+'_0']=(z,21,8,'shop')
    else: GOAL['black',k+'_0']=(z,)
    if z not in('gear_station','nuvema_town_lab','musical_theater','nacrene_city_2','shopping_mall') and not c and not z.endswith('center'): NOTE['black',k+'_0']='The map takes you to the place: the item’s exact spot isn’t marked.'
TITLE.update({'gear_station':'Battle Subway (Gear Station)','nuvema_town_lab':'Professor Juniper’s lab','nacrene_city_2':'Nacrene Museum','p2_laboratory':'P2 Laboratory','challengers_cave':'Challenger’s Cave','musical_theater':'Musical Theater'})
LINK['black']=LINK['black2']; AVOID['black']=AVOID['black2']; NOFLY['black']=set('aspertia_city floccesy_town humilau_city join_avenue lentimas_town pokestar_studios pwt unity_tower victory_road virbank_city pokemon_league'.split())
# Fly spots that only one of the two versions has
for a in('black','black2'): NOFLY[a]|={'white_forest'} if a=='black2' else set()
# ---------- EV training: place in builder-genN.js -> zone; kinds: grass (first grass, or the first step inside), water, warp (that door) ----------
EV={
'emerald':'Route 104=ROUTE104|Rusturf Tunnel=RUSTURF_TUNNEL|Petalburg City, surfing=PETALBURG_CITY|Route 103=ROUTE103|Mt. Pyre 1F=MT_PYRE_1F|Petalburg Woods=PETALBURG_WOODS|Granite Cave B2F=GRANITE_CAVE_B2F|Magma Hideout=MAGMA_HIDEOUT_1F|Route 117=ROUTE117|Route 113=ROUTE113|Route 114=ROUTE114|Abandoned Ship, surfing=ABANDONED_SHIP_ROOMS_B1F|Route 110=ROUTE110|Meteor Falls=METEOR_FALLS_1F_1R|Route 118=ROUTE118|Victory Road B2F, surfing=VICTORY_ROAD_B2F',
'ruby':'Route 101=ROUTE101|Rusturf Tunnel=RUSTURF_TUNNEL|Petalburg City, surfing=PETALBURG_CITY|Route 114=ROUTE114|Petalburg Woods=PETALBURG_WOODS|Granite Cave B2F=GRANITE_CAVE_B2F|Route 124, underwater=UNDERWATER1|Route 117=ROUTE117|Route 112=ROUTE112|Abandoned Ship, surfing=ABANDONED_SHIP_ROOMS_B1F|Route 103=ROUTE103|Route 110=ROUTE110|Route 118=ROUTE118|Victory Road B2F, surfing=VICTORY_ROAD_B2F',
'firered':'Viridian Forest=VIRIDIAN_FOREST|Three Isle Port=THREE_ISLAND_PORT|Route 22=ROUTE22|Mt. Moon B1F=MT_MOON_B1F|Rock Tunnel B1F=ROCK_TUNNEL_B1F|Sea Route 21=ROUTE21_NORTH|Route 24=ROUTE24|Pokémon Tower 7F=POKEMON_TOWER_7F|Celadon City, surfing=CELADON_CITY|Berry Forest, surfing=THREE_ISLAND_BERRY_FOREST|Cerulean Cave 1F, surfing=CERULEAN_CAVE_1F|Route 4, surfing=ROUTE4|Route 1=ROUTE1',
'platinum':'Lake Verity=lake_verity|Route 205 (south)=route_205_south|Route 212 (east)=route_212_south|Route 207=route_207|Solaceon Ruins 2F=solaceon_ruins_room_1|Route 210 (west)=route_210_north|Acuity Lakefront=acuity_lakefront|Oreburgh Mine 1F=oreburgh_mine_b1f|Wayward Cave 1F=wayward_cave_1f|Route 214=route_214|Iron Island B3F=iron_island_b3f|Ravaged Path=ravaged_path|Eterna Forest=eterna_forest|Old Chateau=old_chateau|Eterna City, surfing=eterna_city|Sendoff Spring, surfing=sendoff_spring|Canalave City, surfing=canalave_city|Sea Route 223, surfing=route_223|Mt. Coronet 1F, surfing=mt_coronet_1f_south|Victory Road B1F, surfing=victory_road_b1f',
'diamond':'Lake Verity=lake_verity|Route 205 (south)=route_205_south|Route 212 (east), surfing=route_212_south|Route 207=route_207|Route 209=route_209|Route 210 (west)=route_210_north|Oreburgh Gate 1F=oreburgh_gate_1f|Ruin Maniac Cave=ruin_maniac_cave_short|Iron Island B1F=iron_island_b1f_left_room|Eterna Forest=eterna_forest|Old Chateau=old_chateau|Eterna City, surfing=eterna_city|Sendoff Spring, surfing=sendoff_spring|Canalave City, surfing=canalave_city|Sunyshore City, surfing=sunyshore_city|Ravaged Path=ravaged_path|Mt. Coronet 1F, surfing=mt_coronet_1f_south|Victory Road B1F, surfing=victory_road_b1f',
'black2':'Castelia Sewers, surfing=castelia_sewers|Icirrus City, surfing=icirrus_city|Floccesy Ranch=floccesy_ranch_2|Virbank Complex=virbank_complex|Route 4=route_4|Victory Road=victory_road_17|Route 20=route_20|Relic Castle=relic_castle|Relic Castle#27=relic_castle_2|Clay Tunnel=clay_tunnel|Desert Resort=desert_resort_2|Celestial Tower 2F=celestial_tower_2|Virbank City, surfing=virbank_city|Route 19=route_19|Castelia Sewers=castelia_sewers|Aspertia City, surfing=aspertia_city',
'black':'Icirrus City, surfing=icirrus_city|Route 1=route_1|P2 Laboratory=p2_laboratory|Wellspring Cave=wellspring_cave|Lostlorn Forest=lostlorn_forest|Desert Resort=desert_resort_2|Celestial Tower 2F=celestial_tower_2|P2 Laboratory, surfing=p2_laboratory|Relic Castle=relic_castle|Dreamyard=dreamyard|Route 16=route_16|Striaton City, surfing=striaton_city'}
EVMORE={('black2','Celestial Tower 2F'):['oT1'],('black','Celestial Tower 2F'):['oT1']}
EVNOTE={('black','Relic Castle'):'The map stops at the entrance: this level is on the lowest floors.',('platinum','Solaceon Ruins 2F'):'Any room of the ruins works.'}
EVDOOR={('black2','Clay Tunnel'):('driftveil_city',167,391)}

EVNOTE['black2','Relic Castle#27']='It is one floor below the last map: keep going down.'
LINK['firered']=[('THREE_ISLAND_PORT',16,5,'THREE_ISLAND_PORT',38,6)]   # Dunsparce Tunnel
LINK['platinum']+=[('iron_island_b2f_left_room',19,44,'iron_island_b2f_left_room',19,45)]
TITLE['UNDERWATER1']='Route 124, underwater'; TITLE['UNDERWATER_ROUTE124']='Route 124, underwater'
for k,z in A.items():
    if z=='gear_station': GOAL['black',k+'_0']=('nimbasa_city',422,458,'evdoor:Gear Station (Battle Subway)')
    if z=='challengers_cave': GOAL['black',k+'_0']=None
for k,z in(('TM76','castelia_city_gym'),('TM82','opelucid_city_gym'),('TM62','mistralton_city_gym'),('TM78','driftveil_city_gym')): GOAL['black',k+'_0']=(z,); NOTE.pop(('black',k+'_0'),None)
for k in list(NOTE):
    if k[0]=='black' and GOAL.get(k) and len(GOAL[k])>1: NOTE.pop(k)
# ---------- shops that sell Balls: place in balls.js -> zone ----------
_h='Oldale Town=OLDALE_TOWN_MART|Petalburg City=PETALBURG_CITY_MART|Rustboro City=RUSTBORO_CITY_MART|Slateport City=SLATEPORT_CITY_MART|Mauville City=MAUVILLE_CITY_MART|Verdanturf Town=VERDANTURF_TOWN_MART|Fallarbor Town=FALLARBOR_TOWN_MART|Lavaridge Town=LAVARIDGE_TOWN_MART|Fortree City=FORTREE_CITY_MART|Lilycove Department Store 2F=LILYCOVE_CITY_DEPARTMENT_STORE_2F|Mossdeep City=MOSSDEEP_CITY_MART|Sootopolis City=SOOTOPOLIS_CITY_MART|Pokémon League=EVER_GRANDE_CITY_POKEMON_LEAGUE'
_s='Sandgem Town=sandgem_town_mart|Jubilife City=jubilife_city_mart|Oreburgh City=oreburgh_city_mart|Floaroma Town=floaroma_town_mart|Eterna City=eterna_city_mart|Hearthome City=hearthome_city_mart|Solaceon Town=solaceon_town_mart|Veilstone Department Store=veilstone_store_1f|Pastoria City=pastoria_city_mart|Celestic Town=celestic_town_northwest_house|Canalave City=canalave_city_mart|Snowpoint City=snowpoint_city_mart|Pokémon League=pokemon_league_north_pokecenter_1f'
_u='|'.join(f"{n}={n.lower().replace(' ','_')}_pokemon_center" for n in('Aspertia City','Virbank City','Castelia City','Nimbasa City','Driftveil City','Mistralton City','Lentimas Town','Undella Town','Opelucid City','Humilau City','Icirrus City','Accumula Town','Striaton City','Nacrene City'))+'|Shopping Mall Nine=shopping_mall|Victory Road=victory_road_27|Pokémon League=pokemon_league_11'
BALL={'emerald':_h+'_1F','ruby':_h,'firered':'Viridian City=VIRIDIAN_CITY_MART|Pewter City=PEWTER_CITY_MART|Cerulean City=CERULEAN_CITY_MART|Vermilion City=VERMILION_CITY_MART|Lavender Town=LAVENDER_TOWN_MART|Celadon Department Store 2F=CELADON_CITY_DEPARTMENT_STORE_2F|Saffron City=SAFFRON_CITY_MART|Fuchsia City=FUCHSIA_CITY_MART|Cinnabar Island=CINNABAR_ISLAND_MART|Three Island=THREE_ISLAND_MART|Four Island=FOUR_ISLAND_MART|Six Island=SIX_ISLAND_MART|Seven Island=SEVEN_ISLAND_MART|Two Island=TWO_ISLAND@28,4|Pokémon League=INDIGO_PLATEAU_POKEMON_CENTER_1F',
 'platinum':_s,'diamond':_s,'black2':_u,'black':_u}
# ---------- move tutors: place in tms.js (up to ": " or " (") -> zone@x,y ----------
_w='Route 210, Grandma Wilma\'s house=route_210_grandma_wilma_house@5,5|Route 228, a house=route_228_north_house'
_p='Opelucid City, from Drayden=opelucid_city_2|Castelia City, Café Sonata=castelia_city_22'
TUT={'emerald':'Verdanturf Town, Pokémon Center=VERDANTURF_TOWN_POKEMON_CENTER_1F@10,6|Battle Frontier, Lounge 7=BATTLE_FRONTIER_LOUNGE7@2,5|Mossdeep City=MOSSDEEP_CITY@19,25|Pacifidlog Town, Pokémon Center=PACIFIDLOG_TOWN_POKEMON_CENTER_1F@12,8|Sootopolis City, Pokémon Center=SOOTOPOLIS_CITY_POKEMON_CENTER_1F@2,3|Fallarbor Town, Poké Mart=FALLARBOR_TOWN_MART@7,2|Lavaridge Town, a house=LAVARIDGE_TOWN_HOUSE@8,4|Fortree City, a house=FORTREE_CITY_HOUSE2@6,3|Lilycove Department Store, roof=LILYCOVE_CITY_DEPARTMENT_STORE_ROOFTOP@15,5|Slateport City, Pokémon Fan Club=SLATEPORT_CITY_POKEMON_FAN_CLUB@11,8|Mauville City=MAUVILLE_CITY@13,7',
'firered':'Silph Co. 2F=SILPH_CO_2F@10,4|Celadon Department Store 3F=CELADON_CITY_DEPARTMENT_STORE_3F@10,9|Pewter City, Museum 1F=PEWTER_CITY_MUSEUM_1F@26,7|Two Island, Cape Brink=TWO_ISLAND_CAPE_BRINK_HOUSE@4,4|Mt. Ember, outside=MT_EMBER_EXTERIOR@29,45|Victory Road 2F=VICTORY_ROAD_2F@40,9|Route 4, by Mt. Moon=ROUTE4@47,3|Four Island, a house=FOUR_ISLAND_HOUSE1@8,3|Cinnabar Island, Pokémon Lab=CINNABAR_ISLAND_POKEMON_LAB_RESEARCH_ROOM@5,4|Saffron City, Copycat\'s house=SAFFRON_CITY_COPYCATS_HOUSE_2F|Celadon City, by the pond=CELADON_CITY@26,19|Fuchsia City=FUCHSIA_CITY@15,11|Seven Island=SEVEN_ISLAND@7,18|Viridian City=VIRIDIAN_CITY@8,26|Rock Tunnel B1F=ROCK_TUNNEL_B1F@2,29',
'platinum':_w+'|Route 212, a house=route_212_house|Survival Area, a house=survival_area_north_house|Snowpoint City, a house=snowpoint_city_east_house','diamond':_w,
'black2':_p+'|Driftveil City=driftveil_city_2@5,8|Lentimas Town=lentimas_town_2@3,4|Humilau City=humilau_city_2@6,7|Nacrene City=nacrene_city_8@9,8|Pledge Grove, north of Floccesy Town=pledge_grove|Pokémon World Tournament, west tutor=pwt@206,473|Pokémon World Tournament, east tutor=pwt@213,473',
'black':'Opelucid City=opelucid_city_2|Castelia City, Café Sonata=castelia_city_22|Route 13, a house=route_13_3|Driftveil City, house right of the market=driftveil_city_7|Moor of Icirrus=moor_of_icirrus'}
TUTEND={'moor_of_icirrus':'The moor: Keldeo learns it here','pledge_grove':'Pledge Grove: check the rock with the three cuts','driftveil_city_7':'The market: the tutor lives in the house to its right','SAFFRON_CITY_COPYCATS_HOUSE_2F':'Go in and take the stairs: Copycat is upstairs'}   # what the last pin says when the tutor has no exact tile
