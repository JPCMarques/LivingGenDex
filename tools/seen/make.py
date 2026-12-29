#!/usr/bin/env python3
"""Seen tab (Gen 4, Platinum): every trainer and wild spot that shows a Sinnoh Dex Pokémon before the National Dex, with the walk from the closest Fly spot.
Usage: POKEPLATINUM=... TRAVEL_OUT=/tmp/... python3 tools/seen/make.py [-v]      Writes seen-gen4.js and routes-seen-gen4.js.
Walks, maps and panels come from tools/tms/routes.py (its functions, not its goals); trainers from trainers-gen4.js; what opens with N badges from tools/builder/progress.txt.
Run after tools/battle/make.py. SPECIAL below is written by hand."""
import sys,os,re,json,collections,unicodedata
HERE=os.path.dirname(os.path.abspath(__file__)); V='-v' in sys.argv; sys.argv=['routes.py','platinum']
_s=open(HERE+'/../tms/routes.py',encoding='utf8').read().split('# ---------- goals:')[0].replace('os.path.abspath(__file__)','%r'%os.path.abspath(HERE+'/../tms/routes.py'))
sys.path.insert(0,HERE+'/../tms'); exec(_s)
low=lambda s:re.sub(r'[^a-z0-9]','',s.lower().replace('é','e').replace('♀','f').replace('♂','m'))
rd=lambda f:open(ROOT+'/'+f,encoding='utf8').read()
BD=json.loads(re.search(r'BUILD\[4\]\s*=\s*(.*?);?\s*$',rd('builder-gen4.js'),re.S)[1]); NAME={}
for m in BD['mon']: NAME.setdefault(m[1],m[2].split(' (')[0])
sp=[s[8:] for s in json.load(open(core.P+'res/pokemon/sinnoh_pokedex.json'))][1:]; SPEC={'NIDORAN_F':29,'NIDORAN_M':32}
txt=[l.strip()[8:] for l in open(core.P+'generated/species.txt') if l.startswith('SPECIES_')]; NUM={s:i for i,s in enumerate(txt)}
DEX=[NUM[s] for s in sp]; assert len(DEX)==210,len(DEX); INDEX=set(DEX)
IDN={low(k):v for k,v in NUM.items()}
norm=lambda t:re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFD',t.lower()).encode('ascii','ignore').decode()).strip()
PROG={}; on=0
for l in rd('tools/builder/progress.txt').split('\n'):
    if l.startswith('== '): on=l.startswith('== Platinum')
    m=re.match(r'(\d): (.*)',l)
    if m and on: PROG.update({norm(q):int(m[1]) for q in m[2].split(',')})
PROG.update({'mt coronet 1f south':2,'mt coronet 1f north room 1':5,'mt coronet 1f north room 2':6,'mt coronet 1f tunnel room':1,'iron island':5,'victory road 1f room 2':9,'victory road 1f room 3':9,'victory road b1f room 2':9,'solaceon ruins':3,'spear pillar':7,'turnback cave':7,'old chateau':2})
def stage(z):
    t=norm(z.replace('_',' ')); h=[k for k in PROG if ' '+k+' ' in ' '+t+' ']; return PROG[max(h,key=len)] if h else None
# ---------- trainers ----------
TR=json.loads(re.search(r'TRAINERS\[4\]=(.*?);?\s*$',rd('trainers-gen4.js'),re.S)[1])['games']['Platinum']
POS=collections.defaultdict(list)
for z in (q for q in G4.g.zones() if '_dp_' not in q):   # trainers standing on a map, and people whose script starts a battle
    for o in G4.g.ev(z).get('object_events',[]):
        t=o.get('trainer') if o.get('trainer_type','TRAINER_TYPE_NONE')!='TRAINER_TYPE_NONE' else None
        if not t: continue
        try: POS[str(G4.g.trainer((t.get('id') if isinstance(t,dict) else str(t)) or o['id'].replace('LOCALID_','')))].append((z,o['x'],o['z']))
        except FileNotFoundError: pass
