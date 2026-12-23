#!/usr/bin/env python3
"""Every trainer of Emerald, Ruby/Sapphire, FireRed, Platinum and Black 2/White 2, for the team overlay (battle.js).
Usage: POKEEMERALD=.. POKERUBY=.. POKEFIRERED=.. POKEPLATINUM=.. POKEBW2=.. python3 tools/battle/make.py [-v]
Writes trainers-gen{3,4,5}.js:  TRAINERS[gen] = {moves: [names], games: {game: [[text, place, note, [[pokeapiId, iv, nature, ability slot, [moves]|0]], badges held by then|-1]]}}
text = "Class Name (double battle): Species Lv, ..." exactly as on the walkthrough's map markers. ability slot: 1, 2, 3 (hidden), 0 = either.
moves = 0 means the last four level-up moves. Run after tools/builder/make.py (move and Pokémon names must match)."""
import json,os,re,sys,glob,collections
H=os.path.dirname(os.path.abspath(__file__)); ROOT=H+'/../..'; sys.path.insert(0,ROOT+'/tools/walkthrough'); V='-v' in sys.argv
import make as W, core
low=lambda s:re.sub(r'[^a-z0-9♀♂]','',s.lower().replace('é','e'))
BUILD={g:json.loads(re.search(r'BUILD\[%d\]\s*=\s*(.*?);?\s*$'%g,open(f'{ROOT}/builder-gen{g}.js',encoding='utf8').read(),re.S)[1]) for g in(3,4,5)}
RENAME={'smellingsalt':'smellingsalts','faintattack':'feintattack','hijumpkick':'highjumpkick','vicegrip':'visegrip'}
OUT={g:{'moves':[],'games':{}} for g in(3,4,5)}; bad=collections.Counter()
def move(g,m):
    m=low(m.replace('MOVE_','')); m=RENAME.get(m,m); names={low(x[0]):x[0] for G in BUILD[g]['games'] for x in G['moves']}
    n=names.get(m)
    if not n: bad['move '+m]+=1; n=core.title(m)
    L=OUT[g]['moves']
    if n not in L: L.append(n)
    return L.index(n)
def add(g,game,text,place,note,party):
    text=text.replace('Rival Cedric','Rival Barry').replace('PKMN Trainer Rival','Rival Hugh').replace('Rival Terry','Rival'); place=place.replace('Pokemon','Pokémon').replace('Galactic Hq','Galactic HQ').replace('Oaks Lab',"Oak's Lab")
    if place=='Restaurant': place='Seven Stars Restaurant'
    OUT[g]['games'].setdefault(game,[]).append([text,place,note,party,stage(game,place,note)])
# Badges you hold when you get there (tools/builder/progress.txt); a Gym counts as the badge before its own
norm=lambda t:re.sub(r'[^a-z0-9]+',' ',__import__('unicodedata').normalize('NFD',t.lower()).encode('ascii','ignore').decode()).strip()
PROG={}
for l in open(ROOT+'/tools/builder/progress.txt',encoding='utf8'):
    if l.startswith('== '): cur=PROG.setdefault(l[3:].split('|')[0].strip(),{})
    m=re.match(r'(\d+): (.*)',l)
    if m: cur.update({norm(q):int(m[1]) for q in m[2].split(',')})
TOWNS={'Emerald':'rustboro dewford mauville lavaridge petalburg fortree mossdeep sootopolis','Ruby, Sapphire':'rustboro dewford mauville lavaridge petalburg fortree mossdeep sootopolis','FireRed':'pewter cerulean vermilion celadon fuchsia saffron cinnabar viridian',
 'Platinum':'oreburgh eterna hearthome veilstone pastoria canalave snowpoint sunyshore','Black 2, White 2':'aspertia virbank castelia nimbasa driftveil mistralton opelucid humilau'}
ALIAS={'pokemon league':8,'routes 111':5,'cafe':3,'trainers school':0,'valor cavern':7,'shopping mall':6,'galactic hq':7,'team galactic eterna building':1,'seven stars restaurant':4,'plasma frigate':7,'team plasma':7,'big stadium':4,'indigo plateau':8,'ss tidal':9,'trainer hill':9,'rocket warehouse':9,'icefall cave':9,'lost cave':9,'pattern bush':9,'mt chimney':3,'spear pillar':7,'stark mountain':9,'fight area':9,'survival area':9,'resort area':9}
nowhere=collections.Counter()
def stage(game,place,note):
    if 'rematch' in note: return 9
    t=norm(place); w=t.split()
    if 'gym' in w and w[0] in TOWNS[game].split(): return TOWNS[game].split().index(w[0])
    P={**{k:v for k,v in ALIAS.items()},**PROG[game]}; hit=[k for k in P if ' '+k+' ' in ' '+t+' ']
    if hit: return P[max(hit,key=len)]
    nowhere[game+': '+place]+=1; return -1

