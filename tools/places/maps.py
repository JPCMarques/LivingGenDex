#!/usr/bin/env python3
"""Whole-map drawings of every place with wild Pokémon, plus the towns: TRAVEL_OUT/pl-<game>.json. Usage: python3 tools/places/maps.py emerald|firered|platinum|black2
Same decompilation folders as tools/tms/routes.py, whose map readers it borrows. Each map comes with its wild table's species, which make.py uses to find the PokeAPI area it belongs to."""
import sys,os,re,json,glob,struct,heapq,collections,subprocess
H=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(H+'/../..'); sys.path[:0]=[H+'/../travel',H+'/../walkthrough',H+'/../tms']
OUTD=os.environ.get('TRAVEL_OUT','.')+'/'; GAME=sys.argv[1]; g={'emerald':'3','firered':'3','platinum':'4','black2':'5'}[GAME]; ROWS={}
sq=lambda s:re.sub(r'[^a-z0-9]','',s.lower().replace('é','e')); rle=lambda s:re.sub(r'(.)\1+',lambda m:m[1]+str(len(m[0])),s)
import fix
FR=GAME=='firered'; SIG={}; low=lambda s:sq(s.replace('SPECIES_',''))
if g=='3':
    R=os.environ['POKEEMERALD' if GAME=='emerald' else 'POKEFIRERED'].rstrip('/')+'/'
    exec(open(H+'/../tms/gba.py',encoding='utf8').read())
    for e in json.load(open(R+'src/data/wild_encounters.json'))['wild_encounter_groups'][0]['encounters']:
        if FR and 'FireRed' not in e['base_label']: continue
        SIG[e['map'][4:]]={(k[:4],low(m['species'])) for k in e if k.endswith('_mons') for m in e[k]['mons']}
    TOWNS=[m for m in M if M[m].get('map_type') in('MAP_TYPE_TOWN','MAP_TYPE_CITY')]
    dest=lambda z:[(w['x'],w['y'],w['dest_map'][4:]) for w in M[z].get('warp_events') or []]
    def items(z):
        o=[]
        for e in M[z].get('object_events') or []:
            m=re.match(r'\w+?_EventScript_Item(\w+)',str(e.get('script','')))
            if m or 'ITEM_BALL' in str(e.get('graphics_id','')): n=e.get('trainer_sight_or_berry_tree_id') if str(e.get('trainer_sight_or_berry_tree_id','')).startswith('ITEM_') else (m and m[1]) or ''; o.append(('i',e['x'],e['y'],nice(n)))
        for e in M[z].get('bg_events') or []:
            if e.get('type')=='hidden_item' and e['item']!='ITEM_NONE': o.append(('h',e['x'],e['y'],nice(e['item'])))
        return o
    def nice(n):
        n=re.sub(r'^ITEM_','',str(n)); n=re.sub(r'(?<=[a-z])(?=[A-Z])',' ',n).replace('_',' ') if n!=n.upper() else n.replace('_',' ').title()
        n=re.sub(r'\b(Tm|Hm)(\d\d)',lambda m:m[0].upper(),n).replace('Poke ','Poké ').replace('Tiny Mushroom','TinyMushroom'); return n
    def draw(z):
        sp,dx,dy=space(z); W,Hh,_=grid(z); return tiles(sp,dx-2,dy-2,dx+W+1,dy+Hh+1) if M[z].get('connections') else tiles(sp,dx,dy,dx+W-1,dy+Hh-1),*((2,2) if M[z].get('connections') else (0,0))
    zones=list(M)
else:
    exec(open(H+'/../tms/ds.py',encoding='utf8').read().split('FN={')[0])
    import enc as EN
    if PL:
        for z in G4.g.zones():
            f=core.P+f'res/field/maps/{z}/encounters.json'
            if not os.path.exists(f): continue
            d=json.load(open(f)); s=set()
            for k in d:
                if k.endswith('encounters') and d.get(k.replace('_encounters','_rate')): s|={({'land':'land','surf':'wate'}.get(k[:4],'fish'),low(e['species'])) for e in d[k] if isinstance(e,dict)}
            if d.get('land_rate'): s|={('land',low(x)) for x in d['day']+d['night']}
            if s: SIG[z]=s
        zones=G4.g.zones()
    else:
        zones=[os.path.basename(p)[:-5] for p in glob.glob(core.B+'res/field/zones/*.json')]
        for z in zones:
            e=json.load(open(core.B+f'res/field/zones/{z}.json')).get('encounters')
            if not e: continue
            d=json.load(open(core.B+'res/field/encounters/'+e[11:].lower()+'.json')); s=set()
            for S_ in d.values():
                if isinstance(S_,dict):
                    for k,t in S_.items():
                        if k=='rates': continue
                        t=t.get('black2') if isinstance(t,dict) else t
                        if t and S_['rates'].get(k): s|={({'surf':'wate','ripp':'fish' if 'fish' in k else 'wate','fish':'fish'}.get(k[:4],'land'),low(q[0])) for q in t}
            if s: SIG[z]=s
    TOWNS=[z for z in zones if re.search(r'_(town|city)$',z)]+[z for z in('fight_area','survival_area','resort_area','pokemon_league','pokemon_league_south','white_forest','black_city') if z in zones]
    dest=lambda z:[(w[0],w[1],w[2]) for w in G4.rawwarps(z) if w]
    items=lambda z:[q for q in G4.g.marks(z) if q[0] in 'ihrco']
    def draw(z):
        k,(S,d,dz)=get(z)
        if k!=z:
            c=[(x,y) for y in range(S.H) for x in range(S.W) if S.zone[y][x]==z]; xs=[x for x,_ in c]; ys=[y for _,y in c]
            x0,y0,x1,y1=max(0,min(xs)-2),max(0,min(ys)-2),min(S.W-1,max(xs)+2),min(S.H-1,max(ys)+2)
        else: x0,y0,x1,y1=0,0,S.W-1,S.H-1
        return tiles(k,x0,y0,x1,y1),-x0,-y0