def mons(t): return [IDN.get(low(re.sub(r' \d+$','',q))) for q in t.split(': ',1)[1].split(', ')]
# Story battles: (words in the trainer text or place) -> badges you hold when it happens (first, last). They can't be missed or looked up early.
STORY=[('Route 201',0,-1),('Route 203',0,0),('Jubilife City',1,1),('Valley Windworks',1,1),('Floaroma Meadow',1,1),('Eterna Building',2,2),('Route 209 Gate',3,3),('Veilstone City',4,4),
  ('Barry|Pastoria City',5,5),('Valor Lakefront',5,5),('Celestic Town',5,5),('Barry|Canalave City',5,5),('Lake Verity',6,6),('Lake Valor',6,6),('Valor Cavern',6,6),('Galactic HQ',7,7),('Spear Pillar',7,7),('Distortion World',7,7),('Mt. Coronet',7,7),('Barry|Pokémon League',8,8)]
BADGE={'Roark':0,'Gardenia':1,'Fantina':2,'Maylene':3,'Wake':4,'Byron':5,'Candice':6,'Volkner':7}
GYM={'Oreburgh':0,'Eterna':1,'Hearthome':2,'Veilstone':3,'Pastoria':4,'Canalave':5,'Snowpoint':6,'Sunyshore':7}
DOOR={'Seven Stars Restaurant':'restaurant','Trainers School':'trainers_school','Pokémon Mansion':'pokemon_mansion','Eterna City Gym':'eterna_city_gym'}
REST='Restaurant, 9 am to 11 pm: 5 of the 9 pairs are there each day'
MAIDNOTE='only fights you after you beat the five maids within the day’s turn limit'
fix.TITLE['old_chateau_back_middle_west_room']='Old Chateau, the room with the TV'
spots={}; T=[]   # spots: (zone,x,y) or (zone,None,kind) -> number
def spot(z,x=None,k=None): return spots.setdefault((z,x,k),len(spots))
def starter(t): return next((c for r,c in(('Turtwig|Grotle|Torterra','Piplup'),('Chimchar|Monferno|Infernape','Turtwig'),('Piplup|Prinplup|Empoleon','Chimchar')) if re.search(r,t)),'')
FIRST={}
for t,pl,note,party,b in TR:
    n=t.split(':')[0]
    if note=='rematch' or b>8 and 'Spear' not in pl: continue
    L=mons(t); assert all(L),t
    gal=re.match(r'(Rival|Commander|Galactic)',t); kind,lo,hi,nt,st='t',b,9,'',''
    if n.startswith('Leader'): kind,lo=('l',BADGE[n.split()[1]]); hi=lo
    elif re.match('Elite|Champion',n): kind,lo='e',8
    elif ' Gym' in pl: kind='g'; hi=lo=next(v for k,v in GYM.items() if k in pl)
    elif gal:
        if 'Iron Island' in pl: kind,lo,hi='s',5,8
        else:
            q=next((q for q in STORY if all(w in t+pl for w in q[0].split('|'))),None)
            if not q: print('  story?',t,pl,b); continue
            kind,lo,hi='s',q[1],q[2]
        if 'Barry' in n: st=starter(t)
    top=max(int(v) for v in re.findall(r' (\d+)(?=,|$)',t.split(':',1)[1]))   # strong trainers in early places stand behind field moves
    if kind=='t': lo=max(lo,7 if top>=38 and b<6 else 5 if top>=30 and b<4 else 2 if top>=19 and b<2 else lo)
    p=POS.get(t); at=-1
    if kind in 'tg':
        if 'Restaurant' in pl: nt=REST; kind='d'
        if n in('Rich Boy Liam','Lady Celeste'): nt=MAIDNOTE; kind='d'; p=None; pl='Pokémon Mansion'
        if n.startswith('Maid'): nt='the maids fight you one after the other, once a day'; kind='d'
        if p and kind!='d': at=[spot(z,x,y) for z,x,y in p]+([spot(p[0][0],None,'in')] if kind=='g' else [])
        else:
            z=next((v for k,v in DOOR.items() if k in pl),None)
            if not z: print('  no spot',t,pl); continue
            at=[spot(z,None,'in')]
    FIRST[n]=(pl,at,lo)
    if lo>hi or not set(L)&INDEX: continue
    T.append([t,pl,at,kind,lo,hi,nt,st,L,1])
for t,pl,z,lo,hi,nt in(('Cheryl (your partner): Chansey 20','Eterna Forest',None,1,1,'walks with you through the forest'),('Mira (your partner): Kadabra 26','Wayward Cave','wayward_cave_1f',2,9,'walks with you once you find her; fight any wild pair'),('Riley (your partner): Lucario 41','Iron Island',None,5,8,'joins you in the cave')):
    T.append([t,pl,[spot(z,None,'in')] if z else -1,'p',lo,hi,nt,'',mons(t),1])
