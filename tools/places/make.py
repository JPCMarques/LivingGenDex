#!/usr/bin/env python3
"""Wild Pokémon by place for the Places tab: places-gen{N}.js. Usage: python3 tools/places/make.py <PokeAPI csv folder> [-v]
PKHEX = a PKHeX checkout (Legends: Arceus, Scarlet and Violet, which PokeAPI lacks); TRAVEL_OUT = where maps.py left its files."""
import sys,os,re,json,csv,collections
H=os.path.dirname(os.path.abspath(__file__)); ROOT=H+'/../..'; B=sys.argv[1].rstrip('/')+'/'; OUTD=os.environ.get('TRAVEL_OUT','.')+'/'; V='-v' in sys.argv
R=lambda f:list(csv.DictReader(open(B+f+'.csv',encoding='utf8'))); C=collections.defaultdict
sq=lambda s:re.sub(r'[^a-z0-9]','',s.lower().replace('é','e'))
VID={r['identifier']:r['id'] for r in R('versions')}; SLOT={r['id']:r for r in R('encounter_slots')}; ME={r['id']:r['identifier'] for r in R('encounter_methods')}
LOC={r['id']:r['identifier'] for r in R('locations')}; LN={r['location_id']:r['name'] for r in R('location_names') if r['local_language_id']=='9'}; AREA={r['id']:r for r in R('location_areas')}
AN={r['location_area_id']:r['name'] for r in R('location_area_prose') if r['local_language_id']=='9'}
CV={r['id']:r['identifier'] for r in R('encounter_condition_values')}; COND=C(list)
for r in R('encounter_condition_value_map'): COND[r['encounter_id']].append(CV[r['encounter_condition_value_id']])
PK={r['id']:r for r in R('pokemon')}; SP={r['id']:r for r in R('pokemon_species')}; SN={r['pokemon_species_id']:r['name'] for r in R('pokemon_species_names') if r['local_language_id']=='9'}
HP={r['pokemon_id']:int(r['base_stat']) for r in R('pokemon_stats') if r['stat_id']=='1'}; TY=C(list)
for r in sorted(R('pokemon_types'),key=lambda r:int(r['slot'])): TY[r['pokemon_id']].append(int(r['type_id']))
PT=C(dict)
for r in R('pokemon_types_past'): PT[r['pokemon_id']].setdefault(int(r['generation_id']),[]).append(int(r['type_id']))
types=lambda p,g:next((PT[p][k] for k in sorted(PT[p]) if k>=g),TY[p])
REGF={'alola':'Alolan','galar':'Galarian','hisui':'Hisuian','paldea':'Paldean'}
def show(p):
    s=PK[p]['species_id']; i=PK[p]['identifier']; b=SP[s]['identifier']; n=SN[s]
    if PK[p]['is_default']=='1' or i==b: return n
    f=i[len(b)+1:].replace('gmax','Gigantamax'); k=f.split('-')[0]
    return (REGF[k]+' '+n+(' ('+f[len(k)+1:].replace('-',' ')+')' if '-' in f and f.split('-',1)[1] not in('standard',) else '')) if k in REGF else n+' ('+f.replace('-',' ')+')'
GAMES={3:[('Emerald',['emerald'],'emerald'),('Ruby',['ruby'],'emerald'),('Sapphire',['sapphire'],'emerald'),('FireRed',['firered'],'firered')],
 4:[('Platinum',['platinum'],'platinum'),('Diamond',['diamond'],'platinum'),('Pearl',['pearl'],'platinum')],
 5:[('Black 2',['black-2'],'black2'),('White 2',['white-2'],'black2'),('Black',['black'],'black2'),('White',['white'],'black2')],
 6:[('X',['x'],0),('Y',['y'],0)],7:[('Ultra Sun',['ultra-sun'],0),('Ultra Moon',['ultra-moon'],0)],
 8:[('Sword',['sword','the-isle-of-armor-sword','the-crown-tundra-sword'],0),('Shield',['shield','the-isle-of-armor-shield','the-crown-tundra-shield'],0),('Legends: Arceus','la',0)],9:[('Scarlet, Violet','sv',0)]}
