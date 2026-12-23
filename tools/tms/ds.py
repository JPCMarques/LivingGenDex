# Platinum and Black 2: run inside routes.py
import fly,core
os.environ.setdefault('X',''); _av=sys.argv; sys.argv=['x',g]; import make as MK; sys.argv=_av
G4=fly.G45(int(g)); INFO={}; AB=fly.AB; PL=g=='4'; AVOID=fix.AVOID.get(GAME,set())
def get(z):
    k=G4.key(z)
    if k not in INFO:
        S=G4.space(z); d={}
        for q in (G4.zones_of(S,z) if k!=z else {z}):
            for w in G4.rawwarps(q):
                if w and w[2] not in AVOID: d.setdefault((w[0],w[1]),[]).append((w[2],w[3]))
        INFO[k]=(S,d,z)
    return k,INFO[k]
if not PL:   # Castelia's waterfront is a curve, not a grid: the walkthrough's drawing of it stands in
    w=json.loads(subprocess.run(['node','-e','global.window={};require(process.argv[1]);console.log(JSON.stringify(window.WALK[5].maps.cast))',ROOT+'/walkthrough-gen5.js'],capture_output=True,text=True).stdout)
    class Cast: pass
    S=Cast(); S.W,S.H=w['w'],w['h']; t=re.sub(r'(\D)(\d+)',lambda m:m[1]*int(m[2]),w['g']); S.g=[list(t[y*S.W:(y+1)*S.W]) for y in range(S.H)]
    S.zone=[['castelia_city']*S.W for _ in range(S.H)]; S.alt,S.layer,S.wall,S.slip,S.hole={},{},{},{},set(); PIN={p[2]:(p[0],p[1]) for p in w['p']}
    INFO[G4.key('castelia_city')]=(S,{PIN[a]:[(z,i)] for a,z,i in(('Thumb Pier (sewers)','castelia_city_12',1),('Castelia Street','castelia_city_6',4),('Mode Street','castelia_city_5',3),('Narrow Street','castelia_city_7',3),('Gym Street','castelia_city_3',1),('Liberty Pier','castelia_city_8',0),('Pokémon Center','castelia_city_pokemon_center',0))},'castelia_city')
def near1(S,x,y): return min(((abs(a-x)+abs(b-y),a,b) for b in range(S.H) for a in range(S.W) if core.ok(S.g[b][a],AB)))[1:]
def zoneof(s):
    if len(s)>3 and isinstance(s[3],str): return s[3]
    S,_,dz=INFO[s[0]]; return (S.zone[s[2]][s[1]] or dz) if s[0]!=dz else dz
LK=collections.defaultdict(list)
for a,x,y,b,X,Y in fix.LINK.get(GAME,()): LK[a,x,y].append((b,X,Y))
SOLID={(G4.key(z),x,y) for z,x,y in fix.SHUT.get(GAME,())}
for z,x,y,c in fix.OPEN.get(GAME,()): G4.space(z).g[y][x]=c
def nxt(k):
    sid,x,y,h=k; S,wm,dz=INFO[sid]
    for X,Y,H2,c,j in core.steps(S,x,y,h,AB,getattr(S,'hole',())):
        if (sid,X,Y) not in SOLID: yield (sid,X,Y,H2),2 if j else 1,[]
    if S.g[y][x]=='S':   # a bike ramp carries you over the gap
        for dx in(1,-1):
            if 0<=x+4*dx<S.W and not core.ok(S.g[y][x+2*dx],AB) and core.ok(S.g[y][x+4*dx],AB):
                for h2 in S.alt.get((x+4*dx,y),{0}): yield (sid,x+4*dx,y,h2),3,[]
    for a,b in((x,y),(x+1,y),(x-1,y),(x,y+1),(x,y-1)):
        for w in wm.get((a,b),()) if G4.door(S,a,b,h) else ():
            try:
                rr=G4.rawwarps(w[0]); r=rr[w[1]] if g=='5' else next(q for q in rr if q[4]==w[1])
                if r is None: continue
                s2,(S2,_,_)=get(w[0])
            except Exception: continue
            for a2,b2,h2 in ([(*near1(S2,*PIN['Thumb Pier (sewers)']),0)] if w[0]=='castelia_city' else G4.land(S2,r[0],r[1],1)): yield (s2,a2,b2,h2),2,[]
    z=zoneof(k)
    for b,X,Y in LK.get((z,x,y),()):
        s2,(S2,_,_)=get(b)
        for a2,b2,h2 in G4.land(S2,X,Y): yield (s2,a2,b2,h2),3,[]
