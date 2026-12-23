#!/usr/bin/env python3
"""Builds builder-gen{3..9}.js (learnsets, stats, moves) for the Pokémon builder.
Usage: POKEAPI_CSV=path/to/pokeapi/data/v2/csv python3 tools/builder/make.py
Run tools/tms/make.py first when TM or tutor lists change: move names must match."""
import csv,json,os,re,collections,functools
H=os.path.dirname(os.path.abspath(__file__)); ROOT=H+'/../..'; D=os.environ['POKEAPI_CSV']
R=lambda f:list(csv.DictReader(open(f'{D}/{f}.csv',encoding='utf8')))
GAMES={3:[('Emerald',6),('Ruby, Sapphire',5),('FireRed',7)],4:[('Platinum',9),('Diamond, Pearl',8)],5:[('Black 2, White 2',14),('Black, White',11)],6:[('X, Y',15)],
  7:[('Ultra Sun, Ultra Moon',18)],8:[('Sword, Shield',20),('Legends: Arceus',24)],9:[('Scarlet, Violet',25)]}
VERS={3:'ruby sapphire emerald firered leafgreen',4:'diamond pearl platinum heartgold soulsilver',5:'black white black-2 white-2',6:'x y omega-ruby alpha-sapphire',7:'sun moon ultra-sun ultra-moon',8:'sword shield brilliant-diamond shining-pearl legends-arceus',9:'scarlet violet'}
NATIVE={'alola':7,'galar':8,'hisui':8,'paldea':9}
TYPES='Normal Fighting Flying Poison Ground Rock Bug Ghost Steel Fire Water Grass Electric Psychic Ice Dragon Dark Fairy'.split()   # PokeAPI ids 1..18
ORD={r['id']:int(r['order']) for r in R('version_groups')}
en=lambda f,k,v='name':{r[k]:r[v] for r in R(f) if r['local_language_id']=='9'}
SN=en('pokemon_species_names','pokemon_species_id'); MN=en('move_names','move_id'); AN=en('ability_names','ability_id'); AI={r['id']:r['identifier'] for r in R('abilities')}; AG={r['id']:int(r['generation_id']) for r in R('abilities')}
FN={r['pokemon_form_id']:(r['pokemon_name'] or r['form_name']) for r in R('pokemon_form_names') if r['local_language_id']=='9'}
P={r['id']:r for r in R('pokemon')}; S={r['id']:r for r in R('pokemon_species')}; M={r['id']:r for r in R('moves')}
F={r['pokemon_id']:r for r in R('pokemon_forms') if r['is_default']=='1'}
def grp(f,k):
    d=collections.defaultdict(list)
    for r in R(f): d[r[k]].append(r)
    return d
ST,TP,AB=grp('pokemon_stats','pokemon_id'),grp('pokemon_types','pokemon_id'),grp('pokemon_abilities','pokemon_id'); STP,TPP,ABP=grp('pokemon_stats_past','pokemon_id'),grp('pokemon_types_past','pokemon_id'),grp('pokemon_abilities_past','pokemon_id')
EG=grp('pokemon_egg_groups','species_id'); CH=grp('move_changelog','move_id'); FL=grp('move_flag_map','move_id'); META={r['move_id']:r for r in R('move_meta')}; SC=grp('move_meta_stat_changes','move_id')
# A "past" row for generation N was valid up to and including generation N: take the smallest N >= the generation asked for
def past(rows,g): 
    q=[int(r['generation_id']) for r in rows if int(r['generation_id'])>=g]; return [r for r in rows if int(r['generation_id'])==min(q)] if q else []
def stats(p,g):
    s={int(r['stat_id']):int(r['base_stat']) for r in ST[p]}
    for i in s:
        q=past([r for r in STP[p] if int(r['stat_id'])==i],g)
        if q: s[i]=int(q[0]['base_stat'])
    return [s[i] for i in (1,2,3,4,5,6)]   # HP, Atk, Def, SpA, SpD, Spe
def types(p,g):
    q=past(TPP[p],g) or TP[p]; return [int(r['type_id'])-1 for r in sorted(q,key=lambda r:int(r['slot']))]
def abils(p,g):
    a={int(r['slot']):r['ability_id'] for r in AB[p]}
    for sl in (1,2,3):
        q=past([r for r in ABP[p] if int(r['slot'])==sl],g)
        if q: a[sl]=q[0]['ability_id']
    if g<5: a.pop(3,None)
    o=[]
    for sl in sorted(a):
        if a[sl] and AG[a[sl]]<=g and a[sl] not in o: o.append(a[sl])
    return o