MN={'walk':'Walking','surf':'Surfing','old-rod':'Old Rod','good-rod':'Good Rod','super-rod':'Super Rod','rock-smash':'Rock Smash','static':'Waiting there','gift':'Gift','gift-egg':'Gift Egg','npc-trade':'Trade in the game','roaming-grass':'Roaming, in the grass','roaming-water':'Roaming, on the water',
 'honey-tree':'Honey Tree','grass-spots':'Rustling grass','dark-grass':'Dark grass','cave-spots':'Dust clouds','surf-spots':'Rippling water, surfing','super-rod-spots':'Rippling water, Super Rod','bridge-spots':'Flying shadows','hidden-grotto':'Hidden Grotto',
 'horde':'Hordes','yellow-flowers':'Yellow flowers','red-flowers':'Red flowers','purple-flowers':'Purple flowers','rough-terrain':'Rough ground','berry-trees':'Berry trees','bubbling-spots':'Bubbling water, rod','sos':'Called for help (SOS)','sos-from-bubbling-spot':'Called for help, bubbling water','island-scan':'Island Scan',
 'overworld':'Hidden in the grass','wanderer':'Walking around','overworld-water':'In the water','wanderer-water':'Swimming around','overworld-flying':'Flying around','max-raid':'Max Raid dens','devon-scope':'Kecleon, with the Devon Scope','feebas-tile-fishing':'Fishing on its secret tiles','wailmer-pail':'Sudowoodo, with the Wailmer Pail','pokeflute':'Snorlax, with the Poké Flute','seaweed':'Seaweed underwater'}
NOPCT={'static','gift','gift-egg','npc-trade','roaming-grass','roaming-water','max-raid','island-scan','devon-scope','feebas-tile-fishing','wailmer-pail','pokeflute'}
ORDER=list(MN)
DEF=re.compile(r'(swarm-no|radar-off|slot2-none|radio-off|item-none|other-none|story-progress-none|great-marsh-daily-slot-none|time-minute.*|bug-catching-contest-no|max-den-rarity-.*|starter-.*|backlot-not-mentioned|weather-normal-x)$')
AX=re.compile(r'(time-(morning|day|night)|season-\w+|weather-[\w-]+|honey-tree-group-\w|headbutt.*)$')
AXN={'time-morning':'morning','time-day':'day','time-night':'night','honey-tree-group-a':'common group','honey-tree-group-b':'rarer group','honey-tree-group-c':'Munchlax trees','weather-normal':'clear','weather-overcast':'cloudy','weather-raining':'rain','weather-thunderstorm':'thunderstorm','weather-snowing':'snow','weather-snowstorm':'snowstorm','weather-sandstorm':'sandstorm','weather-intense-sun':'strong sun','weather-fog':'fog'}
AXSET={'time':['time-morning','time-day','time-night'],'season':['season-spring','season-summer','season-autumn','season-winter'],'weather':['weather-'+w for w in('normal','overcast','raining','thunderstorm','snowing','snowstorm','sandstorm','intense-sun','fog')],'honey':['honey-tree-group-a','honey-tree-group-b','honey-tree-group-c']}
def lab(c):
    if c=='swarm-yes': return 'mass outbreak'
    if c=='radar-on': return 'Poké Radar'
    if c.startswith('slot2-'): return 'with '+{'firered':'FireRed','leafgreen':'LeafGreen'}.get(c[6:],c[6:].title())+' in the DS'
    if c=='story-progress-national-dex': return 'with the National Dex'
    if c=='story-progress-before-national-dex': return 'before the National Dex'
    if c.startswith('great-marsh-daily'): return 'on its day'
    if c in('story-progress-hall-of-fame','story-progress-beat-elite-four-round-two'): return 'after the League'
    if c=='story-progress-before-hall-of-fame': return 'before the League'
    if c.startswith('max-den-rating'): return c.split('-')[3]+'★'
    if c.startswith('weekday-'): return c[8:].title()+'s'
    if c.startswith('trade-'): return 'for '+c[6:].replace('-',' ').title()
    if c.startswith('coins-'): return c[6:]+' coins'
    if c.startswith('friend-safari'): return 'Friend Safari'
    if c.startswith('berry-tree-type'): return c[16:]+' tree'
    if c.startswith('item-'): return 'with the '+c[5:].replace('-',' ').title()
    return re.sub('^(story-progress|other)-','',c).replace('-',' ')
