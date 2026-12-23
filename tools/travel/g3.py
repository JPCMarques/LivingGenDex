import json,struct,heapq,glob,re,pickle,os
R=os.environ.get('POKEEMERALD','../pokeemerald').rstrip('/')+'/'; OUT=os.environ.get('TRAVEL_OUT','.')+'/'
L={l['id']:l for l in json.load(open(R+'data/layouts/layouts.json'))['layouts'] if 'id' in l}
MB=[m[1] for m in re.finditer(r'^\s+(MB_\w+)\s*,',open(R+'include/constants/metatile_behaviors.h').read(),re.M)]
hd=open(R+'src/data/tilesets/headers.h').read(); mt=open(R+'src/data/tilesets/metatiles.h').read()
def attrs(ts):
    a=re.search(r'const struct Tileset '+ts+r'\s*=\s*\{(.*?)\};',hd,re.S)[1]; n=re.search(r'\.metatileAttributes = (\w+)',a)[1]
    b=open(R+re.search(n+r'\[\] = INCBIN_U16\("([^"]+)"\)',mt)[1],'rb').read(); return struct.unpack(f'<{len(b)//2}H',b)
C={}
def at(ts):
    if ts not in C: C[ts]=attrs(ts)
    return C[ts]
M={}; 
for f in glob.glob(R+'data/maps/*/map.json'):
    d=json.load(open(f)); 
    if d.get('layout') in L: M[d['id']]=d
G={}
def grid(m):
    if m not in G:
        l=L[M[m]['layout']]; b=open(R+l['blockdata_filepath'],'rb').read(); v=struct.unpack(f'<{len(b)//2}H',b); W,H=l['width'],l['height']; p,s=at(l['primary_tileset']),at(l['secondary_tileset'])
        g=[]
        for q in v[:W*H]:
            k=q&0x3ff; a=(p[k] if k<512 else s[k-512]) if (k<512 and k<len(p)) or (k>=512 and k-512<len(s)) else 0
            g.append(((q>>10)&3,q>>12,MB[a&0xff]))
        G[m]=(W,H,g)
    return G[m]
WAT={'MB_POND_WATER','MB_INTERIOR_DEEP_WATER','MB_DEEP_WATER','MB_SOOTOPOLIS_DEEP_WATER','MB_OCEAN_WATER','MB_NO_SURFACING','MB_WATERFALL','MB_EASTWARD_CURRENT','MB_WESTWARD_CURRENT','MB_NORTHWARD_CURRENT','MB_SOUTHWARD_CURRENT'}
DIR={'S':(0,1),'N':(0,-1),'E':(1,0),'W':(-1,0)}
def loc(m,x,y):
    W,H,_=grid(m)
    if 0<=x<W and 0<=y<H: return m,x,y
    for c in M[m].get('connections') or []:
        t=c['map']
        if t not in M: continue
        w,h,_=grid(t); d=c['direction']; o=c['offset']
        if d=='up' and y<0 and 0<=x-o<w: return t,x-o,h+y
        if d=='down' and y>=H and 0<=x-o<w: return t,x-o,y-H
        if d=='left' and x<0 and 0<=y-o<h: return t,w+x,y-o
        if d=='right' and x>=W and 0<=y-o<h: return t,x-W,y-o
def cell(m,x,y): W,H,g=grid(m); return g[y*W+x]
IMP={'E':('EAST',),'W':('WEST',),'N':('NORTH',),'S':('SOUTH',)}
def imp(b,d): 
    if b=='MB_IMPASSABLE_SOUTH_AND_NORTH': return d in 'NS'
    if b=='MB_IMPASSABLE_WEST_AND_EAST': return d in 'EW'
    return b.startswith('MB_IMPASSABLE_') and IMP[d][0] in b
