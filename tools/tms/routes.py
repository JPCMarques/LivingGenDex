#!/usr/bin/env python3
"""Draws the way from the closest Fly spot to every TM and HM of a game: routes-tm-gen{N}.js. The exact spot (item ball, person, shop counter)
is read from the game's own scripts, and the walk runs on its tile maps.
Usage: python3 tools/tms/routes.py emerald|ruby|firered|platinum|black2 [-v]   (needs the decompilation in POKEEMERALD, POKERUBY, POKEFIRERED, POKEPLATINUM or POKEBW2),
then python3 tools/tms/routes.py pack   Each game's result is kept in TRAVEL_OUT (default: .) until it is packed."""
import sys,os,re,json,glob,struct,heapq,collections,subprocess
H=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(H+'/../..'); sys.path[:0]=[H+'/../travel',H+'/../walkthrough']
OUTD=os.environ.get('TRAVEL_OUT','.')+'/'; GAME=sys.argv[1]
TMS=json.loads(re.search(r'window\.TMS=(\{.*\});',open(ROOT+'/tms.js',encoding='utf8').read(),re.S)[1])
LIST={'emerald':('3',0),'ruby':('3',1),'firered':('3',2),'platinum':('4',0),'diamond':('4',1),'black2':('5',0),'black':('5',1)}
sq=lambda s:re.sub(r'[^a-z0-9]','',s.lower().replace('é','e'))
if GAME!='pack':
    g,li=LIST[GAME]; ROWS={r[0]:r for r in TMS[g][li]['rows']}; BYMOVE={sq(r[1]):k for k,r in ROWS.items()}
import fix   # tools/tms/fix.py: hand-written goals and scripted warps
rle=lambda s:re.sub(r'(.)\1+',lambda m:m[1]+str(len(m[0])),s)
def corners(p):
    q=[p[0]]+[p[i] for i in range(1,len(p)-1) if (p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])!=(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1])]
    return q+([p[-1]] if len(p)>1 else [])
def search(src,nxt,goals,gyms,lim=6000):
    """From all Fly spots at once. src: {state: fly name}; nxt(state) gives (state, cost, tiles passed); state = (space, x, y, height, ...).
    goals {(space,x,y): [keys]} are reached from the next tile, or over a counter; gyms {test: key}: the first tile of a matching zone."""
    Q=[];D={};P={};n=0;hit={}; left={k for v in goals.values() for k in v}|set(gyms)
    for s in src: D[s]=0; heapq.heappush(Q,(0,n,s)); n+=1
    while Q and left:
        d,_,k=heapq.heappop(Q)
        if D[k]<d: continue
        if d>lim: break
        sp,x,y=k[:3]
        for q in list(gyms):
            if q in left and gyms[q](k): left.discard(q); hit[q]=(d,k)
        for i,j in((0,0),(1,0),(-1,0),(0,1),(0,-1)):
            for w in((1,2) if i or j else (1,)):
                for q in goals.get((sp,x+i*w,y+j*w),()):
                    if q in left and (w==1 or blocked(sp,x+i,y+j)): left.discard(q); hit[q]=(d,k)
        for t,c,via in nxt(k):
            if d+c<D.get(t,1e9): D[t]=d+c; P[t]=(k,via); n+=1; heapq.heappush(Q,(d+c,n,t))
    def tr(k):
        o=[k]
        while k in P: k,via=P[k]; o+=via[::-1]+[k]
        return k,o[::-1]
    return {q:(d,*tr(k)) for q,(d,k) in hit.items()},left

if GAME in('emerald','ruby','firered'):
    R=os.environ['POKE'+GAME.upper()].rstrip('/')+'/'; os.environ['POKEEMERALD']=R; FR=GAME=='firered'
    exec(open(H+'/gba.py').read())
elif GAME in('platinum','diamond','black2','black'): exec(open(H+'/ds.py').read())