YS=json.loads(re.search(r'YIELDS=(\{.*\});',open(ROOT+'/yields.js').read())[1])
GR=re.search(r'GENDER_RATE = "([^"]+)"',open(ROOT+'/app.js').read())[1]
def ident(l): return re.sub(r'^(hoenn|sinnoh|unova|kalos|kanto|johto|alola|galar)-','',l)
def placename(l,g):
    n=LN.get(l) or ident(LOC[l]).replace('-',' ').title(); n=re.sub(r'^Pokemon','Pokémon',n); return n.replace('Mt Coronet','Mt. Coronet')
FIX={'1Fsmall room':'1F small room','1fsmall room':'1F small room','backsmall room':'back, small room','neacro bike':'north-east (Acro Bike)','nwmach bike':'north-west (Mach Bike)','se':'south-east','sw':'south-west','26 plus different unown caught':'with 26 Unown forms seen','0 9 different unown caught':'With 0 to 9 Unown forms seen','10 25 different unown caught':'With 10 to 25 Unown forms seen','pwt entrance':'PWT entrance','1 east':'east (Area 1)','2 north':'north (Area 2)','3 west':'west (Area 3)','middle':'middle'}
def areaname(a,g):
    i=re.sub(r'^unknown-area-\d+$','',AREA[a]['identifier'] or ''); n=re.sub(r'\b(b?\d+)(f|r)\b',lambda m:(m[1]+m[2]).upper(),i.replace('-',' ')); n=re.sub(r'\b(area|unknown area)\b','',n).strip() if i not in('area','unknown-area') else ''
    n='Part '+n if n.isdigit() else n
    n=FIX.get(n,n); n=re.sub(r'towards (.+)',lambda m:'towards '+m[1].title(),n).replace('pokemon','Pokémon'); n=re.sub(r"\b(steven|leon|totem|zygarde|trainer)s\b",lambda m:m[1]+"'s",n).replace('hauoli',"Hau'oli").replace('hidden grotto','Hidden Grotto')
    return n[:1].upper()+n[1:]
ENC=C(list)
for r in R('encounters'): ENC[r['version_id']].append(r)
AB={'walk':'land','surf':'wate','old-rod':'fish','good-rod':'fish','super-rod':'fish','rock-smash':'rock','dark-grass':'land','grass-spots':'land','cave-spots':'land','bridge-spots':'land','surf-spots':'wate','super-rod-spots':'fish'}
stop=set('the of city town route area sea and to f'.split())
tok=lambda s:set(re.findall(r'[a-z]+|\d+',re.sub(r'\bmt\b','mount',s.lower().replace('é','e').replace("'",'').replace('.',' ').replace('_',' ').replace('-',' '))))
SAME={'rocky-mountain-room':['rock_peak_chamber'],'glacier-room':['iceberg_chamber'],'iron-room':['iron_chamber'],'underground-ruins':['underground_ruins','underground_ruins_2','underground_ruins_3'],'nature-sanctuary':['nature_preserve'],'ss-anne':['ssanne_exterior'],'three-isle-port':['three_island_port'],'five-isle-meadow':['five_island_meadow'],'viapos-chamber':['seven_island_tanoby_ruins_viapois_chamber']}   # places the maps call something else
STILL={'emerald':{'terra-cave':['TERRA_CAVE_ENTRANCE','TERRA_CAVE_END'],'marine-cave':['MARINE_CAVE_ENTRANCE','MARINE_CAVE_END'],'navel-rock':['NAVEL_ROCK_TOP','NAVEL_ROCK_BOTTOM'],'birth-island':['BIRTH_ISLAND_EXTERIOR'],'faraway-island':['FARAWAY_ISLAND_INTERIOR'],'desert-ruins':['DESERT_RUINS'],'island-cave':['ISLAND_CAVE'],'ancient-tomb':['ANCIENT_TOMB'],'southern-island':['SOUTHERN_ISLAND_INTERIOR'],'team-aqua-hideout':['AQUA_HIDEOUT_B1F'],'battle-frontier':['BATTLE_FRONTIER_OUTSIDE_EAST','BATTLE_FRONTIER_OUTSIDE_WEST']},
 'firered':{'navel-rock':['NAVEL_ROCK_SUMMIT','NAVEL_ROCK_BASE'],'birth-island':['BIRTH_ISLAND_EXTERIOR']},'platinum':{'spear-pillar':['spear_pillar'],'newmoon-island':['newmoon_island_forest','newmoon_island'],'flower-paradise':['flower_paradise'],'hall-of-origin':['hall_of_origin'],'floaroma-meadow':['floaroma_meadow'],'distortion-world':['distortion_world_giratina_room']},'black2':{}}