def tiles(sp,x0,y0,x1,y1):
    S=INFO[sp][0]; return [[(S.g[y][x] if S.g[y][x]!=' ' else '#') if 0<=x<S.W and 0<=y<S.H else '#' for x in range(x0,x1+1)] for y in range(y0,y1+1)]
def bounds(sp): S=INFO[sp][0]; return 0,0,S.W-1,S.H-1
def centers(sp): return [(x,y) for (x,y),w in INFO[sp][1].items() if re.search('pokecenter_1f|pokemon_center$',w[0][0])]
def obstacles(sp):
    S,_,dz=INFO[sp]; return [(k,x,y) for z in (G4.zones_of(S,dz) if sp!=dz else {dz}) for k,x,y,_ in G4.g.marks(z) if k in 'rco']
def title(z):
    if z in fix.TITLE: return fix.TITLE[z]
    n=re.sub(r'\s(\d+)f$',lambda m:' '+m[1]+'F',MK.pn(z)); n=n if re.match(r'route_\d+$',z) else re.sub(r' \d+$','',n); f=re.search(r'_(b?\d+f)(_|$)',z)
    n=re.sub(r' B(\d+)f\b',r' B\1F',n); return n+' '+f[1].upper() if f and PL and f[1].upper() not in n else n
def blocked(sp,x,y): S=INFO[sp][0] if sp in INFO else None; return S and 0<=x<S.W and 0<=y<S.H and not core.ok(S.g[y][x],AB)
def togoal(z,x,y): return G4.key(z),x,y
def endxy(z,x,y): return x,y
def gymcity(z): return z.split('_city')[0].split('_gym')[0]
def isgym(s,c): z=zoneof(s); return z.startswith(c) and 'gym' in z
def tileat(s): return INFO[s[0]][0].g[s[2]][s[1]]
def hasgrass(z):
    k,(S,_,dz)=get(z); return any(S.g[y][x] in 'gd' and ((S.zone[y][x] or dz) if k!=dz else dz)==z for y in range(S.H) for x in range(S.W))
