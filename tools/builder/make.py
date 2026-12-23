#!/usr/bin/env python3
"""Builds builder-gen{3..9}.js (learnsets, stats, moves) for the Pokémon builder.
Usage: POKEAPI_CSV=path/to/pokeapi/data/v2/csv python3 tools/builder/make.py
Run tools/tms/make.py first when TM or tutor lists change: move names must match."""
import csv,json,os,re,collections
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
    s=M[i]['identifier']; t=TYPES[int(at(i,'type_id',vg))-1] if int(at(i,'type_id',vg))<=18 else 'Normal'; pw=int(at(i,'power',vg) or 0); ac=int(at(i,'accuracy',vg) or 0); pp=int(at(i,'pp',vg) or 0); c=M[i]['damage_class_id']; n=MN[i]
    cls=2 if c=='1' else (0 if t in PHYS else 1) if g==3 else 0 if c=='2' else 1
    if vg=='24' and n in LA: pw,ac,pp=LA[n]; ac=0 if ac==101 else ac; cls=0 if cls==2 and pw else cls
    st,cp,kind,tags,note=rule(s,g,vg,cls,pw,ac,pp,META.get(i,{}),SC.get(i,[]),{x['move_flag_id'] for x in FL.get(i,[])},M[i])
    return [n,TYPES.index(t),cls,pw,ac,pp,round(st,3),round(cp,3),kind,tags,note]
EV={}
t=open(ROOT+'/evolutions.js',encoding='utf8').read(); EV=json.loads(t[t.index('{'):t.rindex('}')+1])
PM=collections.defaultdict(lambda:collections.defaultdict(list))
for r in R('pokemon_moves'): PM[r['version_group_id']][r['pokemon_id']].append((r['pokemon_move_method_id'],r['move_id'],int(r['level'] or 0)))
VID={r['identifier']:r['id'] for r in R('versions')}; WILD=collections.defaultdict(set)
for r in R('encounters'): WILD[r['version_id']].add(r['pokemon_id'])
DEX=grp('pokemon_dex_numbers','pokedex_id'); B36='0123456789abcdefghijklmnopqrstuvwxyz'; b2=lambda n:B36[n//36]+B36[n%36]
import subprocess
TR=json.loads(subprocess.run(['node','-e','global.window={};require(process.argv[1]);const o={};for(const g in window.DEX)o[g]=window.DEX[g].rows.map(r=>[r[0],r[7]&&r[7].f||""]);console.log(JSON.stringify(o))',os.path.abspath(ROOT+'/data.js')],capture_output=True,text=True).stdout)
SNACK='articuno zapdos moltres raikou entei suicune lugia ho-oh latias latios kyogre groudon rayquaza cobalion terrakion virizion reshiram zekrom kyurem solgaleo lunala necrozma kubfu glastrier spectrier meloetta-aria urshifu-single-strike urshifu-rapid-strike kyurem-black kyurem-white necrozma-dusk necrozma-dawn'.split()
FOSSIL='omanyte kabuto aerodactyl lileep anorith cranidos shieldon tirtouga archen tyrunt amaura'.split()
DYNAMAX='mewtwo raikou entei suicune lugia ho-oh latias latios kyogre groudon rayquaza uxie mesprit azelf dialga palkia heatran giratina-altered cresselia tornadus-incarnate thundurus-incarnate landorus-incarnate reshiram zekrom kyurem kyurem-black kyurem-white xerneas yveltal zygarde-50 tapu-koko tapu-lele tapu-bulu tapu-fini cosmog nihilego buzzwole pheromosa xurkitree celesteela kartana guzzlord stakataka blacephalon necrozma-dusk necrozma-dawn tornadus-therian thundurus-therian landorus-therian treecko torchic mudkip bulbasaur squirtle charmander'.split()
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
            games.append({'n':n,'vg':int(v),'moves':[move(m,v,g) for m in used],'learn':learn})
        an={AI[a]:AN[a] for p in have for a in abils(p,g)}
        js=f'// Generated by tools/builder/make.py, do not edit.\nwindow.BUILD=window.BUILD||{{}};window.BUILD[{g}]='+json.dumps({'types':TYPES,'chart':chart(g),'abil':an,'mon':mon,'games':games},ensure_ascii=False,separators=(',',':'))+';\n'
        open(f'{ROOT}/builder-gen{g}.js','w',encoding='utf8').write(js); print(g,len(js)//1024,'KB',len(have),'mon',len(ob),'obtainable',len(trk),'tracker',[(x['n'],len(x['learn']),len(x['moves'])) for x in games], 'not obtainable:',' '.join(slug(p) for p in have if p not in ob)[:300])
if __name__=='__main__': main()
