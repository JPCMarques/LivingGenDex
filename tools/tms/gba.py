# Emerald, Ruby and FireRed: run inside routes.py
D_=lambda f:open(R+f,encoding='utf8',errors='replace').read()
L={l['id']:l for l in json.loads(D_('data/layouts/layouts.json'))['layouts'] if 'id' in l}
h_=D_('include/constants/metatile_behaviors.h'); MB={}
if '#define MB_NORMAL' in h_: MB={int(m[2],16):m[1] for m in re.finditer(r'#define (MB_\w+)\s+(0x[0-9A-Fa-f]+)',h_)}
else: MB=dict(enumerate(m[1] for m in re.finditer(r'^\s+(MB_\w+)\s*,',h_,re.M)))
PRIM=640 if FR else 512; ATT={}
def attrs(ts):
    if ts in ATT: return ATT[ts]
    if GAME=='ruby':
        n=re.search(ts+r'::.*?(gMetatileAttributes_\w+)',D_('data/tilesets/headers.inc'),re.S)[1]; f=re.search(n+r'::.*?\n\s*\.incbin "([^"]+)"',D_('data/tilesets/metatiles.inc'),re.S)[1]
    else:
        a=re.search(r'const struct Tileset '+ts+r'\s*=\s*\{(.*?)\};',D_('src/data/tilesets/headers.h'),re.S)[1]; n=re.search(r'\.metatileAttributes = (\w+)',a)[1]
        f=re.search(n+r'\[\] = INCBIN_U(?:16|32)\("([^"]+)"\)',D_('src/data/tilesets/metatiles.h'))[1]
    b=open(R+f,'rb').read(); ATT[ts]=[v&0x1ff for v in struct.unpack(f'<{len(b)//4}I',b)] if FR else [v&0xff for v in struct.unpack(f'<{len(b)//2}H',b)]
    return ATT[ts]
M={}; NAME={}
for f in glob.glob(R+'data/maps/*/map.json'):
    d=json.load(open(f,encoding='utf8'))
    if d.get('layout') in L: M[d['id'][4:]]=d; NAME[d['id'][4:]]=d['name']
if 'ROUTE131' in M: 
    for q in('LAYOUT_ROUTE131_SKY_PILLAR',):
        if q in L: M['ROUTE131']['layout']=q
GR={}
def grid(m):
    if m not in GR:
        l=L[M[m]['layout']]; b=open(R+l['blockdata_filepath'],'rb').read(); v=struct.unpack(f'<{len(b)//2}H',b); W,Hh=l['width'],l['height']; p,s=attrs(l['primary_tileset']),attrs(l['secondary_tileset']); o=[]
        for q in v[:W*Hh]:
            k=q&0x3ff; a=p[k] if k<PRIM and k<len(p) else s[k-PRIM] if k>=PRIM and k-PRIM<len(s) else 0; o.append([(q>>10)&3,q>>12,MB.get(a,'MB_NORMAL')])
        for z,x,y in fix.OPEN.get(GAME,()):   # doors and barriers that a script opens
            if z==m: o[y*W+x][0]=0; o[y*W+x][1]=0
        if FR and m.startswith('POKEMON_MANSION'):   # the statue switches open every gate in turn
            fl=m.split('_')[-1]; t=D_('data/scripts/pokemon_mansion.inc')
            for lab,body in re.findall(r'^(\w+)::\n(.*?)(?=^\w+::|\Z)',t,re.S|re.M):
                if lab.endswith('_'+fl):
                    for x,y in re.findall(r'setmetatile\s+(\d+),\s*(\d+), METATILE_PokemonMansion_(?!Statue)\w*, 0',body): o[int(y)*W+int(x)][:2]=[0,0]
        GR[m]=(W,Hh,o)
    return GR[m]
