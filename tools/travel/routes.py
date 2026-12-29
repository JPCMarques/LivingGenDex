#!/usr/bin/env python3
"""Draws the tracker's "Get there" routes: routes-gen{3,4,5}.js. Same tile maps and the same walk as travel.js's step counts.
Usage: POKEEMERALD=... POKEPLATINUM=... POKEBW2=... python3 tools/travel/routes.py 3|4|5
An entry of travel.js is matched by its text ("Fly to X") and step count; SPEC says where the others go."""
import sys,os,re,json,subprocess,heapq,collections
H=os.path.dirname(os.path.abspath(__file__)); ROOT=H+'/../..'; sys.path[:0]=[H,H+'/../walkthrough']
g=int(sys.argv[1])
T=json.loads(subprocess.run(['node','-e','''global.window={};require(process.argv[1]+"/travel.js");require(process.argv[1]+"/data.js");const g=process.argv[2],T=window.TRAVEL[g],o={};
for(const r of window.DEX[g].rows){let v=null;for(const k in T.mon)if(k.split(", ").includes(r[1])){v=T.mon[k];break}if(!v)v=T.where[r[4]];if(!v)for(const k in T.where)if(k.endsWith("*")&&r[4].startsWith(k.slice(0,-1))){v=T.where[k];break}if(v)o[v[0]]=v[1]||0}
console.log(JSON.stringify(o))''',os.path.abspath(ROOT),str(g)],capture_output=True,text=True).stdout)
# (start of the text or a part of it, Fly spot, goal). Goals: zone = its entrance, zone* = its first grass, zone~ = its first water, zone% = its first sand or marsh, +a,b = then these maps of the walkthrough, zone@x,y = next to that tile, walk:a,b = maps of the walkthrough
SPEC={3:[('the Day Care is east of it','VERDANTURF_TOWN','ROUTE117_POKEMON_DAY_CARE'),('surf on the pond in town: every','PETALBURG_CITY','PETALBURG_CITY~'),('Fly to Dewford Town, Slateport','DEWFORD_TOWN','DEWFORD_TOWN~'),('fish the ponds in town','PETALBURG_CITY','PETALBURG_CITY~'),
 ("Steven's house is in town",'MOSSDEEP_CITY','MOSSDEEP_CITY_STEVENS_HOUSE'),('fish from the water in town','EVER_GRANDE_CITY','EVER_GRANDE_CITY~'),('surf east on Route 131','PACIFIDLOG_TOWN','SKY_PILLAR_ENTRANCE'),
 ('Route 104 and into the woods','RUSTBORO_CITY','PETALBURG_WOODS*'),('surf north on Route 105','DEWFORD_TOWN','ISLAND_CAVE'),('south end of Route 120','LILYCOVE_CITY','ANCIENT_TOMB'),('leave by the north exit','SLATEPORT_CITY','ROUTE110*'),('Fallarbor Town and leave east','FALLARBOR_TOWN','ROUTE113*'),
 ('to Route 111, then into the sand','LAVARIDGE_TOWN','ROUTE111%'),('desert on Route 111. Revive','LAVARIDGE_TOWN','ROUTE111%'),("by the hot springs",'LAVARIDGE_TOWN','LAVARIDGE_TOWN@4,7')],
4:[('leave west onto Route 212','pastoria_city','route_212_south*'),('staying on the ground under the Cycling Road','oreburgh_city','wayward_cave_b1f'),('the Day Care is north-west','solaceon_town','pokemon_day_care'),('Then Fly to Oreburgh','oreburgh_city','mining_museum'),('go to the east gate','hearthome_city','route_209_gate_to_hearthome_city'),('her house is next to','hearthome_city','hearthome_city_northwest_house'),("it's one house from",'veilstone_city','veilstone_city_northeast_house'),
 ('go south on Route 209, past the Lost Tower','solaceon_town','route_209@554,682'),('Cynthia is there after','eterna_city','eterna_city@311,523'),("take the sailor's boat",'canalave_city','canalave_city@45,750'),('the Harbor Inn is north','canalave_city','canalave_city_harbor_inn'),('north on Route 227','survival_area','route_227'),('climb to the top: the Mt. Coronet maps','celestic_town','mt_coronet_1f_north_room_1'),('Sandgem Town and leave west','sandgem_town','route_201*'),('cross the bridge. It stands','floaroma_town','valley_windworks_outside'),('cross the bridge','floaroma_town','valley_windworks_outside*'),("help the sailor's family",'canalave_city','canalave_city_sailor_eldritch_house')],
5:[('the trade is there','join_avenue','route_4_5'),('leave south onto the sand of Route 4','join_avenue','route_4%'),('leave south onto Route 4: it has','join_avenue','route_4%'),('surf east to the cave','driftveil_city','mistralton_cave'),('to the Day Care on Route 3','nacrene_city','route_3_3'),('Nacrene City and go west','nacrene_city','pinwheel_forest*'),('Lenora is at the museum','nacrene_city','nacrene_city_2'),("he's in the house in the north",'driftveil_city','driftveil_city_6'),('leave by the north-west gate onto Route 5','nimbasa_city','route_5*'),
 ('then up to the shrine','undella_town','abundant_shrine'),("crater forest to Kyurem's cave",'lacunosa_town','giant_chasm_2+gc1,gc2'),('go north onto Route 7 to start it','mistralton_city','route_7'),('take the boat from Liberty Pier','','walk:cast'),('enter the sewers at Thumb Pier','','walk:cast,sew,lot'),('enter Twist Mountain','icirrus_city','twist_mountain_5'),('leave by the east gate','opelucid_city','route_11'),('use the marsh in town','icirrus_city','icirrus_city%')]}[g]