def link(maps,vid,g):
    """map key -> PokeAPI area, by the same wild Pokémon first and the name second"""
    sig=C(set); hits={}
    for r in ENC[vid]:
        m=AB.get(ME[SLOT[r['encounter_slot_id']]['encounter_method_id']])
        if m: sig[r['location_area_id']].add((m,sq(SP[PK[r['pokemon_id']]['species_id']]['identifier'])))
    for z,v in maps.items():
        s={tuple(q.split('|')) for q in v['s']}
        if not s: continue
        z2=re.sub(r'^route_209_(?=lost)','',z.lower()); t=tok(z2+' '+v['t'])-({'route'} if z2!=z.lower() else set()); best=None
        for a,q in sig.items():
            l=ident(LOC[AREA[a]['location_id']]); L_=tok(re.sub(r'(victory-road)-2$',r'\1',l))-{'the','of','and','s','sea'}
            if l in SAME: ok_=z.lower() in SAME[l]
            else: ok_=L_<=t
            if not ok_: continue
            j=len(s&q)/len(s); j2=len(s&q)/len(s|q); n=tok(re.sub(r'(towards|unknown).*','',AREA[a]['identifier'] or '')); nm=len(n&t)/len(n) if n else .5; sc=j+j2+nm
            if best is None or sc>best[0]: best=(sc,a,j,nm)
        if best: hits[z]=best
        if V and (not best or best[2]<.8): print('   ?',z,'->',best and (LOC[AREA[best[1]]['location_id']],AREA[best[1]]['identifier'],[round(best[i],2) for i in(0,2,3)]))
    return {z:b[1] for z,b in hits.items() if b[2]>=.35}
def pkl(f):
    b=open(f"{os.environ['PKHEX']}/PKHeX.Core/Resources/legality/wild/{f}",'rb').read(); n=int.from_bytes(b[2:4],'little'); o=[int.from_bytes(b[4+4*i:8+4*i],'little') for i in range(n+1)]; return [b[o[i]:o[i+1]] for i in range(n)]
