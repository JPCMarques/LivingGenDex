import build,core
from build import *
def ruins(g):
    """The seven rooms of the Solaceon Ruins side by side, with the way from each door to the next."""
    R='solaceon_ruins_room_'; N=['entrance','F','R','I','E','N','D']; W,H=42,30; G=[['#']*W for _ in range(H)]; rt=[]; lab=[]; pin=[]; at={}
    for n in range(1,8):
        z=R+str(n); S=g.space(g.space_id(z)); ox,oy=((n-1)%4)*10+1,((n-1)//4)*15+2
        for y in range(2,13):
            for x in range(1,10):
                if S.g[y][x]!='#': G[oy+y-1][ox+x-1]=S.g[y][x]
        w={t[0]:(t[1],t[2]) for t in g.warps(z)}; at[n]=lambda p,ox=ox,oy=oy:(ox+p[0]-1,oy+p[1]-1)
        a=w['solaceon_town' if n==1 else R+str(n-1)]; b=w[R+str(n+1)] if n<7 else (6,8)
        q=path(S,a,b,set()); assert q,n; k=[q[0]]+[q[i] for i in range(1,len(q)-1) if (q[i][0]-q[i-1][0],q[i][1]-q[i-1][1])!=(q[i+1][0]-q[i][0],q[i+1][1]-q[i][1])]+[q[-1]]
        rt.append([v for p in k for v in at[n](p)]); lab.append([ox+(4 if n in (5,7) else 3),oy-1,'Room %d%s'%(n,'' if n==1 else ': '+N[n-1])])
        for d,t in {'1_southeast_dead_end':'Closest dead end: the 20 other letters','1_northwest_dead_end':'Dead end: Fire Stone (hidden)','3_southwest_dead_end':'Dead end: Water Stone (hidden)','5_southeast_deadend':'Dead end: Thunder Stone (hidden)'}.items():
            if d[0]==str(n): pin.append(list(at[n](w[R+d]))+[t])
        if n==1: pin.insert(0,list(at[1](a))+['Entrance'])
        if n==7: pin.append(list(at[7]((6,7)))+['HM05 Defog, Nugget, Mind Plate, Odd Incense'])
    return dict(id='un1',t='Solaceon Ruins, all seven rooms',w=W,h=H,g=rle(''.join(map(''.join,G))),m=[],p=pin,r=rt,l=lab)
def marsh(g,C):
    """Great Marsh section: one lap past every item (`gm1`), and from each Quick Tram stop to its closest grass with the 36 spots the binoculars show (`gm2`)."""
    Z=['great_marsh_%d'%i for i in range(1,7)]; S=g.space(g.space_id(Z[0])); D={}
    ST={1:(62,39),2:(69,39),3:(62,81),4:(69,81),5:(62,107),6:(69,107)}; T={1:'Areas 1 and 2',2:'Areas 1 and 2',3:'Areas 3 and 4',4:'Areas 3 and 4',5:'Areas 5 and 6',6:'Areas 5 and 6'}
    LAP=[((68,116),'Entrance'),'S6','S3',((49,75),'Leaf Stone (hidden)'),'S3','S1',((49,54),'Poké Ball'),((48,38),'Yellow Shard'),((33,37),'Rare Candy (hidden)'),((76,36),'Blue Shard'),((90,39),'Toxic Plate (hidden)'),((74,76),'Hyper Potion (hidden)'),((80,78),'Green Shard'),((83,86),'Poké Ball'),((91,105),'Red Shard'),((91,113),'Max Repel (hidden)'),((74,115),'Man with a Shard, once a day'),((47,120),'Big Mushroom (hidden)'),((47,112),'Great Ball'),((38,79),'Great Ball')]
    X0,Y0,X1,Y1=30,30,99,122
    def rows(): return rle(''.join(S.g[y][x] for y in range(Y0,Y1+1) for x in range(X0,X1+1)))
    def poly(q):
        k=[q[0]]+[q[i] for i in range(1,len(q)-1) if (q[i][0]-q[i-1][0],q[i][1]-q[i-1][1])!=(q[i+1][0]-q[i][0],q[i+1][1]-q[i][1])]+[q[-1]]
        return [v for a,b in k for v in (a-X0,b-Y0)]
    lab=[[x-X0,y-Y0,'Area %d'%i] for i,(x,y) in enumerate([(47,34),(78,31),(55,74),(92,72),(53,98),(88,120)],1)]
    pin=[]; rt=[]; n=0; cur=None
    for i,e in enumerate(LAP):
        p=ST[int(e[1])] if isinstance(e,str) else e[0]
        if i and not (isinstance(e,str) and isinstance(LAP[i-1],str)):   # stop to stop is the tram: no steps
            q=path(S,cur,p,set()); assert q,(cur,p); n+=len(q)-1; rt.append(poly(q))
        if not isinstance(e,str): pin.append([p[0]-X0,p[1]-Y0,e[1]])
        cur=p
    print('Great Marsh lap:',n,'steps'); assert n<500
    seen=set(); mk=[]
    for z in Z:
        for k,x,y,t in g.marks(z):
            if (x,y) not in seen: seen.add((x,y)); mk.append([k,x-X0,y-Y0,t])
    base=dict(w=X1-X0+1,h=Y1-Y0+1,g=rows(),l=lab)
    D['gm1']=dict(base,id='gm1',t='Every item in one visit',m=mk,p=pin,r=rt)
    pin=[]; rt=[]; st=[]
    for a in ST:
        b=None
        for y in range(Y0,Y1):
            for x in range(X0,X1):
                if S.zone[y][x]==Z[a-1] and S.g[y][x]=='g' and abs(x-ST[a][0])+abs(y-ST[a][1])<30:
                    q=path(S,ST[a],(x,y),set())
                    if q and (not b or len(q)<len(b)): b=q
        rt.append(poly(b)); st.append(len(b)-1); pin.append([b[-1][0]-X0,b[-1][1]-Y0,'Area %d: closest grass, %d steps from the tram'%(a,len(b)-1),a])
    print('tram to grass',st)
    import json
    d=json.load(open(core.P+'res/field/maps/encounters_great_marsh_lookout.json')) ['binocular_coords']
    D['gm2']=dict(base,id='gm2',t='Closest grass to each tram stop',m=[['b',c['x']-X0,c['y']-Y0,'Area %d'%(1+(c['x']>=64)+2*(c['y']//32-1))] for c in d],p=pin,r=rt)
    return D
def make():
    g=Plat(); build._G=g; C=Ctx(g); D={}
    build.NAMES.update({'verity_lakefront':'Lake Verity','eterna_forest_outside':'Eterna Forest','mt_coronet_outside_north':'','stark_mountain_outside':'Stark Mountain'})
    def P(pid,*a,**k):
        try: D[pid]=C.panel(pid,*a,**k)
        except Exception as e: C.err.append(f'{pid}: {type(e).__name__} {e}')
    no=()
    # before badge 1
    P('start','Twinleaf Town to Route 202','twinleaf_town route_201 verity_lakefront sandgem_town route_202',[['twinleaf_town_player_house_1f','verity_lakefront>lake_verity','sandgem_town_pokemon_research_lab','route_202|jubilife_city']],
      [('twinleaf_town_player_house_1f','Your house'),('twinleaf_town_rival_house_1f','Barry’s house'),('verity_lakefront>lake_verity','Lake Verity entrance'),('sandgem_town_pokemon_research_lab','Rowan’s lab'),('route_202|jubilife_city','Jubilife City')],ab=no)
    P('jub','Jubilife City and Route 203','jubilife_city route_203',[['jubilife_city|route_202','trainers_school','poketch_co_1f','oreburgh_gate_1f']],
      [('jubilife_city|route_202','From Route 202'),('trainers_school','Trainers’ School'),('poketch_co_1f','Pokétch Company'),('jubilife_tv_1f','Jubilife TV'),('route_203>oreburgh_gate_1f','Oreburgh Gate')],ab=no)
    P('gate','Oreburgh Gate 1F','oreburgh_gate_1f',[['route_203','oreburgh_city']],[('route_203','Route 203'),('oreburgh_city','Oreburgh City'),('oreburgh_gate_b1f','B1F (come back later)')],ab=no)
    # badge 1
    P('ore','Oreburgh City','oreburgh_city',[['oreburgh_gate_1f','oreburgh_mine_b1f#2','oreburgh_city_gym']],[('oreburgh_gate_1f','Oreburgh Gate'),('oreburgh_mine_b1f#2','Oreburgh Mine'),('oreburgh_city_gym','Gym'),('mining_museum','Mining Museum (fossils)'),('oreburgh_city|route_207','Route 207')],ab=no)
    P('mine1','Oreburgh Mine B1F','oreburgh_mine_b1f',[['oreburgh_city#1','oreburgh_mine_b2f']],[('oreburgh_city#1','Oreburgh City'),('oreburgh_mine_b2f','B2F')],ab=no)
    P('mine2','Oreburgh Mine B2F','oreburgh_mine_b2f',[['oreburgh_mine_b1f','roark']],[('oreburgh_mine_b1f','B1F'),('roark','Roark')],ab=no)
    P('gym1','Oreburgh Gym','oreburgh_city_gym',[['oreburgh_city','roark']],[('oreburgh_city','Entrance'),('roark','Roark')],ab=no)
    # badge 2
    P('r204s','Route 204 (south)','route_204_south',[['route_204_south|jubilife_city','ravaged_path']],[('route_204_south|jubilife_city','Jubilife City'),('ravaged_path','Ravaged Path')],ab=no,)
    P('ravaged','Ravaged Path','ravaged_path',[['route_204_south','route_204_north']],[('route_204_south','Route 204 (south)'),('route_204_north','Route 204 (north)')],ab=no)
    P('flo','Floaroma Town and Valley Windworks','route_204_north floaroma_town route_205_south valley_windworks_outside',[['ravaged_path','floaroma_town>floaroma_meadow#2','valley_windworks_building'],['valley_windworks_building','eterna_forest']],
      [('ravaged_path','Ravaged Path'),('floaroma_town>floaroma_meadow#0','Floaroma Meadow'),('valley_windworks_building','Valley Windworks'),('eterna_forest','Eterna Forest')],ab=no)
    P('meadow','Floaroma Meadow','floaroma_meadow',[['floaroma_town#1','works_key']],[('floaroma_town#1','Floaroma Town'),('works_key','Works Key'),('floaroma_meadow_house','Honey seller’s house')],ab=no)
    P('forest','Eterna Forest','eterna_forest',[['route_205_south','route_205_north']],[('route_205_south','Route 205 (south)'),('route_205_north','Route 205 (north)'),('old_chateau','Old Chateau (needs Cut)')],ab=no)
    P('eterna','Route 205 (north) and Eterna City','route_205_north eterna_city',[['eterna_forest','eterna_city_gym','team_galactic_eterna_building_1f','route_206_cycling_road_north_gate']],[('eterna_forest','Eterna Forest'),('eterna_city_gym','Gym'),('team_galactic_eterna_building_1f','Galactic Building'),('cycle_shop','Cycle Shop'),('eterna_city_underground_man_house','Underground Man'),('route_206_cycling_road_north_gate','Cycling Road gate')],ab=no)
    P('gym2','Eterna Gym','eterna_city_gym',[],[('eterna_city','Entrance'),('gardenia','Gardenia')],ab=no)
    # badge 3
    P('r206','Cycling Road and Route 207','route_206 route_207',[['route_206_cycling_road_north_gate','route_206_cycling_road_south_gate#2'],['route_206_cycling_road_south_gate','wayward_cave_1f#0'],['route_206_cycling_road_south_gate','+bike','mt_coronet_1f_south']],
      [('route_206_cycling_road_north_gate','Eterna gate'),('route_206_cycling_road_south_gate','South gate'),('wayward_cave_1f#0','Wayward Cave hidden entrance'),('wayward_cave_1f#1','Wayward Cave main entrance'),('mt_coronet_1f_south','Mt. Coronet')],ab=no)
    P('way1','Wayward Cave 1F','wayward_cave_1f',[['route_206#0','wayward_cave_b1f#0']],[('route_206#0','Hidden entrance'),('wayward_cave_b1f#0','Down to B1F'),('route_206#1','Main entrance')],ab=('bike',))
    P('way2','Wayward Cave B1F (Gible)','wayward_cave_b1f',[],[('wayward_cave_1f#0','Up to 1F'),('wayward_cave_1f#1','Up to 1F')],ab=('bike',))
    P('cor1','Mt. Coronet 1F (south)','mt_coronet_1f_south',[['route_207','route_208']],[('route_207','Route 207'),('route_208','Route 208')],ab=no)
    P('heart','Route 208 and Hearthome City','route_208 hearthome_city',[['mt_coronet_1f_south','route_208_gate_to_hearthome_city'],['hearthome_city>route_208_gate_to_hearthome_city','hearthome_city_gym_entrance_room']],
      [('mt_coronet_1f_south','Mt. Coronet'),('hearthome_city_gym_entrance_room','Gym'),('hearthome_city_northwest_house','Bebe (Eevee)'),('contest_hall_lobby','Contest Hall'),('hearthome_city>route_209_gate_to_hearthome_city','Route 209 gate')],ab=no)
    # badge 4
    P('sol','Route 209 to Route 210','route_209 solaceon_town route_210_south',[['route_209_gate_to_hearthome_city','solaceon_town_pokecenter_1f','solaceon_ruins_room_1'],['solaceon_ruins_room_1','route_210_south|route_215']],
      [('route_209_gate_to_hearthome_city','Hearthome gate'),('route_209_lost_tower_1f','Lost Tower'),('pokemon_day_care','Day Care'),('solaceon_ruins_room_1','Solaceon Ruins'),('cafe','Café Cabin'),('route_210_south|route_215','Route 215')],ab=no)
    P('ruins1','Solaceon Ruins, first room','solaceon_ruins_room_1',[['solaceon_town','solaceon_ruins_room_2']],[('solaceon_town','Entrance'),('solaceon_ruins_room_2','Stairs to HM05')],ab=no)
    P('veil','Route 215 and Veilstone City','route_215 veilstone_city',[['route_215|route_210_south','route_215_gate_to_veilstone_city'],['veilstone_city>route_215_gate_to_veilstone_city','veilstone_city_gym'],['veilstone_city_gym','veilstone_city_galactic_warehouse']],
      [('route_215|route_210_south','Route 210'),('veilstone_city_gym','Gym'),('veilstone_store_1f','Department Store'),('game_corner','Game Corner'),('veilstone_city_galactic_warehouse','Galactic Warehouse (HM02)'),('veilstone_city>route_214_gate_to_veilstone_city','Route 214 gate')],ab=no)
    P('gym4','Veilstone Gym','veilstone_city_gym',[],[('veilstone_city','Entrance'),('maylene','Maylene')],ab=no)
    P('ware','Galactic Warehouse','veilstone_city_galactic_warehouse',[['veilstone_city','hm02']],[('veilstone_city','Entrance'),('hm02','HM02 Fly')],ab=no)
    # badge 5
    P('r214','Route 214 and Valor Lakefront','route_214 valor_lakefront',[['route_214_gate_to_veilstone_city','valor_lakefront|route_213']],[('route_214_gate_to_veilstone_city','Veilstone gate'),('ruin_maniac_cave_short','Ruin Maniac Cave'),('valor_lakefront>lake_valor','Lake Valor'),('valor_lakefront|route_213','Route 213')],ab=no)
    P('past','Route 213 and Pastoria City','route_213 pastoria_city',[['route_213|valor_lakefront','grand_lake_route_213_lobby#1'],['route_213>grand_lake_route_213_lobby#0','route_213_gate_to_pastoria_city'],['pastoria_city>route_213_gate_to_pastoria_city','pastoria_city_gym']],[('route_213|valor_lakefront','Valor Lakefront'),('grand_lake_route_213_lobby#1','Hotel lobby (walk through)'),('pastoria_city_gym','Gym'),('pastoria_city_observatory_gate_1f','Great Marsh gate'),('pastoria_city|route_212_south','Route 212')],ab=no)
    P('gym5','Pastoria Gym','pastoria_city_gym',[],[('pastoria_city','Entrance'),('wake','Crasher Wake')],ab=no)
    P('marsh','Great Marsh','great_marsh_1 great_marsh_2 great_marsh_3 great_marsh_4 great_marsh_5 great_marsh_6',[],[],seeds=('@80,120',),labels=True)
    P('r212','Route 212','route_212_south route_212_north',[['route_212_south|pastoria_city','route_212_gate_to_hearthome_city']],[('route_212_south|pastoria_city','Pastoria City'),('pokemon_mansion','Pokémon Mansion'),('route_212_gate_to_hearthome_city','Hearthome gate')],ab=no)
    # badge 6
    P('cel','Route 210 (north) and Celestic Town','route_210_north celestic_town',[['route_210_north|route_210_south','celestic_town_cave']],[('route_210_north|route_210_south','Route 210 (south)'),('celestic_town_cave','Shrine (Cyrus, HM03)'),('celestic_town_north_house','Prof. Carolina')],ab=('bike',))
    P('can','Route 218 and Canalave City','route_218 canalave_city',[['route_218_gate_to_jubilife_city','+surf','route_218_gate_to_canalave_city'],['canalave_city>route_218_gate_to_canalave_city','canalave_city_gym']],[('route_218_gate_to_jubilife_city','Jubilife gate'),('canalave_city_gym','Gym'),('canalave_library_1f','Library'),('canalave_city_harbor_inn','Harbor Inn')],ab=no)
    P('gym6','Canalave Gym','canalave_city_gym',[],[('canalave_city','Entrance')],ab=no)
    P('iron1','Iron Island','iron_island',[['riley','iron_island_1f']],[('riley','Riley (HM04)'),('iron_island_1f','Cave entrance')],ab=no)
    P('iron2','Iron Island 1F','iron_island_1f',[['iron_island','iron_island_b1f_right_room']],[('iron_island','Outside'),('iron_island_b1f_right_room','To B1F (right)'),('iron_island_b1f_left_room','To B1F (left, items)')],ab=no)
    P('iron3','Iron Island B1F (right)','iron_island_b1f_right_room',[['iron_island_1f','iron_island_b2f_left_room']],[('iron_island_1f','1F'),('iron_island_b2f_left_room','Lift to B2F (left)'),('iron_island_b2f_right_room','Lift to B2F (right, items)')],ab=no)
    P('iron4','Iron Island B2F (left)','iron_island_b2f_left_room',[['iron_island_b1f_right_room','iron_island_b3f']],[('iron_island_b1f_right_room','B1F'),('iron_island_b3f','B3F and the way out')],ab=no)
    # badge 7
    P('valor','Lake Valor (drained)','lake_valor_drained',[['valor_lakefront','valor_cavern']],[('valor_lakefront','Valor Lakefront'),('valor_cavern','Valor Cavern (Saturn)')],ab=no)
    P('verity','Lake Verity','lake_verity',[],[('verity_lakefront','Lakefront'),('verity_cavern','Verity Cavern')])
    P('r211','Route 211 (west)','route_211_west',[['route_211_west|eterna_city','mt_coronet_1f_north_room_1']],[('route_211_west|eterna_city','Eterna City'),('mt_coronet_1f_north_room_1','Mt. Coronet')],ab=no)
    P('corA','Mt. Coronet 1F (north), room 1','mt_coronet_1f_north_room_1',[['route_211_west','+surf','mt_coronet_b1f']],[('route_211_west','Route 211 (west)'),('mt_coronet_b1f','Down to B1F'),('route_211_east','Route 211 (east)')],ab=('bike','climb'))
    P('corB','Mt. Coronet B1F','mt_coronet_b1f',[['mt_coronet_1f_north_room_1','+surf','+climb','mt_coronet_1f_north_room_2']],[('mt_coronet_1f_north_room_1','From room 1'),('mt_coronet_1f_north_room_2','To room 2')],ab=('bike',))
    P('corC','Mt. Coronet 1F (north), room 2','mt_coronet_1f_north_room_2',[['mt_coronet_b1f','route_216']],[('mt_coronet_b1f','From B1F'),('route_216','Route 216')],ab=no)
    P('snow','Route 216 to Snowpoint City','route_216 route_217 acuity_lakefront snowpoint_city',[['mt_coronet_1f_north_room_2','hm08','snowpoint_city_gym']],[('mt_coronet_1f_north_room_2','Mt. Coronet'),('route_216_house','Snowbound Lodge'),('route_217_west_house','Hiker’s cabin'),('hm08','HM08 Rock Climb'),('acuity_lakefront>lake_acuity','Lake Acuity'),('snowpoint_city_gym','Gym'),('snowpoint_temple_1f','Snowpoint Temple')],ab=no)
    P('gym7','Snowpoint Gym','snowpoint_city_gym',[],[('snowpoint_city','Entrance'),('candice','Candice')],ab=no)
    P('hq1','Galactic HQ 1F','galactic_hq_1f',[],[('veilstone_city#0','Entrance'),('veilstone_city#1','Entrance'),('veilstone_city#2','Entrance')],ab=no)
    P('hq2','Galactic HQ 2F','galactic_hq_2f',[],[],ab=no)
    P('hq3','Galactic HQ 3F','galactic_hq_3f',[],[],ab=no)
    P('hq4','Galactic HQ 4F (Cyrus)','galactic_hq_4f',[],[('galactic_hq_3f','From 3F'),('galactic_hq_laboratory','Warp to the lab')],ab=no)
    P('hqb','Galactic HQ B2F (Galactic Key)','galactic_hq_b2f',[],[('galactic_key','Galactic Key'),('galactic_hq_1f','To 1F'),('galactic_hq_b1f','To B1F')],ab=no)
    P('c2','Mt. Coronet 2F','mt_coronet_2f',[['route_207','mt_coronet_2f#0'],['mt_coronet_2f#1','mt_coronet_3f#0']],[('route_207','Start: Route 207'),('mt_coronet_2f#0','Stairs to 3'),('mt_coronet_2f#1','Out here'),('mt_coronet_3f#0','To 3F'),('mt_coronet_1f_south','1F'),('mt_coronet_3f#1','3F (other side)')],ab=('surf','fall','climb','push'))
    P('c3','Mt. Coronet 3F','mt_coronet_3f',[['mt_coronet_2f#0','mt_coronet_outside_south']],[('mt_coronet_2f#0','From 2F'),('mt_coronet_outside_south','Outside'),('mt_coronet_2f#1','2F (other side)')],ab=('surf','fall','climb'))
    P('cS','Mt. Coronet mountainside (south)','mt_coronet_outside_south',[['mt_coronet_3f','mt_coronet_4f_rooms_1_and_2#0']],[('mt_coronet_3f','From 3F'),('mt_coronet_4f_rooms_1_and_2#0','To 4F, room 1'),('mt_coronet_4f_rooms_1_and_2#1','To 4F, orbs side')],ab=('surf','fall','climb','push'))
    P('c4','Mt. Coronet 4F, rooms 1 and 2','mt_coronet_4f_rooms_1_and_2',[['mt_coronet_outside_south#0','mt_coronet_outside_north']],[('mt_coronet_outside_south#0','From the mountainside'),('mt_coronet_outside_north','To the upper mountainside'),('mt_coronet_outside_south#1','Orbs side'),('adamant_orb','Adamant Orb'),('lustrous_orb','Lustrous Orb')],ab=('surf','fall','climb','push'))
    P('cN','Mt. Coronet mountainside (north)','mt_coronet_outside_north',[['mt_coronet_4f_rooms_1_and_2','mt_coronet_4f_room_3']],[('mt_coronet_4f_rooms_1_and_2','From 4F'),('mt_coronet_4f_room_3','To 4F, room 3'),('mt_coronet_1f_tunnel_room','Tunnel')],ab=('surf','fall','climb','push'))
    P('c43','Mt. Coronet 4F, room 3','mt_coronet_4f_room_3',[['mt_coronet_outside_north','mt_coronet_5f']],[('mt_coronet_outside_north','From the mountainside'),('mt_coronet_5f','To 5F')],ab=('surf','fall','climb'))
    P('c5','Mt. Coronet 5F','mt_coronet_5f',[['mt_coronet_4f_room_3','mt_coronet_6f']],[('mt_coronet_4f_room_3','From 4F'),('mt_coronet_6f','To 6F')],ab=('surf','fall','climb'))
    P('c6','Mt. Coronet 6F','mt_coronet_6f',[['mt_coronet_5f','spear_pillar']],[('mt_coronet_5f','From 5F'),('spear_pillar','Spear Pillar')],ab=('surf','fall','climb'))
    # badge 8
    P('spring','Sendoff Spring','sendoff_spring',[],[('spring_path','Spring Path'),('turnback_cave_entrance','Turnback Cave')])
    P('r222','Route 222 and Sunyshore City','route_222 sunyshore_city',[['route_222|valor_lakefront','route_222_gate_to_sunyshore_city'],['sunyshore_city>route_222_gate_to_sunyshore_city','sunyshore_city_gym_room_1']],[('route_222|valor_lakefront','Valor Lakefront'),('sunyshore_city_gym_room_1','Gym'),('vista_lighthouse','Vista Lighthouse'),('jasmine','Jasmine (HM07)'),('sunyshore_city|route_223','Route 223')],ab=no)
    P('gym8a','Sunyshore Gym, room 1','sunyshore_city_gym_room_1',[],[('sunyshore_city','Entrance'),('sunyshore_city_gym_room_2','Room 2')],ab=no)
    # league
    P('r223','Route 223 to the Pokémon League','route_223 pokemon_league',[['@855,735','+surf','+fall','pokemon_league_south_pokecenter_1f','victory_road_1f'],['victory_road_1f#4','+surf','+fall','pokemon_league_north_pokecenter_1f']],[('@855,735','Sunyshore City'),('pokemon_league_south_pokecenter_1f','South Pokémon Center'),('victory_road_1f','Victory Road'),('pokemon_league_north_pokecenter_1f','The League')],ab=no)
    # Victory Road: 1F, 2F, 1F, B1F, 1F, League. One map per leg, because 1F is crossed three times.
    P('v1','1. Victory Road 1F: entrance to 2F','victory_road_1f',[['pokemon_league#0','victory_road_2f#0']],[('pokemon_league#0','Entrance'),('victory_road_2f#0','To 2F')],ab=('surf','fall','climb'),fit=4)
    P('v2','2. Victory Road 2F: the boulders','victory_road_2f',[['victory_road_1f#0','victory_road_1f#1']],[('victory_road_1f#0','You arrive here'),('victory_road_1f#1','Back to 1F')],ab=('surf','fall','climb','push'),fit=4)
    P('v3','3. Victory Road 1F: 2F to B1F','victory_road_1f',[['victory_road_2f#1','victory_road_b1f#0']],[('victory_road_2f#1','From 2F'),('victory_road_b1f#0','To B1F')],ab=('surf','fall','climb'),fit=4)
    P('v4','4. Victory Road B1F: the waterfall','victory_road_b1f',[['victory_road_1f#0','victory_road_1f#2']],[('victory_road_1f#0','From 1F'),('victory_road_1f#2','Back to 1F'),('victory_road_1f#1','1F (Rare Candy)')],ab=('surf','fall','climb'))
    P('v5','5. Victory Road 1F: B1F to the League','victory_road_1f',[['victory_road_b1f#2','pokemon_league#1']],[('victory_road_b1f#2','From B1F'),('pokemon_league#1','Exit to the League')],ab=('surf','fall','climb'),fit=4)
    P('vr1','Victory Road 1F, whole floor','victory_road_1f',[],[('pokemon_league#0','Entrance'),('victory_road_2f#0','2F'),('victory_road_2f#1','From 2F'),('victory_road_b1f#0','B1F'),('victory_road_b1f#2','From B1F'),('pokemon_league#1','Exit to the League'),('victory_road_2f#2','2F (TM79)'),('victory_road_b1f#1','B1F (Rare Candy)'),('victory_road_1f_room_1','To Route 224 (postgame)')])
    P('vr2','Victory Road 2F, whole floor','victory_road_2f',[],[('victory_road_1f#0','1F'),('victory_road_1f#1','1F'),('victory_road_1f#2','1F')])
    P('b0','Victory Road 1F: League side to the back','victory_road_1f',[['pokemon_league#1','victory_road_1f_room_1']],[('pokemon_league#1','League side'),('victory_road_1f_room_1','To the back rooms')],ab=('surf','fall','climb'),fit=4)
    P('b1','Victory Road, back room 1','victory_road_1f_room_1',[['victory_road_1f','victory_road_1f_room_2']],[('victory_road_1f','From 1F'),('victory_road_1f_room_2','Next room')],ab=('surf','fall','climb'))
    P('b2','Victory Road, back room 2','victory_road_1f_room_2',[['victory_road_1f_room_1','victory_road_1f_room_3']],[('victory_road_1f_room_1','From room 1'),('victory_road_1f_room_3','Next room')],ab=('surf','fall','climb','push'))
    P('b3','Victory Road, back room 3','victory_road_1f_room_3',[['victory_road_1f_room_2','route_224']],[('victory_road_1f_room_2','From room 2'),('route_224','Route 224')],ab=('surf','fall','climb'))
    # post
    P('bz','Battle Zone','fight_area route_225 survival_area route_226 route_227 stark_mountain_outside route_228 route_229 resort_area',[['fight_area_pokecenter_1f','route_225_gate_to_fight_area#0'],['route_225>route_225_gate_to_fight_area','+climb','+surf','survival_area_pokecenter_1f','route_226>route_228_gate_to_route_226'],['route_228>route_228_gate_to_route_226','resort_area_pokecenter_1f']],
      [('battle_frontier_gate_to_fight_area','Battle Frontier'),('survival_area_pokecenter_1f','Survival Area'),('battleground','Battleground'),('stark_mountain_room_1','Stark Mountain'),('route_228_gate_to_route_226','Route 226/228 gate'),('villa','Villa')])
    P('st1','Stark Mountain, first room','stark_mountain_room_1',[['stark_mountain_outside','stark_mountain_room_2']],[('stark_mountain_outside','Entrance'),('stark_mountain_room_2','To the main cave')],ab=('surf','fall','climb','push'))
    P('st2','Stark Mountain, main cave','stark_mountain_room_2',[['stark_mountain_room_1','stark_mountain_room_3']],[('stark_mountain_room_1','From the first room'),('stark_mountain_room_3','Heatran’s room')],ab=('surf','fall','climb','push'))
    P('pal','Routes 219 to 221','route_219 route_220 route_221',[['route_219|sandgem_town','+surf','pal_park_lobby']],[('route_219|sandgem_town','Sandgem Town'),('pal_park_lobby','Pal Park')],ab=no)
    honey(g,C,D,P)
    # optional areas
    A=('surf','fall','climb','push','bike')
    def O(pid,t,z,legs,pins,**k):   # legs of tiles or warps; Strength boulders are pushed where the route needs it
        k.setdefault('ab',A); P(pid,t,z,legs,pins,**k)
    O('oOg','Oreburgh Gate B1F','oreburgh_gate_b1f',[['oreburgh_gate_1f','@57,12'],['oreburgh_gate_1f','@23,10'],['@23,10','@7,21'],['@7,21','@8,9']],[('oreburgh_gate_1f','Stairs from 1F'),('@57,12','TM70 Flash'),('@23,10','TM31 Brick Break'),('@7,21','Earth Plate'),('@8,9','TM01 Focus Punch')])
    O('oRp','Ravaged Path, whole cave','ravaged_path',[['route_204_south','@7,38'],['route_204_north','@17,11'],['route_204_south','@28,5']],[('route_204_south','Route 204 (south)'),('route_204_north','Route 204 (north)'),('@7,38','TM39 Rock Tomb'),('@17,11','Luck Incense'),('@28,5','TM03 Water Pulse')],ab=('surf',))
    O('oWc','Wayward Cave, main entrance','wayward_cave_1f',[['route_206#1','@44,15'],['route_206#1','@8,44']],[('route_206#1','Main entrance'),('@8,44','TM32 Double Team'),('@44,15','Escape Rope'),('route_206#0','Hidden entrance (Gible)')])
    P('oC1','Old Chateau, entrance hall','old_chateau',[['eterna_forest','old_chateau_corridor'],['eterna_forest','old_chateau_dining_area'],['eterna_forest','old_chateau_side_rooms#0']],[('eterna_forest','Entrance'),('old_chateau_dining_area','Dining room'),('old_chateau_corridor','Upstairs corridor'),('old_chateau_side_rooms#0','Side room (Old Gateau)')],ab=no)
    P('oC2','Old Chateau, dining room','old_chateau_dining_area',[],[('old_chateau','Hall'),('@5,3','Rare Candy'),('@37,6','Big Pearl')],ab=no)
    P('oC3','Old Chateau, upstairs corridor','old_chateau_corridor',[],[('old_chateau','Hall'),('old_chateau_back_west_room','Room 1'),('old_chateau_back_middle_west_room','Room 2'),('old_chateau_back_middle_room','Room 3'),('old_chateau_back_middle_east_room','Room 4'),('old_chateau_back_east_room','Room 5')],ab=no)
    for i,(a,b) in enumerate([('route_209','route_209_lost_tower_2f'),('route_209_lost_tower_1f','route_209_lost_tower_3f'),('route_209_lost_tower_2f','route_209_lost_tower_4f'),('route_209_lost_tower_3f','route_209_lost_tower_5f')],1):
        P(f'oL{i}',f'Lost Tower {i}F',f'route_209_lost_tower_{i}f',[[a,b]],[(a,'In'),(b,f'Up to {i+1}F')]+([('@6,12','TM27 Return')] if i==4 else [('@8,7','Oval Stone')] if i==2 else []),ab=no)
    O('oMc','Ruin Maniac Cave, short','ruin_maniac_cave_short',[],[('route_214','Entrance'),('@4,3','TM28 Dig')])
    O('oMl','Maniac Tunnel','maniac_tunnel',[['route_214','solaceon_ruins_maniac_tunnel_room']],[('route_214','Route 214'),('solaceon_ruins_maniac_tunnel_room','Room of ! and ?')])
    # Unown section: both walks and all seven rooms of the ruins on one map
    P('un0','Solaceon Town to the ruins','solaceon_town',[['solaceon_town_pokecenter_1f','solaceon_town_mart','solaceon_ruins_room_1']],[('solaceon_town_pokecenter_1f','Pokémon Center'),('solaceon_town_mart','Poké Mart: Dusk Balls'),('solaceon_ruins_room_1','Solaceon Ruins')],ab=no,fit=4)
    P('un2','Veilstone City to the Maniac Tunnel','veilstone_city route_214',[['veilstone_city_pokecenter_1f','veilstone_city>route_214_gate_to_veilstone_city'],['route_214>route_214_gate_to_veilstone_city','maniac_tunnel']],[('veilstone_city_pokecenter_1f','Veilstone Pokémon Center'),('veilstone_city>route_214_gate_to_veilstone_city','South gate'),('maniac_tunnel','Ruin Maniac Cave, later the Maniac Tunnel')],ab=no,fit=4)
    D['un1']=ruins(g)
    P('gm0','Pastoria City: the marsh and Route 212','pastoria_city route_212_south',[['pastoria_city_pokecenter_1f','pastoria_city_observatory_gate_1f'],['pastoria_city_pokecenter_1f','@553,855']],[('pastoria_city_pokecenter_1f','Pokémon Center'),('pastoria_city_observatory_gate_1f','Great Marsh gate and lookout'),('@553,855','First grass on Route 212: Croagunk')],ab=no,fit=4)
    D.update(marsh(g,C))
    O('oFo','Fuego Ironworks, outside','floaroma_town route_205_south valley_windworks_outside fuego_ironworks_outside',[['floaroma_town_pokecenter_1f','fuego_ironworks_building']],[('floaroma_town_pokecenter_1f','Floaroma Pokémon Center'),('fuego_ironworks_building','Fuego Ironworks')],ab=('surf',))
    O('oFi','Fuego Ironworks, inside','fuego_ironworks_building',[],[('fuego_ironworks_outside','Entrance'),('@21,21','TM35 Flamethrower'),('@51,6','Fire Stone'),('@46,20','Rock Incense')])
    O('oI1','Iron Island B1F (left)','iron_island_b1f_left_room',[['iron_island_1f','@5,6']],[('iron_island_1f','From 1F'),('@5,6','Protector')])
    O('oI2','Iron Island B2F (right)','iron_island_b2f_right_room',[['iron_island_b1f_right_room','@7,17']],[('iron_island_b1f_right_room','Lift from B1F'),('@7,17','TM23 Iron Tail')])
    for f,a,b,n in [('b1f','snowpoint_temple_1f','snowpoint_temple_b2f','B1F'),('b2f','snowpoint_temple_b1f','snowpoint_temple_b3f','B2F'),('b3f','snowpoint_temple_b2f','snowpoint_temple_b4f','B3F'),('b4f','snowpoint_temple_b3f','snowpoint_temple_b5f','B4F')]:
        P('oS'+f[1],'Snowpoint Temple '+n,'snowpoint_temple_'+f,[slide(g,C,'snowpoint_temple_'+f,a,b)],[(a,'You arrive here'),(b,'Down')],ab=no)
    P('oS5','Snowpoint Temple B5F','snowpoint_temple_b5f',[slide(g,C,'snowpoint_temple_b5f','snowpoint_temple_b4f','regigigas')],[('snowpoint_temple_b4f','You arrive here'),('regigigas','Regigigas')],ab=no)
    O('oOr','Mt. Coronet 4F: the orbs','mt_coronet_4f_rooms_1_and_2',[['mt_coronet_outside_south#1','mt_coronet_4f_rooms_1_and_2#0'],['mt_coronet_4f_rooms_1_and_2#1','@57,2'],['@57,2','@61,2']],[('mt_coronet_outside_south#1','From the mountainside'),('mt_coronet_4f_rooms_1_and_2#0','Warp'),('mt_coronet_4f_rooms_1_and_2#1','Warp'),('@57,2','Adamant Orb'),('@61,2','Lustrous Orb')])
    P('oSe','Sendoff Spring','sendoff_spring',[['spring_path','turnback_cave_entrance']],[('spring_path','Spring Path'),('turnback_cave_entrance','Turnback Cave')],ab=('surf','fall','climb'))
    return D,C.err
def slide(g,C,z,a,b):
    """Ice: once you step on it you slide until a wall stops you or the ice ends. Returns the stops, so every leg is a straight line."""
    S=g.space(g.space_id(z)); p,q=C.anchor([z],a,None,S),C.anchor([z],b,None,S); solid={(m[1],m[2]) for m in g.marks(z) if m[0] in 'ro'}
    free=lambda X,Y:0<=X<S.W and 0<=Y<S.H and ((X,Y)==q or S.g[Y][X] in '.sbniD' and (X,Y) not in solid)
    pr={p:None}; Q=[p]
    for u in Q:
        for dx,dy in OPP:
            x,y=u[0]+dx,u[1]+dy
            if not free(x,y): continue
            while S.g[y][x]=='i' and (x,y)!=q and free(x+dx,y+dy): x,y=x+dx,y+dy
            if (x,y) not in pr: pr[(x,y)]=u; Q.append((x,y))
    if q not in pr: raise ValueError(f'no way over the ice in {z}')
    r=[q]
    while pr[r[-1]]: r.append(pr[r[-1]])
    r=r[::-1]; return [f'@{x},{y}' for x,y in r]
# ---------- Honey Trees ----------
# The tile below each tree, in route order: (game's tree number, place, x, y). Tree numbers: sHoneyTreeMapHeaderIDs in
# pokeplatinum's honey_tree.c; positions: the honey_tree prop in the map files.
TREES=[(20,'Floaroma Meadow',37,46),(0,'Route 205 (south)',213,653),(17,'Valley Windworks',246,658),(18,'Outside Eterna Forest',222,559),(19,'Fuego Ironworks',186,597),
(1,'Route 205 (north)',283,525),(3,'Route 207',311,710),(2,'Route 206',310,649),(14,'Route 218',86,754),(15,'Route 221',275,912),(4,'Route 208',433,732),(9,'Route 212 (north)',450,749),
(10,'Route 212 (south)',536,846),(11,'Route 213',647,826),(12,'Route 214',725,723),(16,'Route 222',826,781),(5,'Route 209',552,710),(6,'Route 210 (south)',570,610),(13,'Route 215',591,581),(7,'Route 210 (north)',570,529),(8,'Route 211 (east)',434,531)]
def honey(g,C,D,P):
    at=lambda n:f'@{TREES[n-1][2]},{TREES[n-1][3]}'
    def H(pid,t,zones,route,trees,start,ab=(),extra=()):
        P(pid,t,zones,route,[(start,'Start here','S')]+[(at(n),f'Honey Tree: {TREES[n-1][1]}',n) for n in trees]+[(a,x,'•') for a,x in extra],ab=ab)
    H('h1','Floaroma Meadow','floaroma_meadow',[['floaroma_town#2',at(1)]],[1],'floaroma_town#2',extra=[('floaroma_meadow_house','Honey seller’s house')])
    H('h2','Floaroma, Windworks and Fuego Ironworks','floaroma_town route_205_south valley_windworks_outside eterna_forest_outside fuego_ironworks_outside',[['floaroma_town_pokecenter_1f',at(2),at(3),at(4),'+surf',at(5)]],[2,3,4,5],'floaroma_town_pokecenter_1f')
    H('h3','Eterna City to Route 205 (north)','route_205_north eterna_city',[['eterna_city_pokecenter_1f',at(6)]],[6],'eterna_city_pokecenter_1f')
    H('h4','Oreburgh City to Routes 207 and 206','oreburgh_city route_207 route_206',[['oreburgh_city_pokecenter_1f','+bike',at(7),at(8)]],[7,8],'oreburgh_city_pokecenter_1f')
    H('h5','Canalave City to Route 218','canalave_city route_218',[['canalave_city_pokecenter_1f','canalave_city>route_218_gate_to_canalave_city'],['route_218>route_218_gate_to_canalave_city',at(9)]],[9],'canalave_city_pokecenter_1f')
    H('h6','Sandgem Town to Route 221','sandgem_town route_219 route_220 route_221',[['sandgem_town_pokecenter_1f','+surf',at(10)]],[10],'sandgem_town_pokecenter_1f')
    H('h7','Hearthome City to Routes 208 and 212','route_208 hearthome_city route_212_north',[['hearthome_city_pokecenter_1f','hearthome_city>route_208_gate_to_hearthome_city'],['route_208>route_208_gate_to_hearthome_city',at(11)],['hearthome_city>route_208_gate_to_hearthome_city','hearthome_city>route_212_gate_to_hearthome_city'],['route_212_north>route_212_gate_to_hearthome_city',at(12)]],[11,12],'hearthome_city_pokecenter_1f')
    H('h8','Pastoria City to Routes 212 and 213','route_212_south pastoria_city route_213',[['pastoria_city_pokecenter_1f',at(13)],['pastoria_city_pokecenter_1f','pastoria_city>route_213_gate_to_pastoria_city'],['route_213>route_213_gate_to_pastoria_city',at(14)]],[13,14],'pastoria_city_pokecenter_1f')
    H('h9','Veilstone City to Route 214','veilstone_city route_214',[['veilstone_city_pokecenter_1f','veilstone_city>route_214_gate_to_veilstone_city'],['route_214>route_214_gate_to_veilstone_city',at(15)]],[15],'veilstone_city_pokecenter_1f')
    H('h10','Sunyshore City to Route 222','sunyshore_city route_222',[['sunyshore_city_pokecenter_1f','sunyshore_city>route_222_gate_to_sunyshore_city'],['route_222>route_222_gate_to_sunyshore_city',at(16)]],[16],'sunyshore_city_pokecenter_1f')
    H('h11','Solaceon Town to Route 211','route_209 solaceon_town route_210_south route_215 route_210_north celestic_town route_211_east',[['solaceon_town_pokecenter_1f',at(17),at(18),at(19),at(20),at(21)]],[17,18,19,20,21],'solaceon_town_pokecenter_1f')
    # Whole region, one square per 4 steps
    S=g.space('TownsAndRoutes'); K=4; x0,y0,x1,y1=56,480,880,928; rows=[]
    near=flood(S,[(a,b) for _,_,a,b in TREES[1:]]+[(w[1],w[2]) for z in g.zones() if g.hdr(z)['mapGroup']=='TownsAndRoutes' for w in g.warps(z)])
    for y in range(y0,y1,K):
        r=''
        for x in range(x0,x1,K):
            c={}
            for X in range(x,x+K):
                for Y in range(y,y+K):
                    q=S.g[Y][X] if (X,Y) in near or S.g[Y][X]=='B' else '#'
                    q='.' if q in 'Dv^<>CS' else 'w' if q=='F' else q; c[q]=c.get(q,0)+(1 if q!='#' else .3)
            r+=max(c,key=c.get)
        rows.append(r)
    towns=[t for t in 'jubilife_city oreburgh_city floaroma_town eterna_city hearthome_city solaceon_town veilstone_city pastoria_city celestic_town canalave_city sandgem_town sunyshore_city'.split()]
    lab=[]
    for t in towns:
        w=next(w for w in g.warps(t) if w[0]==t+'_pokecenter_1f'); lab.append([(w[1]-x0)//K,(w[2]-y0)//K+3,title(t).split(' ')[0]])
    pos=[(180,650)]+[(a,b) for _,_,a,b in TREES[1:]]
    D['h0']=dict(id='h0',t='All 21 Honey Trees in Sinnoh',w=len(rows[0]),h=len(rows),g=rle(''.join(rows)),m=[],r=[],l=lab,p=[[(a-x0)//K,(b-y0)//K,TREES[i][1],i+1] for i,(a,b) in enumerate(pos)])