FLYNAME={3:{},4:{"the Pokémon League's south side":'pokemon_league_south','the Pokémon League':'pokemon_league_north','Twinleaf Town':'twinleaf_town_player_house_1f'},5:{'Join Avenue':'join_avenue','the PWT':'pwt','Victory Road':'victory_road'}}[g]
def flyspot(t):
    m=re.search(r"Fly to ((?:the )?[A-Z][\w'é]+(?: (?:[A-Z][\w']+|League's south side))*)",t); n=m and m[1]
    if not n: return None
    for k in sorted(FLYNAME,key=len,reverse=True):
        if k in t: return FLYNAME[k]
    n=re.sub('^the ','',n); return n.upper().replace(' ','_') if g==3 else n.lower().replace(' ','_')
nrm=lambda s:re.sub(r'[^a-z0-9]+',' ',s.lower().replace('é','e').replace("'",'')).strip()
def rle(s): return re.sub(r'(.)\1+',lambda m:m[1]+str(len(m[0])),s)
def runs(p):   # corners only
    q=[p[0]]+[p[i] for i in range(1,len(p)-1) if (p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])!=(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1])]
    return q+([p[-1]] if len(p)>1 else [])
GATE=re.compile(r'gate(_|$)|pokemon_center|pokecenter'); AVOID={'clay_tunnel'}   # opens after the League only
# ---------- the two engines: each gives walk(fly) -> {("first"|"grass"|"water", zone): (steps, path)}, path = [(space, x, y, zone)] ----------
if g==3:
    os.environ.setdefault('POKEEMERALD','../pokeemerald'); import g3
    g3.M['MAP_ROUTE131']['layout']='LAYOUT_ROUTE131_SKY_PILLAR'   # after the story
    hl={h['id']:h for h in json.load(open(g3.R+'src/data/heal_locations.json'))['heal_locations']}
    OFF={}   # overworld maps joined by their connections: map -> (space, dx, dy)
    def space(m):
        if m in OFF: return OFF[m]
        OFF[m]=(m,0,0); Q=[m]
        for a in Q:
            sp,dx,dy=OFF[a]; W,Hh,_=g3.grid(a)
            for c in g3.M[a].get('connections') or []:
                t=c['map']; o=c['offset']
                if t not in g3.M or t in OFF or c['direction'] not in('up','down','left','right'): continue
                w,h,_=g3.grid(t); OFF[t]=(sp,)+{'up':(dx+o,dy-h),'down':(dx+o,dy+Hh),'left':(dx-w,dy+o),'right':(dx+W,dy+o)}[c['direction']]; Q.append(t)
        return OFF[m]
    def cls(m,x,y):
        c,el,b=g3.cell(m,x,y)
        if b=='MB_WATERFALL': return 'F'
        if b in g3.WAT: return 'w'
        if b.startswith('MB_JUMP_') and b[8:] in('SOUTH','NORTH','EAST','WEST'): return {'SOUTH':'v','NORTH':'^','EAST':'>','WEST':'<'}[b[8:]]
        if 'DOOR' in b: return 'D'
        if c: return '#'
        return {'MB_TALL_GRASS':'g','MB_LONG_GRASS':'d','MB_SAND':'s','MB_DEEP_SAND':'s','MB_ASHGRASS':'g','MB_MUDDY_SLOPE':'S'}.get(b,'b' if 'BRIDGE' in b else 'i' if b in('MB_ICE','MB_THIN_ICE') else '.')
    def walk(f,lim,goals):
        k={'EVER_GRANDE_CITY':'HEAL_LOCATION_EVER_GRANDE_CITY'}.get(f,'HEAL_LOCATION_'+f); h=hl[k] if k in hl else next(v for q,v in hl.items() if q.startswith(k))
        S=(h['map'],h['x'],h['y'],3); H_=[(0,0,S)]; D={S:0}; P={}; n=0; out={}
        def tr(k):
            r=[k]
            while k in P: k=P[k]; r.append(k)
            o=[]
            for q in r[::-1]:
                sp,dx,dy=space(q[0]); o.append((sp,q[1]+dx,q[2]+dy,q[0]))
            return o
        while H_:
            d,_,k=heapq.heappop(H_)
            if D[k]<d: continue
            if d>lim: break
            m,x,y,e=k; z=m[4:]; b=g3.cell(m,x,y)[2]
            for kind,on in (('first',1),('grass',b in('MB_TALL_GRASS','MB_LONG_GRASS','MB_ASHGRASS')),('water',b in g3.WAT),('ground',b in('MB_SAND','MB_DEEP_SAND')),('at',any((z,x+i,y+j) in goals for i,j in((1,0),(-1,0),(0,1),(0,-1))))):
                if on and (kind,z) not in out: out[kind,z]=(d,k)
            N=list(g3.nb(m,x,y,e))
            for w in g3.M[m].get('warp_events') or []:
                if abs(w['x']-x)+abs(w['y']-y)<=1:
                    t=w['dest_map']
                    if t in g3.M and str(w['dest_warp_id']).isdigit() and int(w['dest_warp_id'])<len(g3.M[t]['warp_events']):
                        r=g3.M[t]['warp_events'][int(w['dest_warp_id'])]
                        if 0<=r['x']<g3.grid(t)[0] and 0<=r['y']<g3.grid(t)[1]: N.append(((t,r['x'],r['y'],0),2))
            for q,c in N:
                if d+c<D.get(q,1e9): D[q]=d+c; P[q]=k; n+=1; heapq.heappush(H_,(d+c,n,q))
        return {a:(d,(lambda k=k:tr(k))) for a,(d,k) in out.items()}
    def tiles(sp,x0,y0,x1,y1):
        G=[['#']*(x1-x0+1) for _ in range(y1-y0+1)]
        for m,(s,dx,dy) in list(OFF.items()):
            if s!=sp: continue
            W,Hh,_=g3.grid(m)
            for y in range(max(y0,dy),min(y1,dy+Hh-1)+1):
                for x in range(max(x0,dx),min(x1,dx+W-1)+1): G[y-y0][x-x0]=cls(m,x-dx,y-dy)
        return G
    N3={'ROUTE117_POKEMON_DAY_CARE':'the Day Care','MOSSDEEP_CITY_STEVENS_HOUSE':'Steven’s house','ROUTE119_WEATHER_INSTITUTE_1F':'the Weather Institute','SHOAL_CAVE_LOW_TIDE_ENTRANCE_ROOM':'Shoal Cave, entrance','SHOAL_CAVE_LOW_TIDE_INNER_ROOM':'Shoal Cave, inner room','SHOAL_CAVE_LOW_TIDE_STAIRS_ROOM':'Shoal Cave, stairs','SHOAL_CAVE_LOW_TIDE_LOWER_ROOM':'Shoal Cave, lower room','SHOAL_CAVE_LOW_TIDE_ICE_ROOM':'Shoal Cave, ice room','MT_PYRE_EXTERIOR':'Mt. Pyre, outside slope','SKY_PILLAR_ENTRANCE':'Sky Pillar','METEOR_FALLS_1F_1R':'Meteor Falls 1F','METEOR_FALLS_1F_2R':'Meteor Falls 1F, back room','METEOR_FALLS_B1F_1R':'Meteor Falls B1F','METEOR_FALLS_B1F_2R':'Meteor Falls, last room'}
    def title(z):
        z=re.sub('^MAP_','',z)
        if z in N3: return N3[z]
        n=re.sub(r'(ROUTE|[A-Z]{2,})_?(B?\d+F)$',r'\1 \2',z.replace('_',' ')); n=' '.join(w if re.fullmatch(r'B?\d+F',w) else w.capitalize() for w in n.split()); n=re.sub(r'Route(\d+)',r'Route \1',n)
        return n.replace('Mt ','Mt. ')
    centers=lambda sp:[(w['x']+dx,w['y']+dy) for m,(s,dx,dy) in OFF.items() if s==sp for w in g3.M[m].get('warp_events') or [] if 'POKEMON_CENTER_1F' in w['dest_map']]