# ---------- Gen 3 ----------
def tc(s):   # "TEAM AQUA" -> "Team Aqua"
    s=re.sub(r"[A-Za-zÉé']+",lambda m:m[0] if m[0]=='PKMN' else m[0].capitalize(),s.replace('{PKMN}','PKMN')).replace('Lt.','Lt.').replace("Pokéfan","Pokéfan")
    return s.replace('Pokéf','Pokéf').replace('Pokémaniac','PokéManiac').replace('Sr. And Jr.','Sr. and Jr.').replace(' And ',' and ')
NM={'SAFARI':'Safari Zone'}
def place3(n):
    n=re.sub(r'Route(\d+)',r'Route \1',n); n=n.replace('_',', ',1) if re.search('City|Town|Island|Route',n.split('_')[0]) else n.replace('_',' '); n=n.replace('_',' ')
    n=re.sub(r'(?<=[a-z.])(?=[A-Z0-9])',' ',n); n=re.sub(r'\bMt ','Mt. ',n).replace('SSAnne','S.S. Anne').replace('SSTidal','S.S. Tidal').replace('Pokemon','Pokémon').replace('Silph Co','Silph Co.').replace('S.S. Anne','S.S. Anne ').replace('  ',' ')
    return re.sub(r'\b(\d+) F\b',r'\1F',n).replace('Co..','Co.').strip()