WAT={'MB_UNUSED_DEEP_WATER','MB_WATER_DOOR','MB_WATER_SOUTH_ARROW_WARP','MB_POND_WATER','MB_INTERIOR_DEEP_WATER','MB_DEEP_WATER','MB_SOOTOPOLIS_DEEP_WATER','MB_OCEAN_WATER','MB_NO_SURFACING','MB_WATERFALL','MB_EASTWARD_CURRENT','MB_WESTWARD_CURRENT','MB_NORTHWARD_CURRENT','MB_SOUTHWARD_CURRENT','MB_FAST_WATER','MB_UNUSED_WATER','MB_CYCLING_ROAD_WATER','MB_SEMI_DEEP_WATER','MB_DEEP_SEMI_WATER','MB_UNUSED_SOOTOPOLIS_DEEP_WATER','MB_UNUSED_SOOTOPOLIS_DEEP_WATER_2'}
DIVE={'MB_UNUSED_DEEP_WATER','MB_INTERIOR_DEEP_WATER','MB_DEEP_WATER','MB_SOOTOPOLIS_DEEP_WATER','MB_SEMI_DEEP_WATER'}
DIR={'S':(0,1),'N':(0,-1),'E':(1,0),'W':(-1,0)}; FULL={'S':'SOUTH','N':'NORTH','E':'EAST','W':'WEST'}; OPPO={'S':'N','N':'S','E':'W','W':'E'}
FORCE={'MB_EASTWARD_CURRENT':'E','MB_WESTWARD_CURRENT':'W','MB_NORTHWARD_CURRENT':'N','MB_SOUTHWARD_CURRENT':'S','MB_WALK_EAST':'E','MB_WALK_WEST':'W','MB_WALK_NORTH':'N','MB_WALK_SOUTH':'S','MB_SLIDE_EAST':'E','MB_SLIDE_WEST':'W','MB_SLIDE_NORTH':'N','MB_SLIDE_SOUTH':'S','MB_SPIN_RIGHT':'E','MB_SPIN_LEFT':'W','MB_SPIN_UP':'N','MB_SPIN_DOWN':'S'}
def loc(m,x,y):
    W,Hh,_=grid(m)
    if 0<=x<W and 0<=y<Hh: return m,x,y
    for c in M[m].get('connections') or []:
        t=c['map'][4:]
        if t not in M or c['direction'] not in('up','down','left','right'): continue
        w,h,_=grid(t); d,o=c['direction'],c['offset']
        if d=='up' and y<0 and 0<=x-o<w: return t,x-o,h+y
        if d=='down' and y>=Hh and 0<=x-o<w: return t,x-o,y-Hh
        if d=='left' and x<0 and 0<=y-o<h: return t,w+x,y-o
        if d=='right' and x>=W and 0<=y-o<h: return t,x-W,y-o
def cell(m,x,y): W,Hh,o=grid(m); return o[y*W+x]
def imp(b,d):
    if b=='MB_IMPASSABLE_SOUTH_AND_NORTH': return d in 'NS'
    if b=='MB_IMPASSABLE_WEST_AND_EAST': return d in 'EW'
    return b.startswith('MB_IMPASSABLE_') and FULL[d] in b
def move(m,x,y,e,d):
    """one step: (map,x,y,height) or None; jumps give two tiles"""
    dx,dy=DIR[d]; q=loc(m,x+dx,y+dy)
    if not q: return
    b0=cell(m,x,y)[2]; c,el,b=cell(*q)
    if b=='MB_JUMP_'+FULL[d]:
        r=loc(m,x+2*dx,y+2*dy)
        if r and not cell(*r)[0]: return (*r,cell(*r)[1] or e)
        return
    if b.startswith('MB_JUMP_') or c or imp(b0,d) or imp(b,OPPO[d]): return
    w,w0=b in WAT,b0 in WAT
    if w!=w0:
        if w and e not in(3,0,1) or w0 and el not in(3,0,1,15): return
    elif not(el in(0,15) or e==0 or el==e): return
    return (*q,e if el==15 else (el or 0))
