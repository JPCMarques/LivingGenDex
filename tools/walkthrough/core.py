"""Tile-map builder shared by both games. Reads the decompilations' map data and turns it into small schematic panels."""
import json,struct,glob,os,re,heapq,csv,functools
P=os.environ.get('POKEPLATINUM','../pokeplatinum').rstrip('/')+'/'; B=os.environ.get('POKEBW2','../pokebw2').rstrip('/')+'/'
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
# classes: # blocked, . path, g tall grass, d dark/very tall grass, w water, s sand, n snow, m mud, i ice, b bridge, D door,
# v^<> ledge, F waterfall, C rock climb, S bike slope, B building, ' ' nothing
def title(s): return ' '.join(w if re.match(r'^(TM|HM)\d+$',w) else w.capitalize() for w in s.lower().replace('_',' ').upper().split())
def words(s):
    s=re.sub(r'(?<=[a-z])(?=[A-Z0-9])|(?<=[0-9])(?=[A-Z][a-z])',' ',s); s=re.sub(r'\s*_\s*',' ',s)
    s=re.sub(r'^X(?=[A-Z][a-z])','X ',s); s=re.sub(r'\b(TM|HM) (\d+)',r'\1\2',s)
    return s.replace('Poke Ball','Poké Ball').replace('Parlyz Heal','Paralyze Heal').replace('X Sp Atk','X Sp. Atk').replace('Guard Spec','Guard Spec.').strip()
def species(s):
    n=title(s.replace('SPECIES_','')); return {'Mr Mime':'Mr. Mime','Mime Jr':'Mime Jr.','Porygon Z':'Porygon-Z','Porygon2':'Porygon2','Farfetchd':"Farfetch'd",'Nidoran F':'Nidoran♀','Nidoran M':'Nidoran♂','Ho Oh':'Ho-Oh'}.get(n,n)
class Space:
    def __init__(s,W,H): s.W=W; s.H=H; s.g=[[' ']*W for _ in range(H)]; s.zone=[[None]*W for _ in range(H)]; s.wall={}; s.alt={}; s.lift=(); s.layer={}; s.slip={}; s.hole=set(); s.big=0
class Team(str):   # a trainer's marker text that also carries the party, for mon()
    def __new__(c,t,p): o=str.__new__(c,t); o.mons=p; return o   # trainer() adds .key and .data for stats()
class Game:
    def label(s,d):   # "Class Name (double battle): Species Lv, ..." (walkthrough.js splits this for the team pop-up)
        c=d['class'].replace('TRAINER_CLASS_',''); n=d['name'].strip()
        cl=words(title(re.sub(r'(_SNOW)?(_(M|F|MALE|FEMALE))?(_\d+)?$','',c))).replace('Belle And Pa','Belle & Pa').replace('Pkmn','PKMN')
        k='double' if d.get('double_battle') else str(d.get('battle_style','')).replace('BTL_STYLE_','').lower()
        return Team(cl+(' '+n if n and n not in cl else '')+(f' ({k} battle)' if k in('double','triple','rotation') else '')+': '+s.party(d),d['party'])
    def team(s,R,t):
        d=json.load(open(R+f'res/trainers/data/{t}.json')); o=s.label(d); o.key,o.data=t,d; return o
    def party(s,t): return ', '.join(f"{species(p['species'])} {p['level']}" for p in t['party'])