# Vs. Seeker rematches: level -> badges by which the story has unlocked it (Route 207, Celestic Town, Spear Pillar, League)
UN={1:2,2:6,3:8,4:9}; vs=open(core.P+'src/overlay005/vs_seeker.c').read(); vs=vs[vs.index('gVsSeekerRematchData[]'):]
for l in re.findall(r'\{ (TRAINER_\w+, [^}]*REMATCH[^}]*)\}',vs):
    q=[x.strip() for x in l.split(',')]; n0=str(G4.g.trainer(q[0][8:])).split(':')[0]; k=1
    for lv,x in enumerate(q[1:],1):
        if not x.startswith('TRAINER_'): continue
        t=str(G4.g.trainer(x[8:])); k+=1
        if lv not in UN or n0 not in FIRST: continue
        pl,at,lo=FIRST[n0]; L=mons(t); L=[i or 0 for i in L]
        if at==-1 or not set(L)&INDEX: continue
        T.append([t,pl,at,'r',max(UN[lv],lo),9,'',0,L,k])
print(len(T),'trainer rows',collections.Counter(x[3] for x in T))
# ---------- wild ----------
P12=[20,20,10,10,10,10,5,5,4,4,1,1]; W5=[60,30,5,4,1]; ROD=[60,30,5,4,1]; wild=[]; nost=set()
for z in G4.g.zones():
    f=core.P+f'res/field/maps/{z}/encounters.json'
    if not os.path.exists(f) or '_dp_' in z: continue
    d=json.load(open(f)); s=stage(z)
    if s is None: nost.add(z); continue
    if s==9 and 'snowpoint_temple' not in z: continue   # needs the National Dex
    if d.get('land_rate'):
        a=[x['species'][8:] for x in d['land_encounters']]; day=a[:2]+[q[8:] for q in d['day']]+a[4:]; ni=a[:2]+[q[8:] for q in d['night']]+a[4:]
        for q in set(a+day+ni):
            r=[sum(p for p,x in zip(P12,L) if x==q) for L in(a,day,ni)]
            if NUM[q] in INDEX and max(r): wild.append((z,'grass',NUM[q],r,s))
    for m,k,bb in(('surf','surf_encounters',5),('old','old_rod_encounters',0),('good','good_rod_encounters',3)):
        if d.get(k.replace('_encounters','_rate')):
            c=collections.Counter()
            for p,x in zip(W5,d[k]): c[x['species'][8:]]+=p
            for q,p in c.items():
                if NUM[q] in INDEX: wild.append((z,m,NUM[q],[p]*3,max(s,bb)))
print('no stage:',sorted(nost))
W=[]
for z,m,q,r,st in wild:
    water=m!='grass'; W.append([[spot(z,None,'water' if water else 'grass' if hasgrass(z) else 'cave')],m,q,r,st,json.load(open(core.P+f'res/field/maps/{z}/encounters.json')).get('land_rate',0) if not water else 0])
SPECIAL=[   # species, how, badges (first, last), spot zone, seconds once there, note
 ('UXIE','Lake Acuity: walk into Acuity Cavern and touch it','7',7,9,'acuity_cavern',60,'after the Distortion World'),
 ('AZELF','Lake Valor: walk into Valor Cavern and touch it','7',7,9,'valor_cavern',60,'after the Distortion World'),
 ('MESPRIT','Lake Verity: walk into Verity Cavern and touch it. It shows itself and is registered, then roams','7',7,9,'verity_cavern',40,'after the Distortion World'),
 ('DIALGA','Story: Spear Pillar registers it by itself','7',7,7,None,0,''),('PALKIA','Story: Spear Pillar registers it by itself','7',7,7,None,0,''),
 ('GIRATINA','Story: you battle it in the Distortion World','7',7,7,None,0,''),
 ('MANAPHY','Pokémon Mansion: read the book in Mr. Backlot’s office','3',3,9,'pokemon_mansion_office',15,''),
 ('ROTOM','Old Chateau: touch the TV on the upper floor','2',2,9,'old_chateau_back_middle_west_room',40,'only from 8 pm to 4 am')]