def nb(m,x,y,e):
    b0=cell(m,x,y)[2]
    for d,(dx,dy) in DIR.items():
        q=loc(m,x+dx,y+dy)
        if not q: continue
        c,el,b=cell(*q)
        J='MB_JUMP_'+{'S':'SOUTH','N':'NORTH','E':'EAST','W':'WEST'}[d]
        if b==J:
            r=loc(m,x+2*dx,y+2*dy)
            if r and not cell(*r)[0]: yield (*r,cell(*r)[1] or e),2
            continue
        if b.startswith('MB_JUMP_') or imp(b0,d) or imp(b,{'S':'N','N':'S','E':'W','W':'E'}[d]): continue
        if c: continue
        w,w0=b in WAT,b0 in WAT
        if w!=w0: ok=True   # surf on / off
        else: ok= el in (0,15) or e in(0,) or el==e
        if w and not w0 and e not in (3,0) : ok=False
        if w0 and not w and el not in (3,0): ok=False
        if ok: yield (*q,e if el==15 else (el or 0)),1
def run(m,x,y,lim=1800,goals=None):   # goals {(map,x,y): name}: the second result is then the way to a tile next to each goal
    H=[(0,0,(m,x,y,3))]; D={H[0][2]:0}; P={}; n=0; F={}; gr={}
    while H:
        d,_,k=heapq.heappop(H)
        if D[k]<d: continue
        if d>lim: break
        m,x,y,e=k; F.setdefault(m,(d,k)); b=cell(m,x,y)[2]
        if goals:
            for a,b2 in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                if (m,a,b2) in goals: gr.setdefault(goals[m,a,b2],(d,k))
        elif b in('MB_TALL_GRASS','MB_LONG_GRASS'): gr.setdefault(m,(d,k))
        N=list(nb(m,x,y,e))
        for w in M[m].get('warp_events') or []:
            if abs(w['x']-x)+abs(w['y']-y)<=1:
                t=w['dest_map']
                if t in M and str(w['dest_warp_id']).isdigit() and int(w['dest_warp_id'])<len(M[t]['warp_events']):
                    r=M[t]['warp_events'][int(w['dest_warp_id'])]
                    if 0<=r['x']<grid(t)[0] and 0<=r['y']<grid(t)[1]: N.append(((t,r['x'],r['y'],0),2))
        for q,c in N:
            if d+c<D.get(q,1e9): D[q]=d+c; P[q]=k; n+=1; heapq.heappush(H,(d+c,n,q))
    def tr(k):
        pts=[k]
        while k in P: k=P[k]; pts.append(k)
        o=[]
        for q in pts[::-1]:
            if not o or o[-1][0]!=q[0]: o.append([q[0],q[1],q[2],q[1],q[2],0])
            o[-1][3:6]=[q[1],q[2],o[-1][5]+1]
        return o
    return {a:(d,tr(k)) for a,(d,k) in F.items()},{a:(d,tr(k)) for a,(d,k) in gr.items()}
if __name__=='__main__':
    hl={h['id']:h for h in json.load(open(R+'src/data/heal_locations.json'))['heal_locations']}
    src=open(R+'src/region_map.c').read(); O={}
    for q in re.finditer(r'\[MAPSEC_(\w+)\] = \{MAP_GROUP\((\w+)\), MAP_NUM\(\w+\), (HEAL_LOCATION_\w+)\}',src):
        if q[3]=='HEAL_LOCATION_NONE': continue
        h=hl[q[3]] if 'HOUSE' not in q[3] else {'map':'MAP_LITTLEROOT_TOWN','x':5,'y':9}
        O[q[1]]=run(h['map'],h['x'],h['y']); print(q[1],h['map'],len(O[q[1]][0]),flush=True)
    for k in hl:
        if 'POKEMON_LEAGUE' in k or 'BATTLE_FRONTIER' in k: h=hl[k]; O[k[14:]]=run(h['map'],h['x'],h['y']); print(k)
    pickle.dump(O,open(OUT+'r3.pkl','wb'))
