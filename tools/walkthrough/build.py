from core import *
import math
def rail_space(g,name):
    """Castelia-type cities have no tile grid: the player walks on rails. Put the rails' tiles on a grid."""
    d=json.load(open(B+f'res/field/rails/{name}.json')); m=json.load(open(B+f'res/field/matrices/{name}.json'))['maps']
    xs=[p['position']['x']/65536 for p in d['points']]; zs=[p['position']['z']/65536 for p in d['points']]; S=Space(int(max(xs))+16,int(max(zs))+16); S.g=[['#']*S.W for _ in range(S.H)]; S.norail=0
    P_=[(p['position']['x']/65536,p['position']['z']/65536) for p in d['points']]
    def at(li,f,s):
        L=d['lines'][li]; a,b=P_[L['point_a']],P_[L['point_b']]; n=max(1,L['length']); t=f/max(1,len(L['tiles'])-1 or 1)
        c=d['curves'][L['curve']] if L['curve'] is not None else None
        if c and 'slerp' in c['kind']:
            cx,cz=c['center']['x']/65536,c['center']['z']/65536
            a0,a1=math.atan2(a[1]-cz,a[0]-cx),math.atan2(b[1]-cz,b[0]-cx); r0,r1=math.hypot(a[0]-cx,a[1]-cz),math.hypot(b[0]-cx,b[1]-cz)
            da=(a1-a0+math.pi)%(2*math.pi)-math.pi; th=a0+da*t; r=r0+(r1-r0)*t; x,z=cx+r*math.cos(th),cz+r*math.sin(th); sg=1 if da>0 else -1; dx,dz=-math.sin(th)*sg,math.cos(th)*sg
        else:
            x,z=a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t; h=math.hypot(b[0]-a[0],b[1]-a[1]) or 1; dx,dz=(b[0]-a[0])/h,(b[1]-a[1])/h
        return x-dz*s,z+dx*s
    for li,L in enumerate(d['lines']):
        w=len(L['tiles'][0]); n=len(L['tiles'])
        for i in range(n):
            for j in range(w):
                c=g.cls(int(L['tiles'][i][j],16)); c='.' if c not in '#w' else c
                for fi in(0,.34,.67):
                    for fj in(-.33,0,.33):
                        x,z=at(li,min(n-1,i+fi),j-(w-1)/2+fj); x,z=int(x),int(z)
                        if 0<=x<S.W and 0<=z<S.H and (S.g[z][x]=='#' ): S.g[z][x]=c
    S.at=at; S.lines=d['lines']; S.pts=P_
    return S
def rle(s):
    return re.sub(r'(.)\1+',lambda m:m.group(1)+(str(len(m.group(0))) if len(m.group(0))>1 else ''),s)