def warpto(w):
    t=w['dest_map'][4:]
    if t in M and str(w['dest_warp_id']).isdigit() and int(w['dest_warp_id'])<len(M[t]['warp_events']):
        r=M[t]['warp_events'][int(w['dest_warp_id'])]
        if 0<=r['x']<grid(t)[0] and 0<=r['y']<grid(t)[1]: return t,r['x'],r['y'],0
LK=collections.defaultdict(list)
DV={}; HOLE={}   # places where Dive or a hole leads somewhere else, set by the map's script
for z,n in NAME.items():
    f=R+f'data/maps/{n}/scripts.inc'
    if not os.path.exists(f): continue
    t=open(f,encoding='utf8').read()
    for a,x,y in re.findall(r'setdivewarp (?:MAP_)?(\w+), (?:255, )?(\d+), (\d+)',t):
        a=a if a in M else next((q for q in M if sq(q)==sq(a)),a)
        DV.setdefault(z,[]).append((a,int(x),int(y),0))
    for a in re.findall(r'(?:setholewarp|warphole) (?:MAP_)?(\w+)',t): HOLE[z]=a
for a,x,y,b,X,Y in fix.LINK.get(GAME,()): LK[a,x,y].append((b,X,Y,0))
def nxt(k):
    m,x,y,e=k
    for d in 'SNEW':
        q=move(m,x,y,e,d)
        if not q: continue
        via=[]; c=2 if abs(q[1]-x)+abs(q[2]-y)==2 and q[0]==m else 1; n=0; dd=d
        while n<60:   # ice, currents and spin tiles carry you on
            b=cell(*q[:3])[2]
            if b in FORCE: dd=FORCE[b]
            elif b=='MB_ICE' or n and FR and b!='MB_STOP_SPINNING' and spin: pass
            else: break
            spin=b.startswith('MB_SPIN') or b not in FORCE and n and spin
            r=move(*q,dd)
            if not r: break
            via.append(q); q=r; c+=1; n+=1
        yield q,c,via
    for w in M[m].get('warp_events') or []:
        if abs(w['x']-x)+abs(w['y']-y)<=1 and (not cell(m,w['x'],w['y'])[0] or 'DOOR' in cell(m,w['x'],w['y'])[2] or abs(w['x']-x)+abs(w['y']-y)==0 or True):
            t=warpto(w)
            if t: yield t,2,[]
    b=cell(m,x,y)[2]
    for c in M[m].get('connections') or []:
        t=c['map'][4:]
        if t in M and (c['direction']=='dive' and b in DIVE or c['direction']=='emerge' and b!='MB_NO_SURFACING'):
            if x<grid(t)[0] and y<grid(t)[1] and not cell(t,x,y)[0]: yield (t,x,y,0),2,[]
    if b!='MB_NO_SURFACING' and (b in DIVE or b in('MB_INTERIOR_DEEP_WATER','MB_SEMI_DEEP_WATER') or m.startswith('UNDERWATER') or 'UNDERWATER' in m):
        for t in DV.get(m,()):
            if t[0] in M and t[1]<grid(t[0])[0] and t[2]<grid(t[0])[1]: yield t,2,[]
    if m in HOLE and b in('MB_THIN_ICE','MB_CRACKED_ICE','MB_CRACKED_FLOOR','MB_CRACKED_FLOOR_HOLE') and HOLE[m] in M and not cell(HOLE[m],x,y)[0]: yield (HOLE[m],x,y,0),2,[]
    for t in LK.get((m,x,y),()): yield t,3,[]