def panels(goalkey,d,fly,path,endpin):
    """path: [(space,x,y,zone)] -> panels [{t,w,h,g,m,p,r,l}]"""
    GATE=re.compile(r'gate(_|$)|pokemon_center|pokecenter|elevator|entrance_\d|northentrance|_gate',re.I); seg=[]
    for sp,x,y,z in path:
        if not seg or seg[-1][0]!=sp: seg.append([sp,[],[]])
        seg[-1][1].append((x,y))
        if not seg[-1][2] or seg[-1][2][-1]!=z: seg[-1][2].append(z)
    START=''; keep=[]
    for i,s in enumerate(seg):
        if GATE.search(s[2][0]) and len(s[1])<25 and 0<i<len(seg)-1: continue
        if not i and len(s[1])<4 and len(seg)>1: START=title(s[2][0]); continue
        if keep and keep[-1][0]==s[0]: keep[-1][1].append(s[1]); keep[-1][2]+=s[2]
        else: keep.append([s[0],[s[1]],s[2]])
    out=[]
    for i,(sp,legs,zs) in enumerate(keep):
        last=i==len(keep)-1
        gx,gy=(endpin[0],endpin[1]) if last and endpin[0] is not None else legs[-1][-1]
        xs=[x for l in legs for x,_ in l]+[gx]; ys=[y for l in legs for _,y in l]+[gy]; pad=7 if len(xs)>40 else 9
        x0,x1,y0,y1=min(xs)-pad,max(xs)+pad,min(ys)-pad,max(ys)+pad; b=bounds(sp)
        if b: x0,y0,x1,y1=max(x0,b[0]),max(y0,b[1]),min(x1,b[2]),min(y1,b[3])
        G=tiles(sp,x0,y0,x1,y1); w,h=x1-x0+1,y1-y0+1; full=lambda c:all(q=='#' for q in c); col=lambda j:[r[j] for r in G]
        while h>8 and all(full(G[q]) for q in(0,1,2)): G.pop(0); y0+=1; h-=1
        while h>8 and all(full(G[q]) for q in(-1,-2,-3)): G.pop(); h-=1
        while w>8 and all(full(col(q)) for q in(0,1,2)): [r.pop(0) for r in G]; x0+=1; w-=1
        while w>8 and all(full(col(q)) for q in(-1,-2,-3)): [r.pop() for r in G]; w-=1
        if last and i and endpin[0] is None and len(xs)<=4: out[-1]['p'][-1][2]=endpin[2]; continue   # only the doorstep: end on the map before
        names=list(dict.fromkeys(title(z) for z in zs if not GATE.search(z))) or [title(zs[0])]
        nx=title(keep[i+1][2][0]) if not last else ''; nx='the next part' if nx==names[-1] else nx
        pv=title(keep[i-1][2][-1]) if i else ''; pv='the last map' if pv==names[0] else pv
        P1=(legs[0][0][0]-x0,legs[0][0][1]-y0); P2=(gx-x0,gy-y0)
        pins=[[*P1,('Fly drops you here' if not START else 'You come in here from '+START) if not i else 'You come in here from '+pv],[*P2,endpin[2] if last else 'Go in: '+nx]]
        if P1==P2: pins=pins[1:]
        lab=[]
        if len(names)>1:
            for z in dict.fromkeys(zs):
                q=[(x-x0,y-y0) for s_,x,y,z2 in path if s_==sp and z2==z]
                if len(q)>7 and not GATE.search(z): lab.append([*q[len(q)//2],title(z)])
        near=lambda x,y:any(abs(x-a)+abs(y-b)<=3 for l in legs for a,b in l)
        mk=[['P',x-x0,y-y0,''] for x,y in centers(sp) if x0<=x<x0+w and y0<=y<y0+h]+[[k,x-x0,y-y0,''] for k,x,y in obstacles(sp) if x0<=x<x0+w and y0<=y<y0+h and near(x,y)]
        out.append(dict(t=names[0] if len(names)==1 else names[0]+' to '+names[-1],w=w,h=h,g=rle(''.join(''.join(r) for r in G)),m=mk,p=pins,
            r=[[v for q in corners(l) for v in(q[0]-x0,q[1]-y0)] for l in legs if len(l)>1],l=lab))
    return out

if GAME=='pack':
    ids={}
    for g,L in {'3':['emerald','ruby','firered'],'4':['platinum','diamond'],'5':['black2','black']}.items():
        maps=[]; ix={}; way={}
        def put(m):
            if isinstance(m,str): return m
            k=json.dumps(m,sort_keys=True)
            if k not in ix: ix[k]=len(maps); maps.append(m)
            return ix[k]
        for q in L:
            f=OUTD+f'tm-{q}.json'
            for key,(fly,n,ms,note) in json.load(open(f,encoding='utf8')).items(): way[f'{LIST[q][1]}_{key}']=[fly,n,[put(m) for m in ms],' '.join(x for x in(note,fix.OLDNOTE.get(q,'')) if x)]
        js='// Generated by tools/tms/routes.py, do not edit.\nwindow.TMROUTES=window.TMROUTES||{};window.TMROUTES[%s]='%g+json.dumps({'maps':maps,'way':way},ensure_ascii=False,separators=(',',':'))+';\n'
        open(f'{ROOT}/routes-tm-gen{g}.js','w',encoding='utf8').write(js); ids[g]='|'.join(way); print(g,len(js)//1024,'KB',len(maps),'maps',len(way),'routes')
        for i,l in enumerate(TMS[g]):
            if l['use']!='tutor':
                miss=[r[0]+' '+r[5] for r in l['rows'] if f'{i}_{r[0]}_0' not in way]; print('  ',l['n'],'without a route:',len(miss)); [print('      ',m) for m in miss]
    open(ROOT+'/routes-tm.js','w').write('// Generated by tools/tms/routes.py: the TMs with a drawn route, as list_TM_place.\nwindow.TM_ROUTE_IDS='+json.dumps(ids)+';\n'); sys.exit()

# ---------- goals: every place that hands out a TM, matched to the text of the list ----------
SP=spots() if GAME!='black' else {}   # {TM: [(zone,x,y,kind)]}
stop=set('from the a in of one to city town also route house at and on with north south east west part after inside outside'.split())
tok=lambda s:set(re.findall(r'[a-z0-9]+',s.lower().replace('é','e').replace('’','').replace("'",'').replace('.','')))
alt=collections.defaultdict(list); goals=collections.defaultdict(list); gyms={}; info={}
for tm,r in ROWS.items():
    parts=[p.strip() for p in r[5].split('; also ')][:2]; c=list(SP.get(tm,[])); used=set()
    for k,part in enumerate(parts):
        key=f'{tm}_{k}'; f=fix.GOAL.get((GAME,key),0)
        if f is None: continue
        if f:
            z=f[0]; info[key]=(z,f[1] if len(f)>1 else None,f[2] if len(f)>2 else None,f[3] if len(f)>3 else 'door')
        else:
            t=tok(part); sc=lambda s:(len((tok(title(s[0]))&t)-stop)*3+len(tok(title(s[0]))&t)-(s in used)*2+((s[3]=='shop')==(k==0 and bool(re.match(r'\$|C\d|BP',r[6]))))*20-('drained' in s[0] or 'low_water' in s[0])*2-(s[3]=='hidden' and 'hidden' not in t),)
            q=sorted(c,key=sc,reverse=True)
            if not q or k and (q[0] in used): print('NO SPOT',key,part,c); continue
            if sc(q[0])[0]<=20 and len(c)>1 or '-v' in sys.argv: print('spot',key,'|',part,'->',q[0],'of',len(c))
            used.add(q[0]); info[key]=q[0]
        z,x,y,kind=info[key]
        if ' Gym' in part and (not f or f[0].endswith('_gym')): city=gymcity(z); gyms[key]=lambda s,c=city:isgym(s,c); info[key]=(z,None,None,'gym')
        elif x is None: gyms[key]=lambda s,z=z:zoneof(s)==z
        else:
            same=[q for q in c if q[3]==kind and title(q[0]).split(' ')[:2]==title(z).split(' ')[:2] and q not in used] if not f else []   # other versions of the same place: whichever is reached
            for q in {(z,x,y,kind),*same}: goals[togoal(*q[:3])].append(key); alt[key].append(q)
for it in fix.EV[GAME].split('|'):   # EV training places of the builder
    pl,z=it.split('='); key='ev:'+pl; water=', surfing' in pl; door=fix.EVDOOR.get((GAME,pl))
    if door: goals[togoal(*door)].append(key); info[key]=(door[0],door[1],door[2],'evdoor'); continue
    gr=hasgrass(z); info[key]=(z,None,None,'water' if water else 'grass' if gr else 'inside')
    gyms[key]=(lambda s,z=z:zoneof(s)==z and tileat(s)=='w') if water else (lambda s,z=z:zoneof(s)==z and tileat(s) in 'gd') if gr else lambda s,z=z:zoneof(s)==z
for it in fix.TUT.get(GAME,'').split('|'):   # move tutors
    if not it: continue
    pl,z=it.split('='); key='tut:'+pl; z,_,at=z.partition('@')
    if at: x,y=map(int,at.split(',')); goals[togoal(z,x,y)].append(key); info[key]=(z,x,y,'tutor')
    else: gyms[key]=lambda s,z=z:zoneof(s)==z; info[key]=(z,None,None,'tutor')
for it in fix.BALL[GAME].split('|'):   # shops with Balls, for the catch calculator
    pl,z=it.split('='); key='ball:'+pl; z,_,at=z.partition('@')
    if at: x,y=map(int,at.split(',')); goals[togoal(z,x,y)].append(key); info[key]=(z,x,y,'ballshop')
    else: gyms[key]=lambda s,z=z:zoneof(s)==z; info[key]=(z,None,None,'ballshop')
hit,left=walkall(goals,gyms)
print(GAME,'found',len(hit),'of',len(info)); [print('NOT REACHED',k,info[k],'|',ROWS[k[:-2]][5] if k[-2]=='_' and k[:-2] in ROWS else '') for k in sorted(left)]
RES={}
for key,(d,src,path) in hit.items():
    if key in alt:
        e=path[-1]; info[key]=min(alt[key],key=lambda q:(q[0]!=e[3],abs(endxy(*q[:3])[0]-e[1])+abs(endxy(*q[:3])[1]-e[2])))
    z,x,y,kind=info[key]
    if key[:4]=='tut:':
        path=path[:-1] if x is None and len(path)>1 and path[-1][3]==z and path[-2][3]!=z else path
        ms=panels(key,d,None,path,(*endxy(z,x,y),'The tutor') if x is not None else (None,None,fix.TUTEND.get(z,'Go in: the tutor is inside'))); RES[key]=[flyname(src),d,ms,'']
        if '-v' in sys.argv: print('=',key,round(d),flyname(src),'|',' > '.join(m['t'] for m in ms))
        continue
    if key[:5]=='ball:':
        d=max(d,1); inside='Go in: the Department Store' if 'Department' in key else 'Go in: '+('the mall' if 'Mall' in key else 'the Pokémon Center: the shop is inside' if re.search('center|league|victory',z,re.I) else 'the shop' if 'house' in z else 'the Poké Mart')
        path=path[:-1] if x is None and len(path)>1 and path[-1][3]==z and path[-2][3]!=z else path   # stop at the door
        ms=panels(key,d,None,path,(*endxy(z,x,y),'The shop is here') if x is not None else (None,None,inside)); RES[key]=[flyname(src),d,ms,'']
        if '-v' in sys.argv: print('=',key,round(d),flyname(src),'|',' > '.join(m['t'] for m in ms))
        continue
    if key[:3]=='ev:':
        pl=key[3:]; under=', underwater' in pl; end=(x,y,'Go in: '+pl) if kind=='evdoor' else (path[-1][1],path[-1][2],{'water':'Surf here','grass':'Tall grass: battle here','inside':'Dive down and battle here' if under else 'Battle anywhere in here'}[kind])
        ms=panels(key,d,None,path,end)+['w'+q for q in fix.EVMORE.get((GAME,pl),[])]; RES[key]=[flyname(src),d,ms,fix.EVNOTE.get((GAME,pl),'')]
        if '-v' in sys.argv: print('=',key,round(d),flyname(src),'|',' > '.join(m if isinstance(m,str) else m['t'] for m in ms))
        continue
    tm=key[:-2]; r=ROWS[tm]; name=tm+' '+r[1]
    end=(None,None,'Go in: the Gym' if kind=='gym' else 'Go in: '+title(z)) if x is None else (*endxy(z,x,y),name if kind=='ball' else 'Hidden here: '+name if kind=='hidden' else 'Buy it here' if kind=='shop' else 'Talk here for '+name if kind=='npc' else 'Go in: '+kind[7:] if kind[:7]=='evdoor:' else 'Here: '+name)
    ms=panels(key,d,None,[(s[0],s[1],s[2],s[3]) for s in path],end); more=fix.MORE.get((GAME,key),[]); cut=0
    if more and isinstance(more[0],int): cut,more=more[0],more[1:]
    ms=(ms[:-cut] if cut else ms)+['w'+q for q in more]; RES[key]=[flyname(src),d,ms,fix.NOTE.get((GAME,key),'')]
    if '-v' in sys.argv: print('=',key,round(d),flyname(src),'|',r[5],'|',' > '.join(m if isinstance(m,str) else m['t'] for m in ms))
json.dump(RES,open(OUTD+f'tm-{GAME}.json','w',encoding='utf8'),ensure_ascii=False)