S=[[NUM[a],h,[spot(z,None,'in')] if z else -1,lo,hi,sec,nt] for a,h,_,lo,hi,z,sec,nt in SPECIAL]
# ---------- walks ----------
goals=collections.defaultdict(list); gyms={}
for (z,x,k),i in spots.items():
    if x is not None: goals[togoal(z,x,k)].append(i)
    elif k=='water': gyms[i]=lambda s,z=z:zoneof(s)==z and tileat(s)=='w'
    elif k=='grass': gyms[i]=lambda s,z=z:zoneof(s)==z and tileat(s) in 'gd'
    else: gyms[i]=lambda s,z=z:zoneof(s)==z
for k in [k for k,v in FLY.items() if re.search('Pal Park|Fight|Resort|Survival',v)]: del FLY[k]   # not open before the National Dex
hit,left=walkall(goals,gyms); inv={i:q for q,i in spots.items()}
print(len(hit),'of',len(spots),'spots reached'); [print('  NOT REACHED',inv[i]) for i in sorted(left)]
END={'water':'Surf or fish here','grass':'Tall grass: wild Pokémon here','cave':'Wild Pokémon anywhere in here','in':'Go in'}
best=lambda at:-1 if at==-1 else min((i for i in at if i in hit),key=lambda i:(inv[i][1] is None,hit[i][0]),default=None)   # the door only when the trainer's own spot can't be reached (Gym puzzles)
T=[x for x in ([*x[:2],best(x[2]),*x[3:]] for x in T) if x[2] is not None]; W=[x for x in ([best(x[0]),*x[1:]] for x in W) if x[0] is not None]; S=[[x[0],x[1],best(x[2]),*x[3:]] for x in S]
used=sorted({x[2] for x in T}|{x[0] for x in W}|{x[2] for x in S}); used=[i for i in used if i is not None and i>=0]; new={i:n for n,i in enumerate(used)}; new[-1]=-1; new[None]=-1
maps=[]; ix={}; way={}; SP=[]
for i in used:
    d,src,path=hit[i]; z,x,k=inv[i]
    if x is None and k=='in': path=path[:-1] if len(path)>1 and path[-1][3]==z and path[-2][3]!=z else path; end=(None,None,'Go in: '+title(z))
    elif x is None: end=(path[-1][1],path[-1][2],END[k])
    else: end=(x,k,'The trainer is here')
    ms=panels('',d,None,path,end); w=[]
    for m in ms:
        j=json.dumps(m,sort_keys=True)
        if j not in ix: ix[j]=len(maps); maps.append(m)
        w.append(ix[j])
    way[str(new[i])]=[flyname(src),d,w,'']; SP.append([title(z),flyname(src),round(d)])
T=[[t,pl,new[a],k,lo,hi,nt,st or '',[i if i in INDEX else 0 for i in L],n] for t,pl,a,k,lo,hi,nt,st,L,n in T]; W=[[new[a],*r] for a,*r in W]; S=[[x[0],x[1],new[x[2]],*x[3:]] for x in S]
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':')); HD='// Generated by tools/seen/make.py, do not edit.\n'
open(ROOT+'/seen-gen4.js','w',encoding='utf8').write(HD+'window.SEEN='+J(dict(dex=[[n,NAME[n]] for n in DEX],spots=SP,T=T,W=W,S=S))+';\n')
open(ROOT+'/routes-seen-gen4.js','w',encoding='utf8').write(HD+'window.SEENROUTES=window.SEENROUTES||{};window.SEENROUTES[4]='+J(dict(maps=maps,way=way))+';\n')
print(len(T),len(W),len(SP),'spots',os.path.getsize(ROOT+'/seen-gen4.js')//1024,'KB',os.path.getsize(ROOT+'/routes-seen-gen4.js')//1024,'KB')
if V:
    for i,n in enumerate(DEX):
        o=[(x[4],x[3],x[0].split(':')[0]) for x in T if n in x[8]]+[(x[4],x[1],SP[x[0]][0]) for x in W if x[2]==n]+[(x[3],'S',x[1][:20]) for x in S if x[0]==n]
        at8=[x for x in T if n in x[8] and x[4]<=8<=x[5]]+[x for x in W if x[2]==n and x[4]<=8]+[x for x in S if x[0]==n and x[3]<=8<=x[4]]
        if len(o)<3 or not at8: print(i+1,NAME[n],o,'' if at8 else '<<< nothing at 8 badges')