OFF={}
def space(m):
    if m in OFF: return OFF[m]
    OFF[m]=(m,0,0); Q=[m]
    for a in Q:
        sp,dx,dy=OFF[a]; W,Hh,_=grid(a)
        for c in M[a].get('connections') or []:
            t=c['map'][4:]; o=c['offset']
            if t not in M or t in OFF or c['direction'] not in('up','down','left','right'): continue
            w,h,_=grid(t); OFF[t]=(sp,)+{'up':(dx+o,dy-h),'down':(dx+o,dy+Hh),'left':(dx-w,dy+o),'right':(dx+W,dy+o)}[c['direction']]; Q.append(t)
    return OFF[m]
def cls(m,x,y):
    c,el,b=cell(m,x,y)
    if b=='MB_WATERFALL': return 'F'
    if b in WAT: return 'w'
    if b.startswith('MB_JUMP_') and b[8:] in('SOUTH','NORTH','EAST','WEST'): return {'SOUTH':'v','NORTH':'^','EAST':'>','WEST':'<'}[b[8:]]
    if 'DOOR' in b: return 'D'
    if c: return '#'
    return {'MB_TALL_GRASS':'g','MB_LONG_GRASS':'d','MB_SAND':'s','MB_DEEP_SAND':'s','MB_SAND_CAVE':'s','MB_ASHGRASS':'g','MB_MUDDY_SLOPE':'S'}.get(b,'b' if 'BRIDGE' in b else 'i' if b in('MB_ICE','MB_THIN_ICE','MB_CRACKED_ICE') else '.')
def tiles(sp,x0,y0,x1,y1):
    G=[['#']*(x1-x0+1) for _ in range(y1-y0+1)]
    for m,(s,dx,dy) in list(OFF.items()):
        if s!=sp: continue
        W,Hh,_=grid(m)
        for y in range(max(y0,dy),min(y1,dy+Hh-1)+1):
            for x in range(max(x0,dx),min(x1,dx+W-1)+1): G[y-y0][x-x0]=cls(m,x-dx,y-dy)
    return G
bounds=lambda sp:None
members=lambda sp:[(m,dx,dy) for m,(s,dx,dy) in OFF.items() if s==sp]
centers=lambda sp:[(w['x']+dx,w['y']+dy) for m,dx,dy in members(sp) for w in M[m].get('warp_events') or [] if 'POKEMON_CENTER_1F' in w['dest_map']]
OB={'CUTTABLE_TREE':'c','CUT_TREE':'c','BREAKABLE_ROCK':'r','ROCK_SMASH_ROCK':'r','PUSHABLE_BOULDER':'o'}
obstacles=lambda sp:[(OB[o['graphics_id'][14:]],o['x']+dx,o['y']+dy) for m,dx,dy in members(sp) for o in M[m].get('object_events') or [] if str(o.get('graphics_id',''))[14:] in OB]
NM={'SAFARI':'Safari Zone','MT':'Mt.','SS':'S.S.','CO':'Co.'}
def title(z):
    if z in fix.TITLE: return fix.TITLE[z]
    n=re.sub(r'([A-Za-z])(\d+)$',lambda m:m[0] if re.search(r'B\d*$',m[1]) else m[1]+' '+m[2],NAME.get(z,z)); n=re.sub(r'^(\w+?)_','\\1 ',n); n=n.replace('_',' ')
    n=re.sub(r'(?<=[a-z.])(?=[A-Z])',' ',n); n=re.sub(r'Route(\d+)',r'Route \1',n); n=re.sub(r'\bMt ','Mt. ',n).replace('SSAnne','S.S. Anne').replace('SSTidal','S.S. Tidal').replace('Pokemon','Pokémon').replace('Silph Co','Silph Co.')
    n=re.sub(r'^(\w+ (?:City|Town|Island)) (.+)$',lambda m:m[2] if len(m[2])>7 else m[0],n)
    return n
zoneof=lambda s:s[0]
def blocked(sp,x,y):
    W,Hh,_=grid(sp); return 0<=x<W and 0<=y<Hh and cell(sp,x,y)[0]
