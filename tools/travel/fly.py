import sys,json,re,heapq,struct,os,pickle,csv
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','walkthrough'))
from core import P as PLAT,B as BW
OUT=os.environ.get('TRAVEL_OUT','.')+'/'
AB={'surf','fall','climb','bike'}
class G45:
    def __init__(s,g):
        import core; s.c=core; s.gen=g; s.g=core.Plat() if g==4 else core.BW2(); s.W={}
    K={}
    def key(s,z):   # small maps can share one layout: then each zone is its own place
        if z not in s.K:
            S=s.space(z); q={c for r in S.zone for c in r if c}; s.K[z]=s.g.space_id(z) if len(q)>3 else z
        return s.K[z]
    def space(s,z): return s.g.space(s.g.space_id(z))
    def rawwarps(s,z):
        e=s.g.ev(z)
        if s.gen==4: return [(w['x'],w['z'],w['dest_header_id'][11:].lower(),w['dest_warp_id'],w.get('id')) for w in e.get('warp_events',[])]
        o=[]; it=iter(s.g.warps(z))
        for w in e.get('warps',[]) if isinstance(e,dict) else []:
            if 'grid' not in w: o.append(None); continue
            q=next(it); o.append((q[1]+(q[3]-1)//2,q[2]+(q[4]-1)//2,str(w['zone'])[5:].lower(),w['warp']))
        return o
    def door(s,S,x,y,h):
        """can you use the door at x,y from height h? A door under a bridge only opens from the ground"""
        a=S.alt.get((x,y)); return not a or len(a)<2 or abs(h-min(a))<1.5
    def land(s,S,x,y,door=0):
        """walkable (x,y,h) on or next to a door/landing tile"""
        o=[]
        for a,b in ((x,y),(x,y+1),(x,y-1),(x+1,y),(x-1,y)):
            if 0<=a<S.W and 0<=b<S.H and s.c.ok(S.g[b][a],AB): o+=[(a,b,h) for h in S.alt.get((a,b),{0}) if not door or s.door(S,x,y,h)]
        return o
    def warpmap(s,sid,zones):
        if sid not in s.W:
            d={}
            for z in zones:
                for w in s.rawwarps(z):
                    if w: d[w[0],w[1]]=(w[2],w[3])
            s.W[sid]=d
        return s.W[sid]
    def zones_of(s,S,z): 
        o={c for r in S.zone for c in r if c}; o.add(z); return o
    def run(s,z,x,y,lim=2500,goals=None):   # goals {(space key,x,y): name}: the second result is then the way to a tile next to each goal
        g=s.g; S=s.space(z); sid0=s.key(z)
        H=[]; D={}; P={}; n=0; first={}; grass={}; info={sid0:(S,s.warpmap(sid0,s.zones_of(S,z) if sid0!=z else {z}),z)}
        for a,b,h in s.land(S,x,y): heapq.heappush(H,(0,n,sid0,a,b,h)); n+=1; D[sid0,a,b,h]=0
        zp={}
        while H:
            d,_,sid,x,y,h=heapq.heappop(H); k=(sid,x,y,h)
            if D.get(k,1e9)<d: continue
            if d>lim: break
            S,wm,dz=info[sid]; zn=(S.zone[y][x] or dz) if sid!=dz else dz
            if zn not in first: first[zn]=(d,k)
            if goals:
                for a,b in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                    if (sid,a,b) in goals: grass.setdefault(goals[sid,a,b],(d,k))
            elif S.g[y][x] in 'gd' and zn not in grass: grass[zn]=(d,k)
            nx=[]
            for X,Y,H2,c,j in s.c.steps(S,x,y,h,AB,()): nx.append((d+(2 if j else 1),(sid,X,Y,H2)))
            for (a,b) in ((x,y),(x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                w=wm.get((a,b))
                if not w or not s.door(S,a,b,h): continue
                try: 
                    rr=s.rawwarps(w[0]); r=rr[w[1]] if s.gen==5 else next(q for q in rr if q[4]==w[1])
                    if r is None: continue
                    s2=s.key(w[0]); S2=s.space(w[0])
                except Exception: continue
                if s2 not in info: info[s2]=(S2,s.warpmap(s2,s.zones_of(S2,w[0]) if s2!=w[0] else {w[0]}),w[0])
                for a2,b2,h2 in s.land(S2,r[0],r[1],1): nx.append((d+2,(s2,a2,b2,h2)))
                # doors: also the tile below / around the arrival
            for d2,k2 in nx:
                if d2<D.get(k2,1e9): D[k2]=d2; P[k2]=k; n+=1; heapq.heappush(H,(d2,n,*k2))
        def trace(k):
            o=[]; pts=[k]
            while k in P: k=P[k]; pts.append(k)
            pts=pts[::-1]; last=None
            for q in pts:
                S,_,dz=info[q[0]]; zn=(S.zone[q[2]][q[1]] or dz) if q[0]!=dz else dz
                if zn!=last: o.append([zn,q[1],q[2],q[1],q[2],0]); last=zn
                o[-1][3:6]=[q[1],q[2],o[-1][5]+1]
            return o
        return {a:(d,trace(k)) for a,(d,k) in first.items()},{a:(d,trace(k)) for a,(d,k) in grass.items()}
def flies(g):
    if g==4:
        t=open(PLAT+'src/spawn_locations.c').read(); o=[]
        for m in re.finditer(r'MAP_HEADER_(\w+), 0x\w+, 0x\w+, MAP_HEADER_(\w+), (0x\w+), (0x\w+),',t): o.append((m[1].lower().replace('_pokecenter_1f',''),m[2].lower(),int(m[3],16),int(m[4],16)))
        return o
    o=[]
    import glob
    for f in sorted(glob.glob(BW+'res/town_map/*.json')):
        d=json.load(open(f))
        if isinstance(d,dict) and d.get('fly'):
            z=d['zone'][5:].lower(); q=json.load(open(f'{BW}res/field/zones/{z}.json'))['fly']; o.append((z,z,q['x'],q['z']))
    return o
if __name__=='__main__':
    g=int(sys.argv[1]); F=flies(g); part=sys.argv[2:] 
    if part==['list']: print(F); sys.exit()
    a,b=int(part[0]),int(part[1]); G=G45(g); R={}
    for f in F[a::b]:
        try: R[f[0]]=G.run(f[1],f[2],f[3])
        except Exception as e: print(f,repr(e)); continue
        print(f[0],len(R[f[0]][0]),flush=True)
    pickle.dump(R,open(OUT+f'r{g}_{a}.pkl','wb'))