class Ctx:
    def __init__(s,g): s.g=g; s.err=[]; s.pushes={}
    def anchor(s,zones,a,prev=None,S=None):
        z=zones[0]
        if isinstance(a,tuple): return a
        m=re.match(r'(?:(\w+))?@(\d+),(\d+)$',a)
        if m: return int(m.group(2)),int(m.group(3))
        if '|' in a:
            p,q=a.split('|'); c=[]
            for y in range(S.H):
                for x in range(S.W):
                    if S.zone[y][x]==p and S.g[y][x] not in '#B ':
                        for dx,dy in OPP:
                            X,Y=x+dx,y+dy
                            if 0<=X<S.W and 0<=Y<S.H and S.zone[Y][X]==q and S.g[Y][X] not in '#B ': c.append((x,y))
            if not c: raise ValueError('no border '+a)
            if prev: return min(c,key=lambda t:abs(t[0]-prev[0])+abs(t[1]-prev[1]))
            return c[len(c)//2]
        n=0
        if '#' in a: a,n=a.split('#'); n=int(n)
        if '>' in a: z,a=a.split('>')
        for zz in ([z] if '>' in a or z!=zones[0] else zones):
            w=[t for t in s.g.warps(zz) if t[0]==a]
            if w: t=w[n]; return t[1]+(t[3]-1)//2,t[2]+(t[4]-1)//2
        for zz in zones:
            for o in s.g.ev(zz).get('object_events' if s.g.key=='plat' else 'npcs',[]):
                k=o.get('id','') if s.g.key=='plat' else str(o['script'])
                if isinstance(k,str) and k.lower().endswith(a.lower()):
                    return (o['x'],o['z']) if s.g.key=='plat' else (o['grid']['x'],o['grid']['z'])
        raise ValueError(f'anchor {a} in {zones}')
    def panel(s,pid,t,zones,route=(),pins=(),ab=('surf','bike'),pad=2,crop=None,labels=True,seeds=(),hide='',only=None,fit=0):
        """route: list of legs, each a list of anchors; pins: [(anchor,text)]"""
        g=s.g; zones=zones.split(); S=g.space(g.space_id(zones[0])) if not (g.key=='bw2' and zones[0] in RAIL) else rail(zones[0])
        over=S.zone and any(z for r in S.zone for z in r if z) and len(set(z for r in S.zone for z in r))>1
        inz=(lambda x,y:S.zone[y][x] in zones) if over else (lambda x,y:True)
        W=[(w,z) for z in zones for w in g.warps(z)] if zones[0] not in RAIL else []
        sd=set()
        for (d,x,y,w,h),z in W:
            for X in range(x,x+w):
                for Y in range(y,y+h):
                    if 0<=X<S.W and 0<=Y<S.H and inz(X,Y): sd.add((X,Y))
        paths=[]; av={}
        for z in zones:
            for k,x,y,n in g.marks(z):
                if k in 'rcot': av[(x,y)]=60 if k!='t' else 25
        for leg in route:
            pts=[]; prev=None; a2=set(ab)
            for a in leg:
                if isinstance(a,str) and a[0] in '+-' : (a2.add if a[0]=='+' else a2.discard)(a[1:]); continue
                p=s.anchor(zones,a,prev,S)
                if prev:
                    if 'push' in a2:
                        M=[m for z in zones for m in g.marks(z)]; at=lambda k:{(m[1],m[2]) for m in M if m[0] in k}
                        r,ps=walk(S,prev,p,a2,{},at('o'),at('r'),at('it')); s.pushes.setdefault(pid,[]).extend(ps)
                    else: r=path(S,prev,p,a2,av)
                    if not r: s.err.append(f'{pid}: no path {prev}->{p} ({a})'); prev=p; pts and paths.append(pts); pts=[]; continue
                    pts+=r if not pts else r[1:]
                else: pts=[p]
                prev=p
            if len(pts)>1: paths.append(pts)
        for p_ in paths: sd|=set(p_)
        if zones[0] not in RAIL:
            for z in zones:
                for k,x,y,n in g.marks(z):
                    if k in 'iht' and 0<=x<S.W and 0<=y<S.H:
                        for X,Y in ((x,y),(x,y+1),(x+1,y),(x-1,y),(x,y-1)):
                            if 0<=X<S.W and 0<=Y<S.H and inz(X,Y) and ok(S.g[Y][X],('surf','bike')): sd.add((X,Y)); break
        for a in seeds: sd.add(s.anchor(zones,a,None,S))
        if zones[0] in RAIL: reach={(x,y) for y in range(S.H) for x in range(S.W) if S.g[y][x]!='#'}
        else:
            reach=flood(S,sd); reach={p for p in reach if inz(*p)}
        P_=[(s.anchor(zones,q[0],None,S),)+tuple(q[1:]) for q in pins]
        if s.pushes.get(pid):   # number the boulder pushes between the first pin (where you arrive) and the rest
            st=[]
            for a,b in s.pushes[pid]:
                d=(b[0]-a[0],b[1]-a[1])
                if st and st[-1][2]==a and st[-1][1]==d: st[-1][2]=b; st[-1][3]+=1
                else: st.append([a,d,b,1])
            c2=.5 if S.big else 0   # centre of a 2x2 boulder
            into=lambda b:S.big and any((b[0]+i,b[1]-j) in S.hole for i in (0,1) for j in (0,1))
            P_[1:1]=[((a[0]+c2,a[1]-c2),'Push '+{(0,1):'down',(0,-1):'up',(1,0):'right',(-1,0):'left'}[d]+(f' {n}×' if n>1 else '')+(', into the hole' if into(b) else '')) for a,d,b,n in st]
        if fit:   # crop to the route
            X=[p[0] for q in paths for p in q]+[q[0][0] for q in P_]; Y=[p[1] for q in paths for p in q]+[q[0][1] for q in P_]
            crop=tuple(map(int,(max(0,min(X)-fit),max(0,min(Y)-fit),min(S.W-1,max(X)+fit),min(S.H-1,max(Y)+fit))))
        if crop: x0,y0,x1,y1=crop
        else:
            xs=[p[0] for p in reach]; ys=[p[1] for p in reach]
            x0,x1,y0,y1=max(0,min(xs)-pad),min(S.W-1,max(xs)+pad),max(0,min(ys)-pad-1),min(S.H-1,max(ys)+pad)
        if S.big and P_: y0=min(y0,int(min(q[0][1] for q in P_))-max(2,round((x1-x0+1)*.08)))   # room for the pin of a door in the top row, on phones too
        near=set()
        for (x,y) in reach:
            for dx in range(-3,4):
                for dy in range(-4,3): near.add((x+dx,y+dy))
        rows=[]
        for y in range(y0,y1+1):
            r=''
            for x in range(x0,x1+1):
                if y<0: r+='#'; continue
                c='O' if (x,y) in S.hole else S.g[y][x]
                if not over or S.zone[y][x] in zones or (x,y) in reach or 1:
                    if c in 'Dv^<>CFS': c=c if ((x,y) in near and inz(x,y)) else '#'
                    elif c=='B': c='B' if (x,y) in near else '#'
                    elif c==' ': c='#'
                    elif c!='#' and (x,y) not in reach: c='#' if c!='w' or not ((x,y) in near) else 'w'
                r+=c
            rows.append(r)
        mk=[]; seen=set()
        if zones[0] in RAIL: mk+=[]
        for z in zones:
            for k,x,y,n in g.marks(z):
                if k in hide or not(x0<=x<=x1 and y0<=y<=y1) or (k,x,y) in seen or not inz(x,y): continue
                if k=='t' and only is None and 0: continue
                seen.add((k,x,y)); mk.append([k,x-x0,y-y0,n] if k!='o' or not S.big else [k,x-x0+.5,y-y0-.5,n])
        for (d,x,y,w,h),z in W:
            if not(x0<=x<=x1 and y0<=y<=y1): continue
            k='P' if re.search(r'pokecenter_1f|pokemon_center',d) else 'M' if d.endswith('_mart') else 'G' if re.search(r'_gym(_entrance_room|_room_1|_2)?$',d) and 'dp_gym' not in d and 'gym' not in z else None
            if k and (k,x,y) not in seen: seen.add((k,x,y)); mk.append([k,x-x0,y-y0,''])
        lab=[]
        if over and labels and len(zones)>1:
            for z in zones:
                q=[p for p in reach if S.zone[p[1]][p[0]]==z and x0<=p[0]<=x1 and y0<=p[1]<=y1]
                if len(q)<20: continue
                mx=sorted(p[0] for p in q)[len(q)//2]; my=sorted(p[1] for p in q)[len(q)//2]
                lab.append([mx-x0,my-y0,NAMES.get(z,re.sub(r' (North|South|East|West|Outside)$','',title(z)))])
        rt=[]
        for p in paths:
            q=[p[0]]
            for i in range(1,len(p)-1):
                if (p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])!=(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1]): q.append(p[i])
            if len(p)>1: q.append(p[-1])
            rt.append([v for a in q for v in (a[0]-x0,a[1]-y0)])
        return dict(id=pid,t=t,w=x1-x0+1,h=y1-y0+1,g=rle(''.join(rows)),m=mk,p=[[q[0][0]-x0,q[0][1]-y0]+list(q[1:]) for q in P_],r=rt,l=lab)
RAIL={'castelia_city','victory_road_2'}
_r={}
def rail(z):
    if z not in _r: _r[z]=rail_space(_G,z)
    return _r[z]
_G=None
NAMES={}