togoal=lambda z,x,y:(z,x,y)
def endxy(z,x,y): _,dx,dy=space(z); return x+dx,y+dy
def gymcity(z): return re.match(r'(\w+?_(?:CITY|TOWN|ISLAND))',z)[1]
def isgym(s,c): return s[0].startswith(c+'_GYM')
def tileat(s): return cls(*s[:3])
def hasgrass(z): W,Hh,_=grid(z); return any(cls(z,x,y) in 'gd' for y in range(Hh) for x in range(W))
def spots():
    T={}   # label -> (refs, TMs)
    cur=None
    def item(s):
        m=re.match(r'(TM|HM)_?(\d\d)',s)
        if m: return m[1]+m[2]
        return BYMOVE.get(sq(s[3:]))
    for f in glob.glob(R+'data/maps/*/scripts.inc')+glob.glob(R+'data/scripts/*.inc')+glob.glob(R+'data/*.inc')+glob.glob(R+'data/*.s'):
        for l in open(f,encoding='utf8',errors='replace'):
            m=re.match(r'(\w+)::?',l)
            if m: cur=m[1]; T.setdefault(cur,[set(),set(),set()]); prev=True; continue
            if cur is None or l.strip().startswith(('.string','@')): continue
            for q in re.findall(r'ITEM_((?:TM|HM)\w+)',l):
                if 'checkitem' in l or 'bufferitemname' in l and GAME!='ruby': continue
                i=item(q)
                if i: T[cur][2 if '.2byte' in l else 1].add(i)
            T[cur][0]|=set(re.findall(r'\b([A-Z]\w*_\w+)\b',l))-{cur}
    out=collections.defaultdict(list)
    def reach(a):
        seen={a}; Q=[a]; n=set(); s=set()
        for u in Q:
            if u not in T: continue
            n|=T[u][1]; s|=T[u][2]
            for v in T[u][0]:
                if v in T and v not in seen and len(seen)<150: seen.add(v); Q.append(v)
        return n,s
    for z,d in M.items():
        for o in (d.get('object_events') or [])+(d.get('coord_events') or []):
            sc=o.get('script')
            if not sc or sc not in T: continue
            n,s=reach(sc); ball='ITEM_BALL' in str(o.get('graphics_id',''))
            for i in n: out[i].append((z,o['x'],o['y'],'shop' if 'GAME_CORNER' in z else 'ball' if ball else 'npc'))
            for i in s: out[i].append((z,o['x'],o['y'],'shop'))
        for o in d.get('bg_events') or []:
            m=re.match(r'ITEM_((?:TM|HM)\w+)',str(o.get('item','')))
            if m and item(m[1]): out[item(m[1])].append((z,o['x'],o['y'],'hidden'))
    return {k:list(dict.fromkeys(v)) for k,v in out.items()}
FLY={}
for h in json.loads(D_('src/data/heal_locations.json'))['heal_locations']:
    n=h['id'][14:]
    if re.search('2F|MAYS_HOUSE|SOUTHERN',n): continue
    FLY[h['map'][4:],h['x'],h['y'],0]={'EVER_GRANDE_CITY_POKEMON_LEAGUE':'the Pokémon League','LITTLEROOT_TOWN_BRENDANS_HOUSE':'Littleroot Town','INDIGO_PLATEAU':'the Pokémon League','ROUTE4':'Route 4','ROUTE10':'Route 10','BATTLE_FRONTIER_OUTSIDE_EAST':'the Battle Frontier','BATTLE_TOWER_OUTSIDE':'the Battle Tower'}.get(n,n.replace('_',' ').title())
flyname=lambda s:FLY[s]
def walkall(goals,gyms):
    hit,left=search(FLY,nxt,goals,gyms); o={}
    for k,(d,src,p) in hit.items():
        q=[]
        for s in p: sp,dx,dy=space(s[0]); q.append((sp,s[1]+dx,s[2]+dy,s[0]))
        o[k]=(d,src,q)
    return o,left
_z=zoneof