SKIP=re.compile(r'-(mega.*|primal|gmax|totem.*|.*-cap|cosplay|rock-star|belle|pop-star|phd|libre|rainy|sunny|snowy|zen|galar-zen|blade|ash|battle-bond|busted|.*busted|meteor|.*-meteor|orange|yellow|green|blue|indigo|violet|school|noice|gulping|gorging|hangry|eternamax|.*-build|.*-mode|hero|stellar|terastal|complete|.*power-construct|dada|original|ultra|three-segment|family-of-three|droopy|stretchy|.*-plumage|roaming|own-tempo|pirouette|starter)$')
MOD=re.compile(r'-(alola|galar|hisui|paldea)')
def slug(p): return P[p]['identifier']
def show(p):
    n=SN[P[p]['species_id']]; d=P[p]['is_default']=='1'; f=FN.get(F[p]['id'],'') if p in F else ''
    if d:
        q={'deoxys-normal':'Normal','wormadam-plant':'Plant','giratina-altered':'Altered','shaymin-land':'Land','basculin-red-striped':'Red-Striped','tornadus-incarnate':'Incarnate','thundurus-incarnate':'Incarnate','landorus-incarnate':'Incarnate','enamorus-incarnate':'Incarnate','keldeo-ordinary':'Ordinary','meowstic-male':'♂','pumpkaboo-average':'Average','gourgeist-average':'Average','oricorio-baile':'Baile','lycanroc-midday':'Midday','toxtricity-amped':'Amped','indeedee-male':'♂','urshifu-single-strike':'Single Strike','basculegion-male':'♂','oinkologne-male':'♂','ogerpon':'Teal Mask','zygarde-50':'50%'}.get(slug(p))
        return n+(f' ({q})' if q else '')
    if MOD.search(slug(p)) and 'tauros' not in slug(p) and 'darmanitan' not in slug(p): return f or n
    q=slug(p)[len(S[P[p]['species_id']]['identifier'])+1:]
    q={'pom-pom':'Pom-Pom','pau':"Pa'u",'female':'♀','10':'10%','hisui':'Hisuian','galar-standard':'Galarian','white-striped':'White-Striped','blue-striped':'Blue-Striped'}.get(q) or q.replace('-breed','').replace('paldea-','Paldean ').replace('-mask','').replace('-',' ').title()
    return f'{n} ({q})'
def prev(p,have):   # the Pokémon it evolves from, or None
    e=S[P[p]['species_id']]['evolves_from_species_id']
    if not e or slug(p)=='floette-eternal': return None   # the Eternal Flower Floette can't be evolved into
    m=MOD.search(slug(p)); s=slug(p); c=[q for q in have if P[q]['species_id']==e]
    if not c: return None
    sp={'obstagoon':'linoone-galar','sirfetchd':'farfetchd-galar','mr-rime':'mr-mime-galar','runerigus':'yamask-galar','perrserker':'meowth-galar','cursola':'corsola-galar','overqwil':'qwilfish-hisui','sneasler':'sneasel-hisui','basculegion-male':'basculin-white-striped','basculegion-female':'basculin-white-striped','clodsire':'wooper-paldea'}.get(s)
    for q in c:
        if sp and slug(q)==sp: return q
    if sp: return None
    for q in c:
        if m and m[1] in slug(q): return q
    for q in c:   # Wormadam from its own cloak, Gourgeist from its own size
        if slug(q).split('-',1)[1:]==s.split('-',1)[1:] and '-' in s: return q
    d=[q for q in c if P[q]['is_default']=='1']; return d[0] if d else c[0]
def at(i,k,vg):
    for r in sorted((r for r in CH.get(i,[]) if ORD[r['changed_in_version_group_id']]>ORD[vg]),key=lambda r:ORD[r['changed_in_version_group_id']]):
        if r[k]: return r[k]
    return M[i][k]
PHYS=set('Normal Fighting Flying Poison Ground Rock Bug Ghost Steel'.split())
LA={}
for l in open(H+'/lamoves.txt',encoding='utf8'):
    if l[0]!='#': n,p,a,pp=l.strip().split('|'); LA[n]=(int(p),int(a),int(pp))