def gen3(env,game):
    R=os.environ[env].rstrip('/')+'/'; rd=lambda f:open(R+f,encoding='utf8',errors='replace').read()
    cm={}
    for l in rd('charmap.txt').split('\n'):
        m=re.match(r"'(.|\\')'\s*=\s*([0-9A-F]{2})\s*(@.*)?$",l.strip())
        if m: cm.setdefault(m[1].replace("\\'","'"),int(m[2],16))
    enc=lambda s:sum(cm[c] for c in s)
    ex=lambda *f:next(x for x in f if os.path.exists(R+x))
    sn=rd(ex('src/data/text/species_names.h','src/data/text/species_names_en.h')); SN={m[1]:m[2] for m in re.finditer(r'\[(SPECIES_\w+)\]\s*=\s*_\("([^"]*)"\)',sn)}
    cn=rd(ex('src/data/text/trainer_class_names.h','src/data/text/trainer_class_names_en.h')); CN={m[1]:m[2] for m in re.finditer(r'\[(TRAINER_CLASS_\w+)\]\s*=\s*_\("([^"]*)"\)',cn)}
    if not CN:   # Ruby lists the class names in order, without their constants
        L=[l for l in re.findall(r'^\s+(TRAINER_CLASS_\w+)\s*(?:,|$)',rd('include/constants/trainers.h'),re.M)]; N=re.findall(r'_\("([^"]*)"\)',cn); assert abs(len(L)-len(N))<3,(len(L),len(N)); CN=dict(zip(L,N))
    P={}
    for m in re.finditer(r'(\w+)\[\]\s*=\s*\{(.*?)\n\};',rd('src/data/trainer_parties.h'),re.S):
        P[m[1]]=[(re.search(r'\.species\s*=\s*(\w+)',b)[1],int(re.search(r'\.(?:lvl|level)\s*=\s*(\d+)',b)[1]),int(re.search(r'\.iv\s*=\s*(\d+)',b)[1]),[x for x in re.findall(r'MOVE_\w+',b) if x!='MOVE_NONE']) for b in re.split(r'\},?\s*\{',m[2]) if 'species' in b]
    where=collections.OrderedDict()
    for f in sorted(glob.glob(R+'data/maps/*/scripts.inc')):
        z=f.split('/')[-2]
        for t in re.findall(r'\btrainerbattle\w*\s+(?:TRAINER_BATTLE_\w+,\s*)?(TRAINER_\w+)',open(f,encoding='utf8').read()): where.setdefault(t,z)
    lab={}   # battles in shared script files: found through the people on each map
    for f in glob.glob(R+'data/scripts/*.inc'):
        cur=None
        for l in open(f,encoding='utf8'):
            m=re.match(r'(\w+)::?',l)
            if m: cur=m[1]; continue
            m=re.search(r'\btrainerbattle\w*\s+(?:TRAINER_BATTLE_\w+,\s*)?(TRAINER_\w+)',l)
            if m and cur: lab.setdefault(cur,[]).append(m[1])
    for f in sorted(glob.glob(R+'data/maps/*/map.json')):
        d=json.load(open(f,encoding='utf8'))
        for o in (d.get('object_events') or [])+(d.get('coord_events') or []):
            for t in lab.get(o.get('script'),[]): where.setdefault(t,d['name'])
    note={}
    if os.path.exists(R+'constants/version.inc'):   # Magma or Aqua, depending on the version
        ver=''
        for l in rd('constants/version.inc').split('\n'):
            m=re.match(r'\s*\.ifdef (\w+)|\s*\.(else)',l)
            if m: ver=(m[1] or {'Sapphire':'ruby','Ruby':'sapphire'}.get(ver,'')).capitalize()
            m=re.match(r'\s*\.set (TRAINER_\w+), (TRAINER_\w+)',l)
            if m and m[1] in where: where.setdefault(m[2],where[m[1]]); note[m[2]]=ver
    for i in range(1,7): where['TRAINER_GABBY_AND_TY_%d'%i]='Routes 111, 118 and 120'
    src=rd('src/battle_setup.c')+(rd('src/vs_seeker.c') if env=='POKEFIRERED' else '')
    for m in re.finditer(r'(?:REMATCH\(|TRAINER_EYE_TRAINER\(|\{\s*\{)\s*((?:TRAINER_\w+|SKIP)[^()]*?),?\s*\}?,?\s*(?:MAP\()?(?:MAP_|MAP_GROUP)',src):
        ids=[t for t in re.findall(r'TRAINER_\w+',m[1])]
        for k,t in enumerate(dict.fromkeys(ids)):
            if k and ids[0] in where and t not in where: where[t]=where[ids[0]]; note[t]='rematch'

    B={low(m[2]):m for m in BUILD[3]['mon']}
    n=0; skipped=[]
    for m in re.finditer(r'\[(TRAINER_\w+)\]\s*=\s*\{(.*?)\n    \}',rd(ex('src/data/trainers.h','src/data/trainers_en.h')),re.S):
        t,b=m[1],m[2]; pp=re.search(r'\.party\s*=\s*(?:\{\s*\.\w+\s*=\s*)?(?:\w+\()?\s*(\w+Party\w*|s?Party_\w+|gTrainerParty_\w+)',b); name=re.search(r'\.trainerName\s*=\s*_\("([^"]*)"\)',b)[1]
        if not pp or pp[1] not in P: continue
        if t not in where: skipped.append(t); continue
        dbl=re.search(r'\.doubleBattle\s*=\s*TRUE',b); fem='F_TRAINER_FEMALE' in b; cls=CN[re.search(r'\.trainerClass\s*=\s*(\w+)',b)[1]]
        if '{' in name: skipped.append(t); continue
        h=0; party=[]; words=[]
        for sp,lv,iv,mv in P[pp[1]]:
            h+=enc(name)+enc(SN[sp]); pv=(0x80 if dbl else 0x78 if fem else 0x88)+(h<<8)
            nm=core.species(sp); bm=B.get(low(nm)) or B.get(low(nm.split()[0]))
            if not bm: bad['mon '+sp]+=1; continue
            words.append(f'{nm} {lv}'); party.append([bm[0],iv*31//255,(pv&0xffffffff)%25,1 if pv%2==0 else 2,[move(3,x) for x in mv] or 0])
        c=tc(cls); nn=tc(name); lab=c+(' '+nn if nn and nn!=c else '')+(' (double battle)' if dbl else '')
        # rivals carry their starter in the ID
        add(3,game,lab+': '+', '.join(words),place3(where[t]),note.get(t,''),party); n+=1
    print(game,n,'left out',len(skipped),skipped[:400] if V else '')
gen3('POKEEMERALD','Emerald'); gen3('POKERUBY','Ruby, Sapphire'); gen3('POKEFIRERED','FireRed')

# ---------- Gens 4 and 5 ----------
import maps_gen4,maps_gen5
def ds(g,game,G,R,evdir,scdir):
    tr=[l.split('=')[0].strip() for l in open(R+'generated/trainers.txt') if l.strip() and l[0]!='#']; keys={os.path.basename(f)[:-5] for f in glob.glob(R+'res/trainers/data/*.json')}
    where={}; F=(lambda z:(f'{R}res/field/maps/{z}/events.json',f'{R}res/field/maps/{z}/scripts.s')) if g==4 else (lambda z:(f'{R}res/field/events/{z}.json',f'{R}res/field/scripts/{z}.s'))
    zs=[os.path.basename(os.path.dirname(f)) for f in glob.glob(R+'res/field/maps/*/header.json')] if g==4 else [os.path.basename(f)[:-5] for f in glob.glob(R+'res/field/events/*.json')]
    for z in sorted(zs):
        if '_dp_' in z: continue   # left over from Diamond and Pearl
        e,s=F(z)
        J=json.load(open(e,encoding='utf8')) if os.path.exists(e) else {}
        if not isinstance(J,dict): J={}
        for o in J.get('object_events',[])+J.get('npcs',[]):
            t=o.get('trainer') or {}; t=(t.get('id') if isinstance(t,dict) else str(t)) or str(o.get('id','')).replace('LOCALID_','')
            if g==5: t=o['script'].get('trainer','') if isinstance(o.get('script'),dict) else ''
            t=re.sub('^trainer_','',str(t).lower())
            if t in keys: where.setdefault(t,z)
        if os.path.exists(s):
            for l in open(s,encoding='utf8'):
                if re.search(r'^\s*(StartTrainerBattle|StartTagBattle|StartTrainer\w*|CallTrainer\w*Battle\w*|\w*Battle\w*)\s',l):
                    for t in re.findall(r'TRAINER_(\w+)',l):
                        if t.lower() in keys: where.setdefault(t.lower(),z)
    sub=W.FORM; n=0; miss=[]; NUM={}
    for k in sorted((k for k in keys if 'TRAINER_'+k.upper() in tr),key=lambda k:tr.index('TRAINER_'+k.upper())):
        d=json.load(open(f'{R}res/trainers/data/{k}.json')); note=''
        if not d.get('party'): continue
        z=where.get(k)
        if g==4 and '_rematch' in k: note='rematch'; z=z or where.get(re.sub(r'_rematch(_\d+)?$','',k))
        if g==5:
            m=re.match(r'(leader|elite_four|champion)_\w+?(_\d)?$',k)
            if m:
                q=int((m[2] or '_1')[1:]); note=('' if q==1 else 'Challenge Mode') if m[1]=='leader' else ['','rematch','Challenge Mode','rematch, Challenge Mode'][q-1]; z=z or where.get(re.sub(r'_\d$','',k))
        if not z and g==5 and not k.startswith(('bianca','rival','team_plasma','dummy')): z=''   # facilities pick these from lists
        if z is None: miss.append(k); continue
        t=G.label(d); party=[]; st=nature(g,k,d)
        for p,(iv,nat) in zip(d['party'],st):
            num=W.RNG[g][2][p['species']]; f=sub.get((p['species'][8:],p.get('form',0))) if p.get('form') else None
            pid=int(f[1]) if f and f[1].isdigit() else num
            ab=1 if g==4 else p.get('ability',0)
            if not any(m[0]==pid for m in BUILD[g]['mon']): bad[f'mon {p["species"]} {p.get("form")}']+=1
            party.append([pid,iv,nat,ab,[move(g,x) for x in p.get('moves') or [] if x and x!='MOVE_NONE'] or 0])
        pl='Nimbasa City, Big Stadium or Small Court' if not z and re.match('smasher|linebacker|hoopster|striker|infielder|backers',k) else W.pn(z) if z else ''; pl=re.sub(r'\s(\d+)f$',r' \1F',pl); 
        if not re.match(r'route_\d+$',z): pl=re.sub(r'(?<!Route) \d+$','',pl)
        add(g,game,str(t),pl,note,party); n+=1
    print(game,n,'left out',len(miss),miss if V else '')
def nature(g,key,d):   # same sums as stats() in tools/walkthrough/make.py: [(iv, nature)]
    W.stats(g,key,{**d,'party':[]}); tr,cl,sp,fem=W.RNG[g]; tid=tr.index('TRAINER_'+key.upper()); c=cl.index(d['class']); out=[]
    for p in d['party']:
        iv=p['iv_scale' if g==4 else 'difficulty']; r=x=iv+p['level']+sp[p['species']]+tid
        for _ in range(c):
            if g==4: x=(x*1103515245+24691)&0xffffffff; r=x>>16
            else: x=(x*0x5D588B656C078965+2531011)&(2**64-1); r=x>>48
        out.append((iv*31//255,((r<<8)+(120 if d['class'] in fem else 136))%25 if g==4 else r%25))
    return out
ds(4,'Platinum',core.Plat(),core.P,'',''); ds(5,'Black 2, White 2',core.BW2(),core.B,'','')
print('no match:',dict(bad)); print('no badge count:',dict(nowhere))
for g in OUT:
    js='window.TRAINERS=window.TRAINERS||{};window.TRAINERS[%d]='%g+json.dumps(OUT[g],ensure_ascii=False,separators=(',',':'))+';\n'
    open(f'{ROOT}/trainers-gen{g}.js','w',encoding='utf8').write(js); print(g,len(js.encode())//1024,'KB')