class Plat(Game):
    key='plat'
    def __init__(s):
        s.G={g['id']:g for g in json.load(open(P+'res/field/maps/groups.json'))}
        s.beh=[m.group(1) for m in (re.match(r'\s+TILE_BEHAVIOR_(\w+)',l) for l in open(P+'include/constants/field/map_tile_behaviors.h')) if m]
        s.pord=[l.strip() for l in open(P+'res/field/props/models/map_prop_models.order') if l.strip()]
    @functools.lru_cache(None)
    def hdr(s,z): return json.load(open(P+f'res/field/maps/{z}/header.json'))
    def space_id(s,z): return s.hdr(z)['mapGroup']
    @functools.lru_cache(None)
    def bbox(s,i):
        n=s.pord[i]; b=open(P+'res/field/props/models/'+(n if n.endswith('nsbmd') else n+'.nsbmd'),'rb').read()
        f=lambda o: struct.unpack('<h',b[o:o+2])[0]/4096
        m=struct.unpack('<I',b[16:20])[0]; d=m+8; e=d+struct.unpack('<H',b[d+6:d+8])[0]; ofn=struct.unpack('<H',b[e+2:e+4])[0]
        mo=struct.unpack('<I',b[e+4:e+8])[0]; nm=b[e+ofn:e+ofn+16].rstrip(b'\0').decode('latin1'); I=m+mo+20
        bs=struct.unpack('<i',b[I+36:I+40])[0]/4096/16
        return nm,[f(I+24+2*k)*bs for k in range(6)]
    def cls(s,v):
        c=v>>15; b=s.beh[v&255]
        if b=='DOOR': return 'D'
        if b in('JUMP_SOUTH','JUMP_NORTH','JUMP_EAST','JUMP_WEST'): return {'JUMP_SOUTH':'v','JUMP_NORTH':'^','JUMP_EAST':'>','JUMP_WEST':'<'}[b]
        if 'WATERFALL' in b: return 'F'
        if b.startswith('ROCK_CLIMB'): return 'C'
        if b.startswith('BIKE_SLOPE') or b.startswith('BIKE_RAMP'): return 'S'
        if b.startswith('WARP_ENTRANCE'): return '.'
        if c: return '#'
        if b in('WATER_SEA','WATER_RIVER'): return 'w'
        if 'BRIDGE' in b: return 'b'
        if b=='VERY_TALL_GRASS': return 'd'
        if 'TALL_GRASS' in b or 'WITH_GRASS' in b: return 'g'
        if b.startswith('SNOW'): return 'n'
        if b.startswith('SAND'): return 's'
        if b.startswith('MUD'): return 'm'
        if b=='ICE': return 'i'
        return '.'
    @functools.lru_cache(None)
    def space(s,gid):
        g=s.G[gid]; H=len(g['maps']); W=len(g['maps'][0]); S=Space(W*32,H*32)
        for my in range(H):
            for mx in range(W):
                n=g['maps'][my][mx]
                if n=='MAP_NONE': continue
                zn=(g['headers'][my][mx][11:].lower() if g.get('headers') and isinstance(g['headers'][0],list) else None)
                b=open(P+'res/field/mapmodels/data/map_data_'+n[4:]+'.bin','rb').read(); ts,ps=struct.unpack('<2I',b[:8])
                for i,v in enumerate(struct.unpack('<1024H',b[16:16+2048])):
                    y,x=my*32+i//32,mx*32+i%32; S.g[y][x]=s.cls(v); S.zone[y][x]=zn
                    bn=s.beh[v&255]
                    if bn.startswith('BLOCK_'): S.wall[(x,y)]=''.join(q for q,k in (('E','EAST'),('W','WEST'),('N','NORTH'),('S','SOUTH')) if k in bn)
                pb=b[16+ts:16+ts+ps]
                for i in range(0,len(pb)-47,48):
                    v=struct.unpack('<12i',pb[i:i+48])
                    nm,bb=s.bbox(v[0]); cx,cz=v[1]/65536+16,v[3]/65536+16; sx,sy,sz=[q/4096 for q in v[7:10]]
                    if bb[4]*sy<2.2 or bb[3]*sx<2.5 or bb[5]*sz<1.5 or re.search(r'tree|bridge|hasi|hashi|yama|iwa|taki|dan|ship|kawa|saku|eff',nm): continue
                    for y in range(round(cz+bb[2]*sz-.2),round(cz+(bb[2]+bb[5])*sz+.2)):
                        for x in range(round(cx+bb[0]*sx-.2),round(cx+(bb[0]+bb[3])*sx+.2)):
                            if 0<=x<32 and 0<=y<32 and S.g[my*32+y][mx*32+x]=='#': S.g[my*32+y][mx*32+x]='B'
        S.alt=s.alt(gid)
        for z,x,y in (('iron_island_b1f_right_room',10,23),('iron_island_b2f_left_room',18,44),('iron_island_b3f',8,11)):   # lifts: platform_lift.c, floors 1 and 9
            if s.hdr(z)['mapGroup']==gid: S.lift={(X,Y) for X in range(x,x+3) for Y in range(y,y+2)}; [S.alt.setdefault(p,set()).update((1,9)) for p in S.lift]
        return S
    @functools.lru_cache(None)
    def alt(s,gid):
        """Floor heights in tiles, {(x, y): {height, ...}}: a tile under a bridge has two. From the BDHC block at the end of each map file."""
        out={}
        for my,r in enumerate(s.G[gid]['maps']):
            for mx,n in enumerate(r):
                if n=='MAP_NONE': continue
                b=open(P+'res/field/mapmodels/data/map_data_'+n[4:]+'.bin','rb').read(); a,p,m,_=struct.unpack('<4I',b[:16]); d=b[16+a+p+m:]
                if d[:4]!=b'BDHC': continue
                np,nn,nc,npl,_,_=struct.unpack('<6H',d[4:16]); o=16
                pts=[struct.unpack('<2i',d[o+8*i:o+8*i+8]) for i in range(np)]; o+=8*np
                nor=[struct.unpack('<3i',d[o+12*i:o+12*i+12]) for i in range(nn)]; o+=12*nn
                con=struct.unpack(f'<{nc}i',d[o:o+4*nc]); o+=4*nc
                for i in range(npl):
                    p1,p2,k,q=struct.unpack('<4H',d[o+8*i:o+8*i+8]); N=nor[k]
                    if not N[1]: continue
                    x0,x1=sorted((pts[p1][0],pts[p2][0])); z0,z1=sorted((pts[p1][1],pts[p2][1]))
                    for y in range(max(0,z0//65536+15),min(32,z1//65536+18)):
                        Z=(y-16)*65536+32768
                        if not z0<=Z<=z1: continue
                        for x in range(max(0,x0//65536+15),min(32,x1//65536+18)):
                            X=(x-16)*65536+32768
                            if x0<=X<=x1: out.setdefault((mx*32+x,my*32+y),set()).add(round(-((N[0]*X+N[2]*Z)/4096+con[q])/N[1]/16,2))
        return out
    @functools.lru_cache(None)
    def ev(s,z):
        try: return json.load(open(P+f'res/field/maps/{z}/events.json'))
        except FileNotFoundError: return {}
    def warps(s,z): return [(w['dest_header_id'][11:].lower(),w['x'],w['z'],1,1) for w in s.ev(z).get('warp_events',[])]
    def marks(s,z):
        out=[]; e=s.ev(z); seen=set()
        for o in e.get('object_events',[]):
            g=o['graphics_id'][14:]; sc=str(o.get('script','')); x,y=o['x'],o['z']; o.setdefault('id','')
            if sc.startswith('VisibleItems_') or o['id'].startswith('LOCALID_ITEM_'):
                nm=words(sc.split('_')[-1]) if sc.startswith('VisibleItems_') else words(title(o['id'][13:]))
                out.append(('i',x,y,nm))
            elif o.get('trainer_type','TRAINER_TYPE_NONE')!='TRAINER_TYPE_NONE':
                t=o.get('trainer') or {}; out.append(('t',x,y,s.trainer((t.get('id') if isinstance(t,dict) else str(t)) or o['id'].replace('LOCALID_',''))))
            elif g in('ROCK_SMASH','CUT_TREE','STRENGTH_BOULDER'): out.append(({'ROCK_SMASH':'r','CUT_TREE':'c','STRENGTH_BOULDER':'o'}[g],x,y,''))
        for b in e.get('bg_events',[]):
            if 'hidden_item' in b:
                f=b['hidden_item'].replace('FLAG_OBTAINED_HIDDEN_','').lower(); z2=z
                f=re.sub('^'+re.escape(z2)+'_','',f)
                for k in sorted(s.zones(),key=len,reverse=True):
                    if f.startswith(k+'_'): f=f[len(k)+1:]; break
                out.append(('h',b['x'],b['z'],words(title(re.sub(r'_\d$','',f)))))
        return out
    @functools.lru_cache(None)
    def zones(s): return [os.path.basename(os.path.dirname(p)) for p in glob.glob(P+'res/field/maps/*/header.json')]
    def trainer(s,t):
        return s.team(P,re.sub('^trainer_','',t.lower()))
class BW2(Game):
    key='bw2'
    def __init__(s):
        s.pb={}
        for i in('exterior','interior'):
            for f in glob.glob(B+f'res/field/props/{i}/models/*/*/data.json'):
                s.pb.setdefault(json.load(open(f))['res_id'],f.replace('data.json','model.glb'))
        t=open(B+'src/field/map/map_chunk_height.c').read(); I=lambda n:[int(v,16) for v in re.findall(r'-?0x[0-9a-f]+',re.search(n+r'\[\] = \{(.*?)\};',t,re.S)[1])]
        v=I('MAP_HEIGHT_SLOPE_TABLE'); s.slope=[v[i:i+3] for i in range(0,len(v),3)]; s.off=I('MAP_HEIGHT_OFFSET_TABLE')
    def height(s,r,sp):
        """Floor height (in tiles) at the middle of a tile: FieldChunkAccessor_GetTerrainCore. A split tile's middle is on its second plane."""
        X,Z=(int(r['x'])*16+8-256),(int(r['z'])*16+8-256)
        if 'shape' in r:
            if r['shape']=='0': n,o=s.slope[int(r['slope'])],s.off[int(r['offset'])]
            elif r['shape']=='2': q=sp[int(r['offset'])]; n,o=s.slope[int(q['slope1'])],s.off[int(q['offset1'])]
            else: return 0
        else: n,o=[int(r['normal1_'+k]) for k in 'xyz'],int(r['offset1'])
        return round(-(o+n[0]*X-n[2]*Z)/n[1]/16,2) if n[1] else 0
    @functools.lru_cache(None)
    def zn(s,z): return json.load(open(B+f'res/field/zones/{z}.json'))
    def space_id(s,z): return s.zn(z)['matrix']
    @functools.lru_cache(None)
    def bbox(s,i):
        p=s.pb.get(i)
        if not p: return '',None
        b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); lo=[1e9]*3;hi=[-1e9]*3
        sc=next((q['scale'] for q in j['nodes'] if q.get('scale')),[1,1,1])
        for m in j['meshes']:
            for q in m['primitives']:
                a=j['accessors'][q['attributes']['POSITION']]
                if 'min' in a:
                    for k in range(3): lo[k]=min(lo[k],a['min'][k]*sc[k]);hi[k]=max(hi[k],a['max'][k]*sc[k])
        return p.split('/')[-2],(lo,hi)
    def cls(s,v):
        f=v>>16;k=v&0xffff
        if k in(0x72,0x73,0x74,0x75): return {0x72:'>',0x73:'<',0x74:'^',0x75:'v'}[k]
        if k==0x40: return 'F'
        if k in(0x41,0x44): return 'w'   # surf edge: the shore tile you hop over
        if f&1: return '#'
        if k in(0x3d,0x3e,0x3f,0x42,0x43,0x94,0x95,0x96,0x97): return 'w'
        if k in(4,5,0x21): return 'g'
        if k in(6,7,8,9,0x22): return 'd'
        if k in(0xb,0xc,0x19,0x23): return 's'
        if k==0x20: return 'b'
        if k in(0xe,0xf): return 'n'
        if k==0x1c: return 'm'
        if k in(0x10,0x18): return 'i'
        return '.'
    @functools.lru_cache(None)
    def space(s,gid):
        m=json.load(open(B+'res/field/matrices/'+gid[11:].lower()+'.json')); M=m['maps']; H=len(M); W=len(M[0]); S=Space(W*32,H*32); S.norail=0; S.big=1
        Z=m.get('zones')
        for my in range(H):
            for mx in range(W):
                n=M[my][mx]
                if not n: continue
                d=B+'res/field/maps/models/'+n[10:].lower()+'/'
                ts=[t for t in (d+'terrain_0.csv',d+'terrain_1.csv') if os.path.exists(t)]
                if not ts: S.norail+=1; continue
                zn=Z[my][mx] if Z else None; zn=zn and zn[5:].lower()
                for li,t in enumerate(ts):
                    u=t.replace('.csv','_splits.csv'); sp=list(csv.DictReader(open(u))) if os.path.exists(u) else []
                    for r in csv.DictReader(open(t)):
                        x,y=mx*32+int(r['x']),my*32+int(r['z'])
                        if y>=S.H or x>=S.W: continue
                        c=s.cls(int(r['tile_type'])); S.zone[y][x]=zn
                        if li==0 or S.g[y][x] in '# ': S.g[y][x]=c
                        k=int(r['tile_type'])&0xffff
                        if len(ts)>1 and int(r['tile_type'])&0xff==0xff: continue   # no floor on this layer
                        h=s.height(r,sp); S.alt.setdefault((x,y),set()).add(h); w=''
                        if k==0x1d: S.hole.add((x,y)); c=S.g[y][x]='.'   # Strength hole: only walkable once a boulder fills it
                        if 0x76<=k<=0x79: S.slip[(x,y)]={0x76:(-1,0),0x77:(1,0),0x78:(0,1),0x79:(0,-1)}[k]   # slides you back: no way against it
                        if 0x51<=k<=0x58: w=S.wall[(x,y)]={0x51:'E',0x52:'W',0x53:'N',0x54:'S',0x55:'NE',0x56:'NW',0x57:'SE',0x58:'SW'}[k]
                        if len(ts)>1: S.layer.setdefault((x,y,h),(c,w))
                b=open(d+'model.glb','rb').read(); q=struct.unpack('<I',b[12:16])[0]
                for o in json.loads(b[20:20+q])['nodes']:
                    mm=re.match(r'bw2_prop_\d+_id_(\d+)',o.get('name',''))
                    if not mm: continue
                    nm,bb=s.bbox(int(mm.group(1))); t=o.get('translation',[0,0,0])
                    if not bb or re.search(r'tree|bridge|hashi|rock|stone|fence|ship|plant|sign|cliff|water|fall|mt|yama|gake|iwa|clif|mount',nm): continue
                    lo,hi=bb
                    if hi[0]-lo[0]>320 or hi[2]-lo[2]>256 or (hi[1]-lo[1])<34 or hi[0]-lo[0]<40 or hi[2]-lo[2]<24: continue
                    for y in range(round((t[2]+lo[2])/16+16+.2),round((t[2]+hi[2])/16+16+.2)):
                        for x in range(round((t[0]+lo[0])/16+16-.2),round((t[0]+hi[0])/16+16+.2)):
                            if 0<=x<32 and 0<=y<32 and S.g[my*32+y][mx*32+x]=='#': S.g[my*32+y][mx*32+x]='B'
        return S
    @functools.lru_cache(None)
    def ev(s,z):
        try: return json.load(open(B+f'res/field/events/{z}.json'))
        except FileNotFoundError: return {}
    def warps(s,z):
        out=[]
        for w in s.ev(z).get('warps',[]):
            g=w['grid'] if 'grid' in w else None
            if not g: continue
            out.append(((w['zone'] or '')[5:].lower() if isinstance(w['zone'],str) else str(w['zone']),int((g['x'])//16),int(g['z']//16),g.get('width',1),g.get('height',1)))
        return out
    def marks(s,z):
        out=[]; e=s.ev(z)
        for o in e.get('npcs',[]):
            g=o.get('grid'); 
            if not g: continue
            x,y=g['x'],g['z']; sc=o['script']
            if isinstance(sc,dict) and 'trainer' in sc:
                if not sc.get('second'): out.append(('t',x,y,s.trainer(sc['trainer'][8:].lower())))
            elif str(sc).startswith('ItemBall_'): out.append(('i',x,y,words(re.sub(r'\d$','',str(sc).split('_')[-1]) if not re.search(r'(TM|HM)\d+$',str(sc)) else str(sc).split('_')[-1])))
            elif 'StrengthBoulder' in str(sc): out.append(('o',x,y,''))
            elif 'CUT' in o['model']: out.append(('c',x,y,''))
        for b in e.get('bg_events',[]):
            if str(b['script']).startswith('HiddenItem_') and b.get('grid'): out.append(('h',b['grid']['x'],b['grid']['y'],words(re.sub(r'\d$','',str(b['script']).split('_')[-1]))))
        return out
    def trainer(s,t):
        return s.team(B,t)

COST={'.':1,'s':1,'b':1,'n':1.2,'m':1.6,'g':2.2,'d':2.6,'w':1.6,'i':1,'S':1,'D':1,'F':2,'C':2}
OPP={(0,1):('S','N'),(0,-1):('N','S'),(1,0):('E','W'),(-1,0):('W','E')}
def ok(c,ab): return c in '.sbnmgdiD' or (c=='w' and 'surf' in ab) or (c=='F' and 'fall' in ab) or (c=='C' and 'climb' in ab) or (c=='S' and 'bike' in ab)
def nbrs(S,x,y,ab,extra=()):
    for (dx,dy),(a,b) in OPP.items():
        X,Y=x+dx,y+dy
        if not(0<=X<S.W and 0<=Y<S.H): continue
        if a in S.wall.get((x,y),'') or b in S.wall.get((X,Y),''): continue
        c=S.g[Y][X]
        if c in 'v^<>' and {'v':(0,1),'^':(0,-1),'<':(-1,0),'>':(1,0)}[c]==(dx,dy):
            X+=dx;Y+=dy
            if 0<=X<S.W and 0<=Y<S.H and ok(S.g[Y][X],ab): yield X,Y,2
            continue
        if ok(c,ab) or (X,Y) in extra: yield X,Y,COST.get(c,1)
STEP=1.25   # the game blocks a step up or down of 20 units (1.25 tiles) or more
def near(S,x,y,h):
    c=S.alt.get((x,y)); return min(c,key=lambda q:abs(q-h)) if c else h
def steps(S,x,y,h,ab,ex=()):
    """Neighbours of a tile at a height: (x, y, height, cost, class). Two-layer tiles have their own class and walls per layer."""
    at=lambda X,Y,H:S.layer.get((X,Y,H)) or (S.g[Y][X],S.wall.get((X,Y),''))
    c0,w0=at(x,y,h); free='CF'
    for (dx,dy),(p,q) in OPP.items():
        X,Y=x+dx,y+dy
        if not(0<=X<S.W and 0<=Y<S.H): continue
        H=near(S,X,Y,h); c,w=at(X,Y,H)
        if p in w0 or q in w or S.slip.get((X,Y))==(dx,dy): continue
        if c in 'v^<>':
            if {'v':(0,1),'^':(0,-1),'<':(-1,0),'>':(1,0)}[c]!=(dx,dy): continue
            X+=dx; Y+=dy
            if not(0<=X<S.W and 0<=Y<S.H): continue
            H=near(S,X,Y,H-.5); c=at(X,Y,H)[0]
            if ok(c,ab): yield X,Y,H,2,1
            continue
        if not(ok(c,ab) or (X,Y) in ex) or abs(H-h)>=STEP and c not in free and c0 not in free: continue
        yield X,Y,H,COST.get(c,1),0
def walk(S,a,b,ab,avoid={},boulders=(),rocks=(),solid=(),cap=3000000):
    """Shortest walk that knows floor heights (so it can't hop off a bridge) and, with boulders, pushes them the way Strength does.
    Returns (tiles, pushes [(from, to)])."""
    n2=range(1+S.big); cells=lambda r:{(r[0]+i,r[1]-j) for i in n2 for j in n2}   # Black 2's boulders cover 2x2 tiles, up and right of their position
    ex={a,b}; boulders=frozenset(boulders); rocks=frozenset(rocks); solid=set(solid)-ex
    est={}
    if boulders:   # distance to the goal with no boulders in the way: keeps the search short
        rev={}; q=[(*a,h) for h in S.alt.get(a,{0})]; seen=set(q); end=[]
        for u in q:
            if u[:2]==b: end.append(u)
            for X,Y,H,_,_ in steps(S,*u,ab,ex):
                if (X,Y) in solid: continue
                rev.setdefault((X,Y,H),[]).append(u)
                if (X,Y,H) not in seen: seen.add((X,Y,H)); q.append((X,Y,H))
        full={u:0 for u in end}; q=list(end)
        for u in q:
            for v in rev.get(u,()):
                if v not in full: full[v]=full[u]+1; q.append(v)
        for (x,y,h),n in full.items(): est[(x,y)]=min(n,est.get((x,y),n))
        if a not in est: return None,[]
    D={}; pr={}; Q=[]; n=0
    for h in S.alt.get(a,{0}): u=(*a,h,boulders,rocks); D[u]=0; heapq.heappush(Q,(est.get(a,0),n,u)); n+=1
    done=set(); drop={}
    while Q and len(done)<cap:
        _,_,u=heapq.heappop(Q)
        if u in done: continue
        done.add(u); x,y,h,R,K=u; d=D[u]
        if (x,y)==b:
            p=[u]
            while p[-1] in pr: p.append(pr[p[-1]])
            p=p[::-1]; t=[]
            for q in p:
                if not t or t[-1]!=q[:2]: t.append(q[:2])
            return t,[(next(iter(i[3]-j[3])),next(iter(j[3]-i[3]))) if j[3]-i[3] else drop[(j,)] for i,j in zip(p,p[1:]) if i[3]!=j[3]]
        if (x,y) in S.lift:
            for k in S.alt[(x,y)]:
                v=(x,y,k,R,K)
                if d+3<D.get(v,1e9): D[v]=d+3; pr[v]=u; n+=1; heapq.heappush(Q,(d+3+est.get((x,y),0),n,v))
        for X,Y,h2,c,jump in steps(S,x,y,h,ab,ex):
            if (X,Y) in S.hole and ('f',X,Y) not in K: continue
            if (X,Y) in solid or boulders and (X,Y) not in est: continue
            R2,K2=R,K; c+=avoid.get((X,Y),0)
            if (X,Y) in K: K2=K-{(X,Y)}; c+=4
            r=(X,Y) if (X,Y) in R else next((q for q in R if (X,Y) in cells(q)),None) if S.big else None
            if r:
                if jump: continue
                dx,dy=X-x,Y-y; T=(r[0]+dx,r[1]+dy); lead=cells(T)-cells(r); oc=set().union(*[cells(q) for q in R if q!=r]) if len(R)>1 else ()
                if S.big and lead<=S.hole and not any(('f',*q) in K for q in lead):   # drops into the hole
                    v=(x,y,h,R-{r},K|{('f',*q) for q in cells((r[0]+2*dx,r[1]+2*dy))}); drop[(v,)]=(r,T)
                elif any(q in oc or q in K or q in solid or q in S.hole or q==b or not(0<=q[0]<S.W and 0<=q[1]<S.H) or not ok(S.g[q[1]][q[0]],()) or abs(near(S,*q,h2)-h2)>=STEP for q in lead): continue
                else: v=(x,y,h,R-{r}|{T},K)
                c=2
            else: v=(X,Y,h2,R2,K2)
            if d+c<D.get(v,1e9): D[v]=d+c; pr[v]=u; n+=1; heapq.heappush(Q,(d+c+est.get(v[:2],0),n,v))
    return None,[]
def path(S,a,b,ab,avoid={},region=None):
    if S.alt: return walk(S,a,b,ab,avoid)[0]
    ex={a,b}; D={a:0}; pr={}; h=[(0,a,None)]; done=set()
    while h:
        d,u,_=heapq.heappop(h)
        if u in done: continue
        done.add(u)
        if u==b:
            r=[u]
            while u in pr: u=pr[u]; r.append(u)
            return r[::-1]
        for X,Y,c in nbrs(S,*u,ab,ex):
            if region and (X,Y) not in region: continue
            nd=d+c+(avoid[(X,Y)] if (X,Y) in avoid else 0)
            if nd<D.get((X,Y),1e9): D[(X,Y)]=nd; pr[(X,Y)]=u; heapq.heappush(h,(nd,(X,Y),0))
    return None
def flood(S,seeds,ab=('surf','fall','climb','bike')):
    seen=set(seeds); st=list(seeds)
    while st:
        u=st.pop()
        for X,Y,_ in nbrs(S,*u,ab):
            if (X,Y) not in seen: seen.add((X,Y)); st.append((X,Y))
        # ledges: walk back up as well, so ground above a ledge counts as reachable
        for (dx,dy) in OPP:
            X,Y=u[0]+dx,u[1]+dy
            if 0<=X<S.W and 0<=Y<S.H and S.g[Y][X] in 'v^<>':
                X+=dx;Y+=dy
                if 0<=X<S.W and 0<=Y<S.H and ok(S.g[Y][X],ab) and (X,Y) not in seen: seen.add((X,Y)); st.append((X,Y))
    return seen