else:
    import fly; G4=fly.G45(g); F_={a:(b,x,y) for a,b,x,y in fly.flies(g)}; import core
    INFO={}
    def walk(f,lim,goals):
        z,x,y=F_[f]; S=G4.space(z); s0=G4.key(z); H_=[]; D={}; P={}; n=0; out={}; info=INFO
        info[s0]=(S,G4.warpmap(s0,G4.zones_of(S,z) if s0!=z else {z}),z)
        for a,b,h in G4.land(S,x,y): heapq.heappush(H_,(0,n,s0,a,b,h)); n+=1; D[s0,a,b,h]=0
        def zone(k): S,_,dz=info[k[0]]; return (S.zone[k[2]][k[1]] or dz) if k[0]!=dz else dz
        def tr(k):
            r=[k]
            while k in P: k=P[k]; r.append(k)
            return [(q[0],q[1],q[2],zone(q)) for q in r[::-1]]
        while H_:
            d,_,sid,x,y,h=heapq.heappop(H_); k=(sid,x,y,h)
            if D.get(k,1e9)<d: continue
            if d>lim: break
            S,wm,dz=info[sid]; zn=zone(k); c=S.g[y][x]
            for kind,on in (('first',1),('grass',c in 'gd'),('water',c=='w'),('ground',c in 'sm')):
                if on and (kind,zn) not in out: out[kind,zn]=(d,k)
            for a,b in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                if (zn,a,b) in goals and ('at',zn) not in out: out['at',zn]=(d,k)
            nx=[(d+(2 if j else 1),(sid,X,Y,H2)) for X,Y,H2,c_,j in core.steps(S,x,y,h,fly.AB,())]
            for a,b in ((x,y),(x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                w=wm.get((a,b))
                if not w or w[0] in AVOID or not G4.door(S,a,b,h): continue
                try:
                    rr=G4.rawwarps(w[0]); r=rr[w[1]] if g==5 else next(q for q in rr if q[4]==w[1])
                    if r is None: continue
                    s2=G4.key(w[0]); S2=G4.space(w[0])
                except Exception: continue
                if s2 not in info: info[s2]=(S2,G4.warpmap(s2,G4.zones_of(S2,w[0]) if s2!=w[0] else {w[0]}),w[0])
                for a2,b2,h2 in G4.land(S2,r[0],r[1],1): nx.append((d+2,(s2,a2,b2,h2)))
            for d2,k2 in nx:
                if d2<D.get(k2,1e9): D[k2]=d2; P[k2]=k; n+=1; heapq.heappush(H_,(d2,n,*k2))
        return {a:(d,(lambda k=k:tr(k))) for a,(d,k) in out.items()}
    def tiles(sp,x0,y0,x1,y1):
        S=INFO[sp][0]; return [[(S.g[y][x] if S.g[y][x]!=' ' else '#') if 0<=x<S.W and 0<=y<S.H else '#' for x in range(x0,x1+1)] for y in range(y0,y1+1)]
    import make as MK   # place names of the walkthrough
    BN={'route_3_3':'Day Care','route_4_5':'the trader’s house','driftveil_city_6':'Rood’s house','nacrene_city_2':'Nacrene Museum','pwt':'PWT','giant_chasm_5':'Kyurem’s cave','reversal_mountain_4':'Reversal Mountain','icirrus_city':'Icirrus City','canalave_city_harbor_inn':'the Harbor Inn','route_209_gate_to_hearthome_city':'the east gate','pokemon_league':'Pokémon League','chargestone_cave_3':'Chargestone Cave B1F','chargestone_cave_4':'Chargestone Cave B2F','pokemon_day_care':'Day Care','mining_museum':'Mining Museum','hearthome_city_northwest_house':'Bebe’s house','veilstone_city_northeast_house':'Porygon’s house','canalave_city_sailor_eldritch_house':'Sailor’s house'}
    def title(z):
        n=BN.get(z)
        if n: return n
        n=re.sub(r' \d+$','',MK.pn(z)) if not re.match(r'route_\d+$',z) else MK.pn(z); f=re.search(r'_(b?\d+f)(_|$)',z)
        return n+' '+f[1].upper() if f and g==4 and f[1].upper() not in n else n
    def centers(sp):
        S,wm,_=INFO[sp]; return [(x,y) for (x,y),w in wm.items() if re.search('pokecenter_1f|pokemon_center$',w[0])]
# ---------- matching ----------
JOBS=collections.defaultdict(list); skip=[]; WALKMAPS={}
for t,st in T.items():
    s=next((q for q in SPEC if q[0] in t),None)
    if s and s[2].startswith('walk:'): WALKMAPS[t]=s[2][5:].split(','); continue
    f=(s and s[1]) or flyspot(t)
    if not f or not s and not st: skip.append(t); continue
    JOBS[f].append((t,st,s and s[2]))
R_={}; MORE={}
for f,js in JOBS.items():
    goals={(m[1],int(m[2]),int(m[3])) for _,_,s in js if s for m in [re.match(r'(\w+)@(\d+),(\d+)',s)] if m}
    try: res=walk(f,1500 if any(s for _,_,s in js) else max(st for _,st,_ in js)+3,goals)
    except (KeyError,StopIteration) as e: print('no Fly spot',f,repr(e),[j[0][:60] for j in js]); continue
    for t,st,s in js:
        if s: s,_,more=s.partition('+'); a=('grass',s[:-1]) if s[-1]=='*' else ('water',s[:-1]) if s[-1]=='~' else ('ground',s[:-1]) if s[-1]=='%' else ('at',s.split('@')[0]) if '@' in s else ('first',s); hit=[a] if a in res else []
        else:
            c=[a for a,(d,_) in res.items() if d==st and a[0] in('first','grass','water')]; w=' '+nrm(t)+' '
            sc=lambda a:(sum(q in w.split() for q in nrm(title(a[1])).split()),a[0]=='grass'); hit=sorted(c,key=sc,reverse=True)[:1]
            if hit and not sc(hit[0])[0]: print('?',st,hit,'|',t[:90])
        if not hit: print('NO ROUTE',f,st,s,'|',t[:100]); continue
        if s and more: MORE[t]=more.split(',')
        R_[t]=(hit[0],res[hit[0]][0],res[hit[0]][1]())
if '-v' in sys.argv:
    for t,(a,d,_) in R_.items(): print('=',a[0],a[1],d,T[t],'|',t[:105])
print('routes',len(R_),'walkthrough maps',len(WALKMAPS)); print('no map for:'); [print('  ',t[:110]) for t in skip]
# ---------- panels ----------
OUT={}; PAN={}
for t,(a,d,p) in R_.items():
    seg=[]
    for sp,x,y,z in p:
        if not seg or seg[-1][0]!=sp: seg.append([sp,[],[]])
        seg[-1][1].append((x,y))
        if not seg[-1][2] or seg[-1][2][-1]!=z: seg[-1][2].append(z)
    START=''; keep=[]   # small gate rooms between two outdoor maps are left out; both halves share one map
    for i,s in enumerate(seg):
        if GATE.search(str(s[2][0]).lower()) and len(s[1])<25 and 0<i<len(seg)-1: continue
        if not i and len(s[1])<4 and len(seg)>1 and not GATE.search(str(seg[1][2][0]).lower()): START=title(s[2][0]); continue
        if keep and keep[-1][0]==s[0]: keep[-1][1].append(s[1]); keep[-1][2]+=s[2]
        else: keep.append([s[0],[s[1]],s[2]])
    ids=[]
    for i,(sp,legs,zs) in enumerate(keep):
        xs=[x for l in legs for x,_ in l]; ys=[y for l in legs for _,y in l]; pad=7 if len(xs)>40 else 9
        x0,x1,y0,y1=min(xs)-pad,max(xs)+pad,min(ys)-pad,max(ys)+pad
        if g>3 or sp in INFO if g>3 else False: S=INFO[sp][0]; x0,y0,x1,y1=max(x0,0),max(y0,0),min(x1,S.W-1),min(y1,S.H-1)
        Gd=tiles(sp,x0,y0,x1,y1); w,h=x1-x0+1,y1-y0+1
        # trim rows and columns of plain wall at the edges, but keep two
        full=lambda c:all(q=='#' for q in c)
        while h>8 and full(Gd[0]) and full(Gd[1]) and full(Gd[2]): Gd.pop(0); y0+=1; h-=1
        while h>8 and full(Gd[-1]) and full(Gd[-2]) and full(Gd[-3]): Gd.pop(); h-=1
        col=lambda j:[r[j] for r in Gd]
        while w>8 and full(col(0)) and full(col(1)) and full(col(2)): [r.pop(0) for r in Gd]; x0+=1; w-=1
        while w>8 and full(col(-1)) and full(col(-2)) and full(col(-3)): [r.pop() for r in Gd]; w-=1
        P1=(legs[0][0][0]-x0,legs[0][0][1]-y0); P2=(legs[-1][-1][0]-x0,legs[-1][-1][1]-y0)
        last=i==len(keep)-1; names=list(dict.fromkeys(title(z) for z in zs if not GATE.search(str(z).lower()))) or [title(zs[0])]
        nxt=title(keep[i+1][2][0]) if not last else ''
        if nxt==names[-1]: nxt='the next part'
        prv=title(keep[i-1][2][-1]) if i else ''
        if prv==names[0]: prv='the last map'
        endt='The sailor' if 'sailor' in t and a[0]=='at' else 'Cynthia' if 'Cynthia' in t else 'The old woman with the Egg' if 'hot springs' in t else 'Hallowed Tower' if 'Lost Tower' in t and a[0]=='at' else {'grass':'First tall grass: look here','water':'Water: surf or fish here','ground':'First desert sand: look here' if g==3 or 'Route 4' in t else 'Marsh: look here','at':'Here'}.get(a[0]) or ('Go in: '+title(a[1]) if len(keep)>1 and len(legs[-1])<3 else 'You’re there: '+title(a[1]))
        if last and len(xs)<=3 and i and a[0]=='first':   # only the doorstep of the goal: end on the map before
            q=PAN[ids[-1]]; q['p'][-1][2]='Go in: '+title(a[1]); continue
        pins=[[*P1,('Fly drops you here' if not START else f'You come in here from {START}') if not i else 'You come in here'+(f' from {prv}' if prv else '')],[*P2,endt if last else 'Go in: '+nxt]]
        if P1==P2: pins=pins[1:]
        lab=[]
        if len(names)>1:   # name each outdoor map near its part of the route
            for z in dict.fromkeys(zs):
                if GATE.search(str(z).lower()): continue
                q=[(x-x0,y-y0) for s_,x,y,z2 in p if s_==sp and z2==z]
                if len(q)>7: lab.append([*q[len(q)//2],title(z)])
        cen=[['P',x-x0,y-y0,''] for x,y in centers(sp) if x0<=x<x0+w and y0<=y<y0+h]
        m=dict(t=names[0] if len(names)==1 else f'{names[0]} to {names[-1]}',w=w,h=h,g=rle(''.join(''.join(r) for r in Gd)),m=cen,p=pins,r=[[v for q in runs(l) for v in (q[0]-x0,q[1]-y0)] for l in legs if len(l)>1],l=lab)
        k=json.dumps(m,sort_keys=True); j=next((n for n,q in PAN.items() if json.dumps(q,sort_keys=True)==k),None)
        if j is None: j=len(PAN); PAN[j]=m
        ids.append(j)
    OUT[t]=ids+['w'+i for i in MORE.get(t,[])]
for t,ids in WALKMAPS.items(): OUT[t]=['w'+i for i in ids]
def hid(t):
    h=5381
    for c in t: h=((h*33)^ord(c))&0xffffffff
    return ''.join('0123456789abcdefghijklmnopqrstuvwxyz'[h//36**i%36] for i in range(6,-1,-1)).lstrip('0')
used=sorted({i for v in OUT.values() for i in v if isinstance(i,int)}); nw={o:n for n,o in enumerate(used)}
js='// Generated by tools/travel/routes.py, do not edit.\nwindow.ROUTES=window.ROUTES||{};window.ROUTES[%d]='%g+json.dumps({'maps':[PAN[i] for i in used],'way':{hid(t):[nw[i] if isinstance(i,int) else i for i in v] for t,v in OUT.items()}},ensure_ascii=False,separators=(',',':'))+';\n'
open(f'{ROOT}/routes-gen{g}.js','w',encoding='utf8').write(js); print(len(js)//1024,'KB',len(used),'maps')
# which texts have a drawing, so the tracker knows before it loads the maps
f=ROOT+'/routes.js'; I=json.loads(re.search(r'=(\{.*\});',open(f).read())[1]) if os.path.exists(f) else {}
I[str(g)]=' '.join(hid(t) for t in OUT); open(f,'w').write('// Generated by tools/travel/routes.py: travel.js texts with a drawn route (hashes).\nwindow.ROUTE_IDS='+json.dumps(I,sort_keys=True)+';\n')