def spots():
    out=collections.defaultdict(list)
    if PL:
        st=open(core.P+'include/data/mart_items.h').read(); st+=open(core.P+'src/scrcmd_game_corner_prize.c').read(); T={}
        for f in glob.glob(core.P+'res/field/maps/*/scripts.s'):
            cur=None
            for l in open(f,encoding='utf8'):
                m=re.match(r'(\w+):',l)
                if m: cur=m[1]; T[cur]=[set(),set()]; continue
                if not cur: continue
                if 'CheckItem' not in l and 'BufferItemName' not in l:
                    T[cur][1]|=set(re.findall(r'ITEM_((?:TM|HM)\d\d)\b',l))
                T[cur][0]|=set(re.findall(r'\b([A-Z]\w*_\w+)\b',l))-{cur}
        def reach(a):
            seen={a};Q=[a];n=set()
            for u in Q:
                if u not in T: continue
                n|=T[u][1]
                for v in T[u][0]:
                    if v in T and v not in seen and len(seen)<200: seen.add(v);Q.append(v)
            return n
        for z in G4.g.zones():
            e=G4.g.ev(z); e=e if isinstance(e,dict) else {}
            for o in e.get('object_events',[])+e.get('coord_events',[]):
                sc=str(o.get('script',''))
                m=re.match(r'VisibleItems_.*_((?:TM|HM)\d\d)$',sc)
                if m: out[m[1]].append((z,o['x'],o['z'],'ball')); continue
                for i in reach(sc) if sc in T else (): out[i].append((z,o['x'],o['z'],'npc'))
            for b in e.get('bg_events',[]):
                m=re.search(r'_((?:TM|HM)\d\d)$',str(b.get('hidden_item','')))
                if m: out[m[1]].append((z,b['x'],b['z'],'hidden'))
        at=lambda z,s:next((o['x'],o['z']) for o in G4.g.ev(z)['object_events'] if str(o.get('script',''))==s)
        for a,s in(('3F_UP','TopVendor'),('3F_DOWN','BottomVendor')):
            for i in re.findall(r'ITEM_(TM\d\d)',re.search(r'Stock_'+a+r'\[\] = \{(.*?)\}',st,re.S)[1]): out[i].append(('veilstone_store_3f',*at('veilstone_store_3f','VeilstoneStore3F_'+s),'shop'))
        for i in re.findall(r'\{ ITEM_(TM\d\d), \d+ \}',st): out[i].append(('veilstone_city_prize_exchange',*at('veilstone_city_prize_exchange','VeilstoneCityPrizeExchange_Receptionist'),'shop'))
        for tm,r in ROWS.items():
            if r[6].startswith('BP'): out[tm].append(('battle_frontier',*at('battle_frontier','BattleFrontier_AttendantSoutheast'),'shop'))
    else:
        idn=lambda n:f'TM{n-327:02d}' if 328<=n<=419 else f'HM{n-419:02d}' if 420<=n<=425 else f'TM{n-525:02d}' if 618<=n<=620 else None
        HM={'HM05':'HM05','HM06':'HM06'}; sh=json.load(open(core.B+'res/field/shops/shops.json'))['marts']; T=collections.defaultdict(lambda:[set(),set()])
        for f in glob.glob(core.B+'res/field/scripts/*.s'):
            cur=None; last=None
            for l in open(f,encoding='utf8',errors='replace'):
                m=re.match(r'(\w+):',l)
                if m and not m[1].startswith('L_'): cur=m[1]
                m=re.search(r'WorkSet 0x8000, (\d+)\s*$',l)
                if m:
                    last=int(m[1])
                    if idn(last) and 'relocat' not in f: T[cur][0].add(idn(last))
                if 'Shop_Global_ClerkMenu' in l and last is not None and last<len(sh): T[cur][1]|={i[5:] for i in sh[last] if re.match(r'ITEM_[TH]M\d\d',i)}
                if 'Shop_Global_ClerkMenu' in l and last in(253,254): T[cur][1]|={k for k,r in ROWS.items() if r[6].startswith('BP')}
        for z in [os.path.basename(p)[:-5] for p in glob.glob(core.B+'res/field/events/*.json')]:
            e=G4.g.ev(z); e=e if isinstance(e,dict) else {}
            for o in e.get('npcs',[])+e.get('triggers',[]):
                q=o.get('grid'); sc=str(o.get('script',''))
                if not q: continue
                m=re.match(r'ItemBall_.*_((?:TM|HM)\d\d)$',sc)
                if m: out[m[1]].append((z,q['x'],q['z'],'ball')); continue
                for i in T[sc][0] if sc in T else (): out[i].append((z,q['x'],q['z'],'npc'))
                for i in T[sc][1] if sc in T else (): out[i].append((z,q['x'],q['z'],'shop'))
            for b in e.get('bg_events',[]):
                m=re.match(r'HiddenItem_.*_((?:TM|HM)\d\d)$',str(b['script']))
                if m and b.get('grid'): out[m[1]].append((z,b['grid']['x'],b['grid']['y'],'hidden'))
    return {k:list(dict.fromkeys(v)) for k,v in out.items()}
FN={'pokemon_league_south':'the Pokémon League’s south side','pokemon_league_north':'the Pokémon League','pokemon_league':'the Pokémon League','twinleaf_town_player_house_1f':'Twinleaf Town','pal_park_lobby':'Pal Park','pwt':'the PWT','fight_area':'the Fight Area','survival_area':'the Survival Area','resort_area':'the Resort Area','victory_road':'Victory Road','unity_tower':'Unity Tower'}
FLY={}
for a,b,x,y in fly.flies(int(g)):
    if a in fix.NOFLY.get(GAME,()): continue
    k,(S,_,_)=get(b)
    for X,Y,h in ([(*near1(S,*PIN['Pokémon Center']),0)] if a=='castelia_city' else G4.land(S,x,y)): FLY[k,X,Y,h]=FN.get(a,a.replace('_',' ').title())
flyname=lambda s:FLY[s]
def walkall(goals,gyms):
    hit,left=search(FLY,nxt,goals,gyms); return {k:(d,s,[(q[0],q[1],q[2],zoneof(q)) for q in p]) for k,(d,s,p) in hit.items()},left