exec(open(H+'/rules.py',encoding='utf8').read())
def move(i,vg,g):
    """[name, type, class 0 physical / 1 special / 2 status, power, accuracy (0 = never misses), PP, story value, competitive value, special damage rule, tags, note]"""
    s=M[i]['identifier']; t=TYPES[int(at(i,'type_id',vg))-1] if int(at(i,'type_id',vg))<=18 else 'Normal'; pw=102 if s=='return' else int(at(i,'power',vg) or 0); ac=int(at(i,'accuracy',vg) or 0); pp=int(at(i,'pp',vg) or 0); c=M[i]['damage_class_id']; n=MN[i]
    cls=2 if c=='1' else (0 if t in PHYS else 1) if g==3 else 0 if c=='2' else 1
    if vg=='24' and n in LA: pw,ac,pp=LA[n]; ac=0 if ac==101 else ac; cls=0 if cls==2 and pw else cls
    st,cp,kind,tags,note=rule(s,g,vg,cls,pw,ac,pp,META.get(i,{}),SC.get(i,[]),{x['move_flag_id'] for x in FL.get(i,[])},M[i])
    return [n,TYPES.index(t),cls,pw,ac,pp,round(st,3),round(cp,3),kind,tags,note]
EV={}
t=open(ROOT+'/evolutions.js',encoding='utf8').read(); EV=json.loads(t[t.index('{'):t.rindex('}')+1])
PM=collections.defaultdict(lambda:collections.defaultdict(list))
for r in R('pokemon_moves'): PM[r['version_group_id']][r['pokemon_id']].append((r['pokemon_move_method_id'],r['move_id'],int(r['level'] or 0)))
VID={r['identifier']:r['id'] for r in R('versions')}; WILD=collections.defaultdict(set)
ENC=R('encounters'); VN={v:k for k,v in VID.items()}
for r in ENC: WILD[r['version_id']].add(r['pokemon_id'])
DEX=grp('pokemon_dex_numbers','pokedex_id'); B36='0123456789abcdefghijklmnopqrstuvwxyz'; b2=lambda n:B36[n//36]+B36[n%36]
import subprocess
TR=json.loads(subprocess.run(['node','-e','global.window={};require(process.argv[1]);const o={};for(const g in window.DEX)o[g]=window.DEX[g].rows.map(r=>[r[0],r[7]&&r[7].f||""]);console.log(JSON.stringify(o))',os.path.abspath(ROOT+'/data.js')],capture_output=True,text=True).stdout)
SNACK='articuno zapdos moltres raikou entei suicune lugia ho-oh latias latios kyogre groudon rayquaza cobalion terrakion virizion reshiram zekrom kyurem solgaleo lunala necrozma kubfu glastrier spectrier meloetta-aria urshifu-single-strike urshifu-rapid-strike kyurem-black kyurem-white necrozma-dusk necrozma-dawn'.split()
FOSSIL='omanyte kabuto aerodactyl lileep anorith cranidos shieldon tirtouga archen tyrunt amaura'.split()
DYNAMAX='mewtwo raikou entei suicune lugia ho-oh latias latios kyogre groudon rayquaza uxie mesprit azelf dialga palkia heatran giratina-altered cresselia tornadus-incarnate thundurus-incarnate landorus-incarnate reshiram zekrom kyurem kyurem-black kyurem-white xerneas yveltal zygarde-50 tapu-koko tapu-lele tapu-bulu tapu-fini cosmog nihilego buzzwole pheromosa xurkitree celesteela kartana guzzlord stakataka blacephalon necrozma-dusk necrozma-dawn tornadus-therian thundurus-therian landorus-therian treecko torchic mudkip bulbasaur squirtle charmander'.split()
PID={slug(p):p for p in P}
TMS=json.loads(subprocess.run(['node','-e','global.window={};require(process.argv[1]);console.log(JSON.stringify(window.TMS))',os.path.abspath(ROOT+'/tms.js')],capture_output=True,text=True).stdout)
eff={(int(r['damage_type_id']),int(r['target_type_id'])):int(r['damage_factor']) for r in R('type_efficacy')}
effp=grp('type_efficacy_past','damage_type_id')
def chart(g):
    o=[]
    for a in range(1,19):
        r=''
        for b in range(1,19):
            q=past([x for x in effp[str(a)] if int(x['target_type_id'])==b],g); r+={0:'0',50:'1',100:'2',200:'4'}[int(q[0]['damage_factor']) if q else eff[a,b]]
        o.append(r)
    return o
# evolutions.js holds today's methods: these were different in older generations
OLD={}
for g,p in {4:'Mt. Coronet',5:'Chargestone Cave',6:'Kalos Route 13',7:'Vast Poni Canyon or Blush Mountain'}.items():
    for n in ('Magnezone','Probopass')+(('Vikavolt',) if g==7 else ()): OLD[n,g]='Level up at '+p
for g,(a,b) in {4:('Eterna Forest','Route 217'),5:('Pinwheel Forest','Twist Mountain'),6:('Kalos Route 20','Frost Cavern'),7:('Lush Jungle','Mount Lanakila')}.items(): OLD['Leafeon',g]=f'Level up by the Moss Rock in {a}'; OLD['Glaceon',g]=f'Level up by the Ice Rock in {b}'
for g in (3,4): OLD['Milotic',g]='Raise its Beauty, then level up'
for g in (6,7): OLD['Sylveon',g]='Level up knowing a Fairy move, with high affection'
OLD['Crabominable',7]='Level up at Mount Lanakila'
# ---------- what you can have with N badges (progress.txt) ----------
import unicodedata,math
norm=lambda t:re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFD',t.lower()).encode('ascii','ignore').decode()).strip()
PROG={}
for l in open(H+'/progress.txt',encoding='utf8'):
    l=l.strip()
    if not l or l[0]=='#': continue
    if l.startswith('== '):
        n,b,m,x=[q.strip() for q in l[3:].split('|')]; kv=lambda t:{a.rsplit(' ',1)[0].strip():int(a.rsplit(' ',1)[1]) for a in t.split(',')}
        cur=PROG[n]=dict(b=[q.strip() for q in b.split(',')],m=kv(m),x=kv(x),p={},items={}); continue
    if l.startswith('items '): 
        k,v=l[6:].split(':',1)
        for q in v.split(','): cur['items'][norm(q)]=int(k)
        continue
    k,v=l.split(':',1)
    for q in v.split(','): assert norm(q) not in cur['p'],q; cur['p'][norm(q)]=int(k)
def place(P_,t):   # longest name at the start of a PokeAPI location
    w=t.split(); 
    for n in range(len(w),0,-1):
        k=' '.join(w[:n])
        if k in P_['p']: return P_['p'][k]
def ingame(P_,text):   # stage of a TM or tutor place; None if no known place is in it
    best=None; SEG.clear()
    for seg in re.split(r'; ',text):
        t=' '+norm(seg)+' '; st=[]; u=t
        for k in sorted(P_['p'],key=len,reverse=True):
            if ' '+k+' ' in u: st.append(P_['p'][k]); u=u.replace(' '+k+' ',' | ')
        g=re.search(r' gym ',t)
        if g and seg.split(' Gym')[0].split(' ')[-1] in GYM: st=[GYM[seg.split(' Gym')[0].split(' ')[-1]]]
        if not st: SEG.append(None); continue
        v=max(st)
        for m in re.findall(r'\(([^)]*)\)',seg):
            for q in re.split(r',| or ',m): v=max(v,P_['m'].get(norm(q),0))
        if 'after the League' in seg or 'after becoming Champion' in seg: v=len(P_['b'])+1
        q=re.search(r'from (\d) stars',seg)
        if q: v=max(v,{3:2,6:4}[int(q[1])])
        SEG.append(v); best=v if best is None else min(best,v)
    return best
GYM={}; SEG=[]
def gyms(P_,towns): GYM.clear(); GYM.update({t:i+1 for i,t in enumerate(towns.split()) if t!='-'})
TOWNS={'Emerald':'Rustboro Dewford Mauville Lavaridge Petalburg Fortree Mossdeep Sootopolis','Ruby, Sapphire':'Rustboro Dewford Mauville Lavaridge Petalburg Fortree Mossdeep Sootopolis','FireRed':'Pewter Cerulean Vermilion Celadon Fuchsia Saffron Cinnabar Viridian',
 'Platinum':'Oreburgh Eterna Hearthome Veilstone Pastoria Canalave Snowpoint Sunyshore','Diamond, Pearl':'Oreburgh Eterna Veilstone Pastoria Hearthome Canalave Snowpoint Sunyshore','Black 2, White 2':'Aspertia Virbank Castelia Nimbasa Driftveil Mistralton Opelucid Humilau',
 'Black, White':'Striaton Nacrene Castelia Nimbasa Driftveil Mistralton Icirrus Opelucid','X, Y':'Santalune Cyllage Shalour Coumarine Lumiose Laverre Anistar Snowbelle','Sword, Shield':'Turffield Hulbury Motostoke Stow-on-Side Ballonlea Circhester Spikemuth Hammerlocke'}
ENCV={'Emerald':'emerald','Ruby, Sapphire':'ruby sapphire','FireRed':'firered','Platinum':'platinum','Diamond, Pearl':'diamond pearl','Black 2, White 2':'black-2 white-2','Black, White':'black white','X, Y':'x y','Ultra Sun, Ultra Moon':'ultra-sun ultra-moon','Sword, Shield':'sword shield the-isle-of-armor-sword the-isle-of-armor-shield the-crown-tundra-sword the-crown-tundra-shield'}
STARTERS={'Emerald':['treecko torchic mudkip'],'Ruby, Sapphire':['treecko torchic mudkip'],'FireRed':['bulbasaur charmander squirtle'],'Platinum':['turtwig chimchar piplup'],'Diamond, Pearl':['turtwig chimchar piplup'],'Black 2, White 2':['snivy tepig oshawott'],
 'Black, White':['snivy tepig oshawott'],'X, Y':['chespin fennekin froakie','bulbasaur charmander squirtle'],'Ultra Sun, Ultra Moon':['rowlet litten popplio'],'Sword, Shield':['grookey scorbunny sobble'],'Legends: Arceus':['rowlet cyndaquil oshawott'],'Scarlet, Violet':['sprigatito fuecoco quaxly']}
AREA={r['id']:r for r in R('location_areas')}; LOC={r['id']:r['identifier'] for r in R('locations')}; SLOT={r['id']:r for r in R('encounter_slots')}; METH={r['id']:r['identifier'] for r in R('encounter_methods')}
CV={r['id']:r['identifier'] for r in R('encounter_condition_values')}; COND=collections.defaultdict(list)
for r in R('encounter_condition_value_map'): COND[r['encounter_id']].append(CV[r['encounter_condition_value_id']])
REG=re.compile(r'^(hoenn|kanto|sinnoh|unova|kalos|alola|galar) (?!mine)')
PK=os.environ.get('PKHEX','')   # a PKHeX checkout: wild tables for Legends: Arceus and Scarlet/Violet, which PokeAPI lacks
def pkl(f):
    b=open(f'{PK}/PKHeX.Core/Resources/legality/wild/{f}','rb').read(); n=int.from_bytes(b[2:4],'little'); o=[int.from_bytes(b[4+4*i:8+4*i],'little') for i in range(n+1)]; return [b[o[i]:o[i+1]] for i in range(n)]
def names(f): return open(f'{PK}/PKHeX.Core/Resources/text/locations/{f}',encoding='utf-8-sig').read().split('\n')
def sources(n,g,have):
    """{pokemon id: {(badges, lowest level)}} for one game, starters left out; prints places progress.txt doesn't know."""
    P_=PROG[n]; out=collections.defaultdict(set); miss=set(); last=len(P_['b'])+1; first={S_ for q in STARTERS[n] for S_ in q.split()}; byn={}
    for p in have: byn.setdefault(P[p]['species_id'],[]).append(p)
    if n in ENCV:
        for r in ENC:
            if VN[r['version_id']] not in ENCV[n].split(): continue
            a=AREA[r['location_area_id']]; t=REG.sub('',norm(LOC[a['location_id']])); t=norm(t.replace('sea route','route')+' '+(a['identifier'] or '')); t=re.sub(r' (north|south|east|west) towards.*',r' \1',t)
            m=METH[SLOT[r['encounter_slot_id']]['encounter_method_id']]; lv=int(r['min_level']); c=' '.join(COND[r['id']]); sl=slug(r['pokemon_id'])
            if 'pokecenter' in t: continue
            if m in ('gift','static') and sl in first and lv<=10 and not re.search('safari|dojo|leons|honor',t): continue
            s=place(P_,t+' '+norm(m)); 
            q=[place(P_,t+' '+k) for k in ('gift','static') if m==k]
            if s is None: miss.add(t); continue
            s=max(s,P_['m'].get(norm(m),0))
            if re.search('slot2-(?!none)|other-event|virtual-console',c): continue
            if m=='max-raid':
                star=int((re.search('rating-(\\d)',c) or [0,3])[1]); s=max(s,(0,0,0,3,6,8)[star]); lv=max(lv,5+10*star)
            if re.search('radar-on|swarm-yes',c) and g==4: s=max(s,last)
            if re.search('hall-of-fame|(?<!before-)national-dex|elite-four|champion',c): s=max(s,last)
            if n=='Sword, Shield' and m not in('gift','npc-trade','gift-egg','max-raid'): s=max(s,min(8,max(0,math.ceil((lv-20)/5))))   # you can't catch stronger Pokémon
            p=r['pokemon_id']
            if p in IXH(have): out[p].add((s,lv))
    elif PK and g==8:
        L_=names('gen8a/text_la_00000_en.txt')
        for d in pkl('Gen8/encounter_la.pkl'):
            k=d[0]; loc=[L_[i] for i in d[1:1+k]]; al=k+1+((k+1)&1); typ,ct=d[al],d[al+1]; ss=[place(P_,norm(x)) for x in loc]; ss=[x if x is not None else SUB(norm(y)) for x,y in zip(ss,loc)]; ss=[x for x in ss if x is not None]
            if not ss: miss.add('/'.join(loc)); continue
            for i in range(ct):
                e=d[al+2+8*i:al+10+8*i]; sp=str(e[0]|e[1]<<8); q=byn.get(sp,[])
                q=[x for x in q if 'hisui' in slug(x)] or q
                for x in (q if e[2]==0 or len(q)==1 else q[e[2]:e[2]+1] or q): out[x].add((min(ss)+(1 if typ==1 and min(ss)<2 else 0),e[4]))
        for m in re.finditer(r'new\((\d+),(\d+),(\d+)[^)]*\) \{ Location = (\d+)(.*)',open(PK+'/PKHeX.Core/Legality/Encounters/Data/Gen8/Encounters8a.cs').read()):
            sp,f,lv,loc=m[1].lstrip('0'),int(m[2]),int(m[3]),int(m[4]); q=byn.get(sp,[]); t=norm(L_[loc])
            if lv==5 or sp=='201' and f: continue
            for x in ([y for y in q if 'hisui' in slug(y)] or q)[:1]: out[x].add((6 if lv>=60 or 'FatefulEncounter' in m[5] else place(P_,t) if place(P_,t) is not None else 5,lv))
    elif PK and g==9:
        L_=names('gen9/text_sv_00000_en.txt'); cap=lambda lv:min(8,max(0,math.ceil((lv-20)/5)))
        def add(sp,form,lv,loc,static=0):
            q=byn.get(str(sp),[]); nm=norm(L_[loc]) if loc<len(L_) else ''
            s=9 if loc>=118 and re.search('area zero|research|zero|biome|terarium|blueberry|torchlit|chargestone cavern',nm) else cap(lv)
            q=q if len(q)<2 or not form else (q[form:form+1] or q)
            if q and form==0 and len(q)>1: q=q[:1]
            for x in q: out[x].add((s,lv))
        for d in pkl('Gen9/encounter_wild_paldea.pkl'):
            for i in range(4,len(d)-7,8): add(d[i]|d[i+1]<<8,d[i+2],d[i+4],d[2] or d[0])
        for m in re.finditer(r'Species = (\d+),.*?Level = (\d+), Location = (\d+)(.*)',open(PK+'/PKHeX.Core/Legality/Encounters/Data/Gen9/Encounters9.cs').read()):
            sp,lv,loc=int(m[1]),int(m[2]),int(m[3]); f=re.search(r'Form = (\d+)',m[4]); 
            if sp in(906,909,912) and lv==5: continue
            if loc==0 or lv==1: continue
            if lv>=68 and sp not in(1014,1015,1016,1017,168): s=9; [out[x].add((s,lv)) for x in byn.get(str(sp),[])[:1]]
            else: add(sp,int(f[1]) if f else 0,lv,loc)
    if miss: print('  no stage for:',n,sorted(miss)[:60])
    return {p:pareto(v) for p,v in out.items()}
def pareto(v):
    r=[]
    for s,l in sorted(v):
        if not r or l<r[-1][1]: r.append([s,l])
    return r
@functools.lru_cache(None)
def _ix(t): return frozenset(t)
IXH=lambda h:_ix(tuple(h))
def SUB(t): return None
# ---------- best places to train each stat, from the encounter rates ----------
EFF=collections.defaultdict(lambda:[0]*6)
for r in R('pokemon_stats'):
    if int(r['stat_id'])<7: EFF[r['pokemon_id']][int(r['stat_id'])-1]=int(r['effort'])
LN=en('location_names','location_id')
def evspots(n):
    """{stat: [[badges, place, EVs per battle, "Pokémon 60%, ...", lowest level]]}, better ones as badges go up"""
    if n not in ENCV: return {}
    P_=PROG[n]; T=collections.defaultdict(lambda:collections.defaultdict(float)); info={}; last=len(P_['b'])+1; one=ENCV[n].split()[0]
    for r in ENC:
        if VN[r['version_id']] not in ([one] if n!='Sword, Shield' else ['sword','the-isle-of-armor-sword','the-crown-tundra-sword']): continue
        m=METH[SLOT[r['encounter_slot_id']]['encounter_method_id']]
        if m not in('walk','surf','horde','seaweed','yellow-flowers','red-flowers','purple-flowers','rough-terrain'): continue
        c=COND[r['id']]
        if any(re.search('swarm-yes|radar-on|slot2-(?!none)|weather-(?!normal)|time-(night|morning)|season-(?!spring)|trash|hall-of-fame',x) for x in c): continue
        if n in('Platinum','Diamond, Pearl') and any('time' in x and 'day' not in x for x in c): continue
        a=AREA[r['location_area_id']]; t=REG.sub('',norm(LOC[a['location_id']])); t=norm(t.replace('sea route','route')+' '+(a['identifier'] or '')); t=re.sub(r' (north|south|east|west) towards.*',r' \1',t)
        if re.search('safari|marsh|altering|mirage|pokecenter|anne',t) or r['pokemon_id'] in('805','806'): continue   # you can't defeat anything there, or it's rarely open
        s=place(P_,t+' '+norm(m)); 
        if s is None: continue
        k=(r['location_area_id'],m); s=max(s,P_['m'].get(norm(m),0)); lv=int(r['min_level'])
        T[k][r['pokemon_id']]+=int(SLOT[r['encounter_slot_id']]['rarity'])
        nm=LN[a['location_id']]; x=re.search(r'(north|south|east|west)-towards',a['identifier'] or ''); f=re.fullmatch(r'(b?\d+f)(-.*)?',a['identifier'] or '')
        nm+=f' ({x[1]})' if x else ' '+f[1].upper() if f else ''
        i=info.setdefault(k,[s,nm,lv]); i[2]=min(i[2],lv)
    out={}
    for st in range(6):
        c=[]
        for k,v in T.items():
            tot=sum(v.values()); e=lambda j:sum(EFF[p][j]*w for p,w in v.items())/tot; good=e(st); bad=sum(e(j) for j in range(6))-good; mult=5 if k[1]=='horde' else 1
            if good<.35: continue
            who=sorted(((w,p) for p,w in v.items() if EFF[p][st]),reverse=True)[:3]
            c.append((info[k][0],(good-.9*bad)*mult-info[k][2]*.004,[info[k][0],info[k][1]+{'surf':', surfing','horde':', hordes','seaweed':', underwater'}.get(k[1],''),round(good*mult,1),', '.join(f'{SN[P[p]["species_id"]]} {round(100*w/tot)}%' for w,p in who),info[k][2]]))
        r=[]; b=-9
        for s0,q,e_ in sorted(c,key=lambda t:(t[0],-t[1])):
            if q>b+.05: 
                if r and r[-1][0]==s0: continue
                r.append(e_); b=q
        out[st]=r
    return out
def evostage(n,text):   # badges needed for an evolution's item or place
    P_=PROG[n]; q=re.search(r"(?:Use|holding|for|by the|at) (?:a |the )?([A-Z][^,(:]*?)(?: in | on | during| at | knowing|$|,|\(|:)",text)
    if not q or text.startswith('Lv.') and 'arch' not in text: return 0
    k=norm(q[1])
    if k in P_['items']: return P_['items'][k]
    for w,v in P_['items'].items():
        if w in norm(text): return v
    if text.startswith('Trade for'): return 0
    return P_['items'].get('other',0) if re.search('Use|holding',text) else 0
def main():
    for g,L in GAMES.items():
        have=[p for p in P if any(p in PM[str(v)] for _,v in L) and not SKIP.search(slug(p))]
        have=[p for p in have if not re.match(r'(minior|squawkabilly|maushold|dudunsparce|tatsugiri|koraidon|miraidon)-',slug(p)) or P[p]['is_default']=='1']
        have.sort(key=lambda p:(int(P[p]['species_id']),int(p))); ix={p:i for i,p in enumerate(have)}
        # obtainable: wild or gift in one of the generation's games, in this site's tracker, or related to one that is
        ob=set()
        for v in VERS[g].split(): ob|={p for p in WILD[VID[v]] if p in ix}
        nums=collections.defaultdict(set)
        for n,f in TR[str(g)]: nums[str(n)].add(f)
        trk={p for p in have if P[p]['species_id'] in nums and (P[p]['is_default']=='1' or slug(p) in nums[P[p]['species_id']])}
        ob|=trk
        # PokeAPI's encounters miss some rods, gifts, fossils and Dynamax Adventures: add the regional dexes and those
        for d in {3:'4',4:'5 6',5:'8 9',6:'12 13 14 15',7:'21',8:'27 28 29 30'}.get(g,'').split():
            q={r['species_id'] for r in DEX[d]}; ob|={p for p in have if P[p]['species_id'] in q and S[P[p]['species_id']]['is_mythical']!='1' and (not MOD.search(slug(p)) or NATIVE[MOD.search(slug(p))[1]]==g)}
        if 4<=g<=8: ob|={p for p in have if slug(p) in FOSSIL}
        if g==8: ob|={p for p in have if slug(p) in DYNAMAX}
        if g==9: ob|={p for p in have if any(P[p]['species_id'] in {r['species_id'] for r in DEX[d]} for d in('31','32','33')) and (not MOD.search(slug(p)) or 'paldea' in slug(p))}|{p for p in have if slug(p) in SNACK}
        ob={p for p in ob if slug(p)!='floette-eternal'}; trk={p for p in trk if slug(p)!='floette-eternal' or g>8}
        pv={p:prev(p,have) for p in have}
        while 1:
            n=len(ob)
            for p in have:
                q=pv[p]; m=MOD.search(slug(p))
                if q and q in ob and (not m or MOD.search(slug(q)) or NATIVE[m[1]]==g): ob.add(p)
                if q and p in ob: ob.add(q)
            if len(ob)==n: break
        mon=[]
        for p in have:
            sp=S[P[p]['species_id']]; q=pv[p]; m=MOD.search(slug(p)); ev=''
            if q:
                num=P[p]['species_id']; ev=EV.get(f'{num}|{slug(p)}') or EV.get(num) or ''; ev=OLD.get((SN[num],g)) or ev.split(': ',1)[-1]
            can=1 if q and (not m or MOD.search(slug(q)) or NATIVE[m[1]]==g) else 0
            fl=(1 if sp['is_legendary']=='1' else 0)|(2 if sp['is_mythical']=='1' else 0)|(4 if p in ob else 0)|(8 if p in trk else 0)|(16 if can else 0)
            mon.append([int(p),int(sp['id']),show(p),types(p,g),stats(p,g),[AI[a] for a in abils(p,g)],int(P[p]['weight']),ix[q] if q else -1,ev,fl,[int(x['egg_group_id']) for x in EG[P[p]['species_id']]],slug(p)])
        games=[]
        for n,v in L:
            v=str(v); used=sorted({m for p in have for _,m,_ in PM[v].get(p,[])},key=int); mi={m:k for k,m in enumerate(used)}; learn={}
            for p in have:
                if p not in PM[v]: continue
                if v=='7' and slug(p) in('deoxys-normal','deoxys-defense') or v=='6' and slug(p) in('deoxys-normal','deoxys-attack','deoxys-defense') or v=='5' and slug(p) in('deoxys-attack','deoxys-defense','deoxys-speed'): continue
                a={'1':{},'4':set(),'3':set(),'2':set(),'13':set()}
                for k,m,l in PM[v][p]:
                    if k=='1': a['1'][m]=min(l,a['1'].get(m,999))
                    elif k=='10' and 'rotom' in slug(p): a['13'].add(m)   # Rotom's form moves
                    elif k in a: a[k].add(m)
                e=lambda k:''.join(b2(mi[m]) for m in sorted(a[k],key=int))
                learn[ix[p]]=[''.join(b2(mi[m])+b2(l) for m,l in sorted(a['1'].items(),key=lambda x:(x[1],int(x[0])))),e('4'),e('3'),e('2')]+([e('13')] if a['13'] else [])
            P_=PROG[n]; gyms(P_,TOWNS.get(n,'')); src=sources(n,g,[p for p in have if ix[p] in learn]); tm={}
            for li,T in enumerate(TMS[str(g)]):
                if T['n']!=n and not T['n'].startswith(n+':'): continue
                for r in T['rows']:
                    st=ingame(P_,r[5]) if g<9 else 9 if all(re.search('Area Zero|Blueberry|Terarium',q) for q in r[5].split('; ')) else 0
                    many=[x if x is not None else st for x in SEG] if g<9 else []
                    if st is None: print('  no stage for',n,r[0],r[5]); st=0
                    if len(many)>1 and max(many)>min(many): st=many   # one number per place: the builder hides the ones you can't reach
                    if st: tm[f"{li}_{re.sub('[^a-z0-9]','',r[1].lower())}"]=st
            evs={ix[p]:e for p in have for e in [evostage(n,mon[ix[p]][8])] if e and ix[p] in learn and mon[ix[p]][9]&16}
            sl={slug(p):ix[p] for p in have}
            games.append({'n':n,'badges':P_['b'],'egg':P_['x']['egg'],'rem':P_['x']['rem'],'src':{ix[p]:v for p,v in src.items()},'tm':tm,'evo':evs,'ev':evspots(n),'start':[[sl[q] for q in x.split()] for x in STARTERS[n]],'vg':int(v),'moves':[move(m,v,g) for m in used],'learn':learn})
        an={AI[a]:AN[a] for p in have for a in abils(p,g)}
        js=f'// Generated by tools/builder/make.py, do not edit.\nwindow.BUILD=window.BUILD||{{}};window.BUILD[{g}]='+json.dumps({'types':TYPES,'chart':chart(g),'abil':an,'mon':mon,'games':games},ensure_ascii=False,separators=(',',':'))+';\n'
        open(f'{ROOT}/builder-gen{g}.js','w',encoding='utf8').write(js); print(g,len(js)//1024,'KB',len(have),'mon',len(ob),'obtainable',len(trk),'tracker',[(x['n'],len(x['learn']),len(x['moves'])) for x in games], 'not obtainable:',' '.join(slug(p) for p in have if p not in ob)[:300])
if __name__=='__main__': main()