PIN={('route_206',299,611):'Hidden entrance under the road: Wayward Cave, the side with Gible'}; OUT={}; bad=[]
STILL=re.search(r"^STILL=(\{.*?\})\ndef",open(H+'/make.py').read(),re.S|re.M)[1]; STILL=[z for v in eval(STILL)[GAME].values() for z in v if z in zones]   # places with a single waiting Pokémon
for z in dict.fromkeys(list(SIG)+TOWNS+STILL):
    try: G,ox,oy=draw(z)
    except Exception as e: bad.append((z,repr(e)[:80])); continue
    indoor=not M[z].get('connections') if g=='3' else G4.key(z)==z
    if indoor:   # floor nobody can stand on (no door, item or person in it) is the void around the rooms: draw it as wall
        ev=[(e['x'],e['y']) for k in('object_events','coord_events','bg_events') for e in M[z].get(k) or [] if 'x' in e] if g=='3' else [(e['x'],e['z']) for k in('object_events','coord_events','bg_events') for e in G4.g.ev(z).get(k,[]) if 'x' in e and 'z' in e] if PL else [(q['x'],q.get('z',q.get('y'))) for k in('npcs','triggers','bg_events') for e in G4.g.ev(z).get(k,[]) for q in [e.get('grid')] if q]
        seed={(x+ox+a_,y+oy+b_) for x,y in ev+[t[:2] for t in dest(z)] for a_,b_ in((0,0),(1,0),(-1,0),(0,1),(0,-1))}; seen=set(); hh,ww=len(G),len(G[0]); comps=[]
        for y in range(hh):
            for x in range(ww):
                if (x,y) in seen or G[y][x]=='#': continue
                Q=[(x,y)]; seen.add((x,y))
                for a_,b_ in Q:
                    for q in((a_+1,b_),(a_-1,b_),(a_,b_+1),(a_,b_-1)):
                        if 0<=q[0]<ww and 0<=q[1]<hh and q not in seen and G[q[1]][q[0]]!='#': seen.add(q); Q.append(q)
                comps.append(Q)
        dead=[c for c in comps if not seed&set(c) and all(G[b_][a_] in '.sb' for a_,b_ in c)]
        if len(dead)<len(comps):
            for c in dead:
                for a_,b_ in c: G[b_][a_]='#'
    full=lambda c:all(q=='#' for q in c)
    while len(G)>8 and full(G[0]) and full(G[1]): G.pop(0); oy-=1
    while len(G)>8 and full(G[-1]) and full(G[-2]): G.pop()
    while len(G[0])>8 and full([r[0] for r in G]) and full([r[1] for r in G]): [r.pop(0) for r in G]; ox-=1
    while len(G[0])>8 and full([r[-1] for r in G]) and full([r[-2] for r in G]): [r.pop() for r in G]
    h,w=len(G),len(G[0]); In=lambda x,y:0<=x+ox<w and 0<=y+oy<h; P=[]; C=[]
    for x,y,t in dest(z):
        if not In(x,y): continue
        if re.search(r'pokemon_center(_1f)?$|pokecenter_1f$|pokemoncenter1f$',t.lower().replace('_1f','_1f')): C.append(['P',x+ox,y+oy,'']); continue
        if t==z or not(t in SIG or z not in TOWNS and not re.search('house|mart',t.lower())): continue
        n=PIN.get((z,x,y)) or 'To '+title(t); n='Another part of this place' if title(t)==title(z) else n
        if any(abs(a-x-ox)+abs(b-y-oy)<=3 and c==n for a,b,c in P): continue
        P.append([x+ox,y+oy,n])
    P=P[:14]
    if any(b<2 for _,b,_ in P):   # room for the pin's head
        G[:0]=[['#']*w,['#']*w]; h+=2; oy+=2; P=[[a,b+2,c] for a,b,c in P]; C=[[a,b,c+2,d] for a,b,c,d in C]
    OUT[z]=dict(t=title(z),s=sorted('|'.join(q) for q in SIG.get(z,())),m=dict(t=title(z),w=w,h=h,g=rle(''.join(''.join(r) for r in G)),m=[[q[0],q[1]+ox,q[2]+oy,q[3]] for q in items(z) if In(q[1],q[2])]+C,p=P,r=[],l=[]))
json.dump(OUT,open(OUTD+f'pl-{GAME}.json','w',encoding='utf8'),ensure_ascii=False)
print(GAME,len(OUT),'maps',sum(len(v['m']['g']) for v in OUT.values())//1024,'KB; not drawn:',bad)