names=lambda f:open(f"{os.environ['PKHEX']}/PKHeX.Core/Resources/text/locations/{f}",encoding='utf-8-sig').read().split('\n')
BYS=C(list)
for r in PK.values(): BYS[r['species_id']].append(r['id'])
def main(g):
    mon=[]; ix={}; games=[]; MAPS=[]; mi={}; meth=[]; 
    def M(p):
        if p not in ix:
            s=PK[p]['species_id']; y=YS.get(str(g),{}).get(s) if show(p)==SN[s] else None; y=y or YS['all'].get(s+'|'+PK[p]['identifier']) or YS.get(str(g),{}).get(s) or YS['all'][s]; e,c=y.split(',')
            ix[p]=len(mon); mon.append([int(p),int(s),show(p),types(p,g),HP[p],int(c),e,GR[int(s)-1:int(s)]])
        return ix[p]
    def T(m):
        n=MN[m]
        if n not in meth: meth.append(n)
        return meth.index(n)
    def usemap(k,m):
        if k not in mi: mi[k]=len(MAPS); MAPS.append(m)
        return mi[k]
    allmaps={}
    for name,vs,mk in GAMES[g]:
        L=[]
        if vs in('la','sv'):
            D=C(lambda:C(lambda:[99,0,0])); 
            if vs=='la':
                N=names('gen8a/text_la_00000_en.txt')
                for d in pkl('Gen8/encounter_la.pkl'):
                    k=d[0]; al=k+1+((k+1)&1); typ,ct=d[al],d[al+1]
                    for i in range(ct):
                        e=d[al+2+8*i:al+10+8*i]; q=BYS[str(e[0]|e[1]<<8)]; h=[x for x in q if 'hisui' in PK[x]['identifier']]; p=(h or q)[0] if e[2]==0 or len(q)==1 else (q[e[2]:e[2]+1] or q)[0]
                        for l in d[1:1+k]: w=D[N[l]][p]; w[0]=min(w[0],e[4]); w[1]=max(w[1],e[5]); w[2]|=1
            else:
                N=names('gen9/text_sv_00000_en.txt')
                for d in pkl('Gen9/encounter_wild_paldea.pkl')+(pkl('Gen9/encounter_wild_kitakami.pkl') if os.path.exists(os.environ['PKHEX']+'/PKHeX.Core/Resources/legality/wild/Gen9/encounter_wild_kitakami.pkl') else [])+(pkl('Gen9/encounter_wild_blueberry.pkl') if os.path.exists(os.environ['PKHEX']+'/PKHeX.Core/Resources/legality/wild/Gen9/encounter_wild_blueberry.pkl') else []):
                    for i in range(4,len(d)-7,8):
                        q=BYS[str(d[i]|d[i+1]<<8)]; f=d[i+2]; p=q[f] if f<len(q) and len(q)>1 else q[0]; w=D[N[d[0]]][p]; w[0]=min(w[0],d[i+4]); w[1]=max(w[1],d[i+5])
            for pl,v in D.items():
                if pl.strip(): L.append([pl,[['',[],[[0,[[M(p),0,w[0],max(w[0],w[1])] for p,w in sorted(v.items(),key=lambda t:int(PK[t[0]]['species_id']))]]]]]])
            if 'Seen in the wild' not in meth: meth.insert(0,'Seen in the wild') if not meth else meth.append('Seen in the wild')
            for l in L: l[1][0][2][0][0]=meth.index('Seen in the wild')
        else:
            lk=C(list)
            if mk:
                f=OUTD+f'pl-{mk}.json'; allm=json.load(open(f,encoding='utf8'))
                src={'emerald':'emerald','firered':'firered','platinum':'platinum','black2':'black-2'}[mk]
                if mk not in allmaps: 
                    if V: print(mk)
                    allmaps[mk]=link(allm,VID[src],g)
                for z,a in allmaps[mk].items(): lk[a].append(z)
            DEN={}; D=C(lambda:C(lambda:C(lambda:C(list))))   # location > area > method > pokemon -> [(conds,rarity,lo,hi)]
            for v in vs:
                for r in ENC[VID[v]]:
                    m=ME[SLOT[r['encounter_slot_id']]['encounter_method_id']]
                    if m not in MN: continue
                    a=r['location_area_id']; a=DEN.setdefault(AREA[a]['location_id'],a) if m=='max-raid' else a; c=sorted(x for x in COND[r['id']] if not DEF.match(x))
                    if any(x in('other-virtual-console',) or 'event' in x for x in c): continue
                    D[AREA[a]['location_id']][a][m][r['pokemon_id']].append((c,int(SLOT[r['encounter_slot_id']]['rarity'] or 0),int(r['min_level']),int(r['max_level'])))
            for l,As in D.items():
                As_=[]
                for a,Ms in As.items():
                    out=[]
                    for m in sorted(Ms,key=ORDER.index):
                        rows=[]
                        WX={x for q in Ms[m].values() for c,*_ in q for x in c}; axes=[k for k,s in AXSET.items() if any(x in s for q in Ms[m].values() for c,*_ in q for x in c)]
                        for p,q in Ms[m].items():
                            G=C(list)
                            for c,w,lo,hi in q: G[tuple(x for x in c if not AX.match(x))].append((c,w,lo,hi))
                            stars=sorted({k[0] for k in G if len(k)==1 and k[0].startswith('max-den-rating')})
                            if m=='max-raid':
                                al=[x for v_ in G.values() for x in v_]; st=sorted({int(re.search(r'rating-(\d)',y)[1]) for x in al for y in x[0] if 'rating' in y}); rows.append([M(p),0,min(x[2] for x in al),max(x[3] for x in al),(f'{st[0]}★' if st[0]==st[-1] else f'{st[0]} to {st[-1]}★') if st else '']); continue
                            if len(stars)==0 and m in('honey-tree',): pass
                            for k,v_ in sorted(G.items(),key=lambda t:len(t[0])):
                                lo,hi=min(x[2] for x in v_),max(x[3] for x in v_); txt=', '.join(dict.fromkeys(lab(x) for x in k)); pct=0
                                if m not in NOPCT:
                                    ax=axes[0] if axes else None
                                    if ax:
                                        t={s:sum(w for c,w,*_ in v_ if s in c or not any(x in AXSET[ax] for x in c)) for s in AXSET[ax]}
                                        if ax=='weather': t={s:x for s,x in t.items() if s in WX}
                                        vals=set(t.values())
                                        if len(vals)==1: pct=min(100,vals.pop())
                                        else: pct=[[AXN.get(s,s.split('-')[-1]),min(100,x)] for s,x in t.items() if x]
                                    else: pct=min(100,sum(w for _,w,*_ in v_))
                                    if k and any(x.startswith('great-marsh') for x in k): pct=max(w for _,w,*_ in v_)*1; pct=min(100,sum(w for c,w,*_ in v_ if c==v_[0][0]))
                                if isinstance(pct,list):   # same value: "morning, day 20"
                                    o=[]
                                    for n,x in pct:
                                        if o and o[-1][1]==x: o[-1][0]+=', '+n
                                        else: o.append([n,x])
                                    pct=o
                                rows.append([M(p),pct,lo,hi]+([txt] if txt else []))
                        own={r[0] for r in rows if len(r)<5}; sl=C(list); keep=[]   # a game in the DS's second slot matters only for Pokémon that aren't here otherwise
                        for r_ in rows:
                            if len(r_)>4 and r_[4].endswith('in the DS'):
                                if r_[0] not in own: sl[r_[0]].append(r_)
                            else: keep.append(r_)
                        rows=keep+[[p_,max(q_[1] if isinstance(q_[1],int) else max(x for _,x in q_[1]) for q_ in v_),min(q_[2] for q_ in v_),max(q_[3] for q_ in v_),'with '+' or '.join(q_[4][5:-10] for q_ in v_)+' in the DS'] for p_,v_ in sl.items()]
                        top=lambda r:-(max(x for _,x in r[1]) if isinstance(r[1],list) else r[1]); rows.sort(key=lambda r:(len(r)>4 and m!='max-raid',top(r),r[2])); out.append([T(m),rows])
                    mp=[usemap(mk+z,allm[z]['m']) for z in sorted(lk.get(a,[]))] if mk else []
                    As_.append(['Max Raid dens' if set(Ms)=={'max-raid'} else areaname(a,g),mp,out])
                As_.sort(key=lambda x:[int(t) if t.isdigit() else t for t in re.split(r'(\d+)',x[0])] if x[0] else [''])if all(isinstance(x[0],str) for x in As_) else 0
                nm=placename(l,g); dup=collections.Counter(x[0] for x in As_); k_=C(int)
                for x in As_:
                    if dup[x[0]]>1: k_[x[0]]+=1; x[0]=(x[0]+' ' if x[0] else 'Part ')+str(k_[x[0]])
                if mk and not any(x[1] for x in As_):   # nothing wild in the grass or water: a town's own map
                    t=sq(nm); st=[z for z in STILL[mk].get(ident(LOC[l]),[]) if z in allm]; As_[0][1]=[usemap(mk+z,allm[z]['m']) for z in st]
                    z=None if st else next((z for z in allm if sq(z)==t or sq(allm[z]['t'])==t),None)
                    if z: As_[0][1]=[usemap(mk+z,allm[z]['m'])]
                    elif V and not st and name in('Emerald','FireRed','Platinum','Black 2'): print('   no map:',nm)
                L.append([nm,As_])
        nk=lambda s:[(0,int(t),'') if t.isdigit() else (1,0,t) for t in re.split(r'(\d+)',s.replace('Sea ','')) if t]
        L.sort(key=lambda l:nk(l[0])); games.append([name,L]); print(name,len(L),'places',sum(1 for l in L if any(a[1] for a in l[1])),'with a map')
    js='// Generated by tools/places/make.py, do not edit. Format: tools/places/README.md\nwindow.PLACES=window.PLACES||{};window.PLACES[%d]='%g+json.dumps(dict(meth=meth,mon=mon,games=games),ensure_ascii=False,separators=(',',':'))+';\n'
    open(f'{ROOT}/places-gen{g}.js','w',encoding='utf8').write(js); print(g,len(js)//1024,'KB',len(mon),'Pokémon',len(MAPS),'maps')
    if MAPS:
        jm='// Generated by tools/places/make.py, do not edit.\nwindow.PLACEMAPS=window.PLACEMAPS||{};window.PLACEMAPS[%d]='%g+json.dumps(MAPS,ensure_ascii=False,separators=(',',':'))+';\n'
        open(f'{ROOT}/places-maps-gen{g}.js','w',encoding='utf8').write(jm); print('   maps',len(jm)//1024,'KB')
for g in range(3,10): main(g)
