import json,re,sys,html as H
from core import *
from enc import need,plat,bw
import maps_gen4,maps_gen5
T='Normal Fire Water Electric Grass Ice Fighting Poison Ground Flying Psychic Bug Rock Ghost Dragon Dark Steel'.split()
# attacker: (super effective, not very, no effect); Gen 2-5 chart
CH={'Normal':('','Rock Steel','Ghost'),'Fire':('Grass Ice Bug Steel','Fire Water Rock Dragon',''),'Water':('Fire Ground Rock','Water Grass Dragon',''),'Electric':('Water Flying','Electric Grass Dragon','Ground'),
'Grass':('Water Ground Rock','Fire Grass Poison Flying Bug Dragon Steel',''),'Ice':('Grass Ground Flying Dragon','Fire Water Ice Steel',''),'Fighting':('Normal Ice Rock Dark Steel','Poison Flying Psychic Bug','Ghost'),
'Poison':('Grass','Poison Ground Rock Ghost','Steel'),'Ground':('Fire Electric Poison Rock Steel','Grass Bug','Flying'),'Flying':('Grass Fighting Bug','Electric Rock Steel',''),'Psychic':('Fighting Poison','Psychic Steel','Dark'),
'Bug':('Grass Psychic Dark','Fire Fighting Poison Flying Ghost Steel',''),'Rock':('Fire Ice Flying Bug','Fighting Ground Steel',''),'Ghost':('Psychic Ghost','Dark Steel','Normal'),'Dragon':('Dragon','Steel',''),
'Dark':('Psychic Ghost','Fighting Dark Steel',''),'Steel':('Ice Rock','Fire Water Electric Steel','')}
TY={}
for l in '''Geodude Onix Golem Rhyperior:Rock/Ground;Cranidos:Rock;Turtwig Cherrim:Grass;Roserade:Grass/Poison;Duskull Mismagius Banette:Ghost;Haunter:Ghost/Poison;Meditite:Fighting/Psychic;Machoke Throh Sawk Mienshao Conkeldurr:Fighting;Lucario:Fighting/Steel
Gyarados Swanna:Water/Flying;Quagsire Whiscash:Water/Ground;Floatzel Milotic Wailord:Water;Magneton:Electric/Steel;Steelix:Steel/Ground;Bastiodon:Rock/Steel;Sneasel:Dark/Ice;Piloswine:Ice/Ground;Abomasnow:Grass/Ice;Froslass:Ice/Ghost
Jolteon Raichu Luxray Electivire Flaaffy Zebstrika:Electric;Yanmega Vespiquen:Bug/Flying;Scizor:Bug/Steel;Heracross:Bug/Fighting;Drapion:Poison/Dark;Gliscor:Ground/Flying;Hippowdon Sandslash:Ground;Houndoom:Dark/Fire;Flareon Rapidash Magmortar:Fire;Infernape:Fire/Fighting
Mr. Mime,Espeon Alakazam Musharna Reuniclus Gothitelle:Psychic;Bronzong:Steel/Psychic;Gallade:Psychic/Fighting;Spiritomb:Ghost/Dark;Togekiss:Normal/Flying;Garchomp:Dragon/Ground;Patrat Lillipup:Normal;Koffing:Poison;Whirlipede:Bug/Poison;Swadloon Leavanny:Bug/Grass;Dwebble:Bug/Rock
Emolga:Electric/Flying;Krokorok Krookodile:Ground/Dark;Excadrill:Ground/Steel;Swoobat Sigilyph:Psychic/Flying;Skarmory:Steel/Flying;Druddigon Haxorus:Dragon;Flygon:Ground/Dragon;Carracosta:Water/Rock;Jellicent:Water/Ghost;Cofagrigus:Ghost;Drifblim:Ghost/Flying;Golurk:Ground/Ghost;Chandelure:Ghost/Fire
Liepard:Dark;Scrafty:Dark/Fighting;Bisharp:Dark/Steel;Hydreigon:Dark/Dragon;Archeops:Rock/Flying;Aggron:Steel/Rock;Lapras:Water/Ice'''.replace('\n',';').split(';'):
    a,t=l.split(':')
    for n in ([x for y in a.split(',') for x in ([y] if y=='Mr. Mime' else y.split())]): TY[n]=t.split('/')
LEV={'Bronzong','Haunter','Mismagius','Duskull','Koffing','Flygon'}
def weak(n):
    out=[]
    for a in T:
        m=1
        for d in TY[n]:
            s,h,z=[x.split() for x in CH[a]]; m*=2 if d in s else .5 if d in h else 0 if d in z else 1
        if a=='Ground' and n in LEV: m=0
        if m>1: out.append((-m,a+(' (4x)' if m==4 else '')))
    r=', '.join(x for _,x in sorted(out,key=lambda t:t[0])) or 'No weaknesses'
    return r
# Abilities that change what a Pokémon is weak to: {ability: (types, factor)}
AB={'LEVITATE':('Ground',0),'FLASH_FIRE':('Fire',0),'WATER_ABSORB':('Water',0),'DRY_SKIN':('Water',0),'VOLT_ABSORB':('Electric',0),'MOTOR_DRIVE':('Electric',0),'THICK_FAT':('Fire Ice',.5),'HEATPROOF':('Fire',.5)}
AB5={**AB,'LIGHTNING_ROD':('Electric',0),'STORM_DRAIN':('Water',0),'SAP_SIPPER':('Grass',0)}   # the first two only redirect in Gen 4
FORM={('WORMADAM',1):('sandy','10004'),('WORMADAM',2):('trash','10005'),('BURMY',1):('','412-sandy'),('BURMY',2):('','412-trash'),('SHELLOS',1):('','422-east'),('GASTRODON',1):('','423-east'),('BASCULIN',1):('','10016')}
NUM={}
def evs(d):   # EVs it gives when defeated
    e=d.get('ev_yields') or d.get('ev_yield'); return ', '.join(f'{e[k]} {n}' for k,n in zip(('hp','attack','defense','special_attack','special_defense','speed'),('HP','Attack','Defense','Sp. Atk','Sp. Def','Speed')) if e[k])
def mon(gen,p):
    R=P if gen==4 else B; n=p['species'][8:]; f=p.get('form',0)
    if gen not in NUM:
        sp=[l.strip() for l in open(R+'generated/species.txt')]; sp=sp[sp.index('SPECIES_BULBASAUR'):]; NUM[gen]={l[8:]:i+1 for i,l in enumerate(sp)}; assert NUM[gen]['ARCEUS']==493
    sub,spr=FORM[n,f] if f else ('',str(NUM[gen][n]))
    d=json.load(open(R+f"res/pokemon/{n.lower()}/"+(f'forms/{sub}/' if sub else '')+'data.json'))
    ty=list(dict.fromkeys(t[5:].capitalize() for t in d['types'])); ab=[a[8:] for a in d['abilities'] if a not in('ABILITY_NONE',None)]
    # Platinum: a trainer's Pokémon always has an even personality value, so its first Ability. Black 2: set per Pokémon, 0 = not set.
    k=1 if gen==4 else p.get('ability',0)
    if k==3: ab=[d['hidden_ability'][8:]]
    elif k: ab=[ab[k-1] if k<=len(ab) else ab[0]]
    def of(a):
        r={}
        for t in T:
            m=1
            for q in ty:
                x,h,z=[c.split() for c in CH[t]]; m*=2 if q in x else .5 if q in h else 0 if q in z else 1
            e=(AB if gen==4 else AB5).get(a)
            if e and t in e[0].split(): m*=e[1]
            if m>1: r[t]=int(m)
        return r
    W=[of(a) for a in ab]; base=W[0]; assert all(w==base for w in W),(p,ab,W)   # an unset Ability would need a note in the pop-up
    return [spr,'/'.join(ty),','.join(t+('4' if base[t]==4 else '') for t in sorted(base,key=lambda t:-base[t])),evs(d)]
RNG={}
def stats(gen,key,d):   # [Def, Sp. Def] of each Pokémon as the battle starts: the games derive Nature and IVs from the trainer's ID, class and party data
    R=P if gen==4 else B
    if gen not in RNG:
        rd=lambda f:[l.split('=')[0].strip() for l in open(R+f'generated/{f}.txt') if l.strip() and l[0]!='#']
        src=open(R+('include/data/trainer_class_genders.h' if gen==4 else 'src/pml/pml_trainer_tool.c')).read()
        fem=set(re.findall(r'\[(TRAINER_CLASS_\w+)\]\s*=\s*GENDER_FEMALE',src))
        sp=rd('species'); RNG[gen]=(rd('trainers'),rd('trainer_classes'),{n:i-sp.index('SPECIES_BULBASAUR')+1 for i,n in enumerate(sp)},fem)
    tr,cl,sp,fem=RNG[gen]; tid=tr.index('TRAINER_'+key.upper()); c=cl.index(d['class']); out=[]
    for p in d['party']:
        iv=p['iv_scale' if gen==4 else 'difficulty']; r=x=iv+p['level']+sp[p['species']]+tid
        for _ in range(c):
            if gen==4: x=(x*1103515245+24691)&0xffffffff; r=x>>16
            else: x=(x*0x5D588B656C078965+2531011)&(2**64-1); r=x>>48
        n=((r<<8)+(120 if d['class'] in fem else 136))%25 if gen==4 else r%25
        iv=iv*31//255; f=p.get('form',0); sub=FORM[p['species'][8:],f][0] if f and gen==5 else ''   # Platinum sets the form after working out the stats, so trainers' Wormadam keep Plant Cloak stats
        b=json.load(open(R+f"res/pokemon/{p['species'][8:].lower()}/"+(f'forms/{sub}/' if sub else '')+'data.json'))['base_stats']
        def st(k,i):   # Nature n raises stat n//5 and lowers n%5 (Attack, Defense, Speed, Sp. Atk, Sp. Def)
            v=(2*b[k]+iv)*p['level']//100+5; return v if n//5==n%5 else v*110//100 if n//5==i else v*90//100 if n%5==i else v
        out.append([st('defense',1),st('special_defense',4)])
    return out
def inl(s):
    s=H.escape(s,quote=False)
    s=re.sub(r'\[([^\]]+)\]\(([^)]+)\)',lambda m:f'<a href="{url(m.group(2))}" target="_blank" rel="noopener">{m.group(1)}</a>',s)
    s=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',s); return re.sub(r'\*(.+?)\*',r'<em>\1</em>',s)
G=4
def url(u):
    if re.fullmatch(r'B\d+',u):
        return 'https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_'+('Platinum' if G==4 else 'Black_2_and_White_2')+'/Part_'+u[1:]
    return u
def boss(k):
    d=json.load(open((P if G==4 else B)+f'res/trainers/data/{k}.json')); r=''
    for p,(df,sd) in zip(d['party'],stats(G,k,d)):
        n=species(p['species']); r+=f"<tr><td>{n}</td><td>{p['level']}</td><td>{df}</td><td>{sd}</td><td>{mon(G,p)[3]}</td><td>{'/'.join(TY[n])}</td><td>{weak(n)}</td></tr>"
    t='<tr><th>Pokémon</th><th>Lv.</th><th>Def</th><th>Sp. Def</th><th>EVs given</th><th>Type</th><th>Weak to</th></tr>'+r
    out=f'<div class="tablewrap" data-boss="{H.escape(str(Game().label(d)))}"><table>{t}</table></div>'   # battle.js adds your best Pokémon to it
    c=k+('_2' if k.startswith('leader') else '_3')
    if G==5 and k!='elite':
        e=json.load(open(B+f'res/trainers/data/{c}.json'))
        have=[species(p['species']) for p in d['party']]; new=[f"{species(p['species'])} {p['level']}" for p in e['party'] if species(p['species']) not in have]
        if new: out+=f'<p class="muted small">Challenge Mode adds {" and ".join(new)}, and levels go up.</p>'
    return out
# ---------- catches ----------
Z4=[('route_201 verity_lakefront lake_verity route_202 route_203','old'),('oreburgh_gate_1f oreburgh_mine_b1f oreburgh_mine_b2f route_207',''),
('route_204_south ravaged_path route_204_north floaroma_meadow route_205_south valley_windworks_outside eterna_forest route_205_north',''),
('route_206 wayward_cave_1f wayward_cave_b1f mt_coronet_1f_south route_208 route_211_west',''),('route_209 route_209_lost_tower_1f route_209_lost_tower_2f route_210_south route_215','rod'),
('route_214 ruin_maniac_cave_short ruin_maniac_cave_long route_213 great_marsh_1 great_marsh_2 great_marsh_3 great_marsh_4 great_marsh_5 great_marsh_6 route_212_south route_212_north','rod'),
('route_210_north route_211_east route_218 fuego_ironworks_outside iron_island_1f iron_island_b2f_left_room route_219 route_221','rod surf'),
('mt_coronet_1f_north_room_1 mt_coronet_b1f mt_coronet_1f_north_room_2 route_216 route_217 acuity_lakefront','rod surf'),('mt_coronet_2f mt_coronet_3f mt_coronet_5f lake_acuity','rod surf'),('route_222','rod surf'),('route_223 victory_road_1f victory_road_2f','rod surf'),('maniac_tunnel route_224 route_225 route_226 route_228 stark_mountain_room_1 snowpoint_temple_b1f','rod surf')]
X4={0:[('Turtwig','your starter, or from Diamond or Pearl'),('Chimchar','your starter, or from Diamond or Pearl'),('Piplup','your starter, or from Diamond or Pearl')],
2:[('Burmy','Honey Trees (full route in the Honey Tree section). The cloak depends on where it last battled'),('Combee','Honey Trees; females are 1 in 8'),('Cherubi','Honey Trees'),('Aipom','Honey Trees'),('Munchlax','only on your 4 special Honey Trees'),('Drifloon','outside Valley Windworks on Fridays, after beating Mars')],
3:[('Rotom','the TV in the Old Chateau at night (one; breed the rest)'),('Togepi','Cynthia’s Egg in Eterna City'),('Eevee','Bebe in Hearthome City (one; breed the second)')],
4:[('Porygon','a gift in the house behind Veilstone’s Pokémon Center')],
5:[('Skorupi','Great Marsh, daily species: check the lookout’s binoculars'),('Croagunk','Route 212 (10%, every day), or a Great Marsh daily species'),('Carnivine','Great Marsh, daily species: check the lookout’s binoculars')],
6:[('Riolu','Riley’s Egg on Iron Island')],
8:[('Giratina','the end of the Distortion World')],
9:[('Uxie','Lake Acuity, Lv. 50'),('Azelf','Lake Valor, Lv. 50'),('Mesprit','roams after you visit Lake Verity')],
11:[('Dialga','Spear Pillar, Lv. 70'),('Palkia','Spear Pillar, Lv. 70'),('Heatran','Stark Mountain, Lv. 50'),('Cresselia','Fullmoon Island, then roams'),('Regigigas','Snowpoint Temple, Lv. 1'),('Spiritomb','Hallowed Tower, Route 209')]}
Z5=[('route_19 route_20 floccesy_ranch_2',''),('',''),('virbank_complex virbank_complex_2',''),('castelia_sewers castelia_city_31',''),('route_4 desert_resort desert_resort_2 relic_castle relic_castle_2 route_16 lostlorn_forest',''),('route_5 driftveil_drawbridge',''),
('relic_passage relic_passage_2 relic_passage_3 route_6 mistralton_cave mistralton_cave_2 guidance_chamber chargestone_cave_2 chargestone_cave_3 chargestone_cave_4 route_7 celestial_tower_3 celestial_tower_4 celestial_tower_5','surf'),
('reversal_mountain reversal_mountain_4 strange_house undella_bay route_13 route_12 village_bridge route_11 route_9','surf'),('route_21','surf'),('seaside_cave route_22 giant_chasm_2 giant_chasm_3','surf'),('route_23 victory_road_18 victory_road_22 victory_road_23 victory_road_26','surf'),
('clay_tunnel twist_mountain_3 icirrus_city dragonspiral_tower dragonspiral_tower_2 dragonspiral_tower_3 route_8 dreamyard route_1 route_2 route_3 route_14 route_15 route_18 pinwheel_forest pinwheel_forest_2 abundant_shrine wellspring_cave route_17','surf')]
ALT={'Blitzle':'Zebstrika','Tympole':'Palpitoad','Vanillite':'Vanillish','Golett':'Golurk','Deino':'Zweilous'}
X5={0:[('Snivy','your starter, or from Black or White'),('Tepig','your starter, or from Black or White'),('Oshawott','your starter, or from Black or White')],4:[('Petilil','trade a Cottonee on Route 4')],5:[('Zorua','Rood in Driftveil City (N’s Zorua; breed the second)')],
7:[('Cobalion','Route 13, Lv. 45'),('Virizion','Route 11, Lv. 45')],9:[('Terrakion','Route 22, Lv. 45')],6:[('Volcarona','the depths of the Relic Castle, Lv. 35')],
11:[('Zekrom','Dragonspiral Tower, Lv. 70'),('Kyurem','Giant Chasm, Lv. 70')]}
PN={'route_4':'Route 4','relic_castle_2':'Relic Castle','floccesy_ranch_2':'Floccesy Ranch','virbank_complex_2':'Virbank Complex','castelia_city_31':'Castelia’s empty lot','desert_resort_2':'Desert Resort','giant_chasm_2':'Giant Chasm','victory_road_18':'Victory Road','reversal_mountain_4':'Reversal Mountain (Black 2)','twist_mountain_3':'Twist Mountain','pinwheel_forest_2':'Pinwheel Forest','giant_chasm_3':'Giant Chasm','icirrus_city':'Moor of Icirrus','fuego_ironworks_outside':'Fuego Ironworks','valley_windworks_outside':'Valley Windworks','ruin_maniac_cave_short':'Ruin Maniac Cave','ruin_maniac_cave_long':'Ruin Maniac Cave (longer)'}
def pn(z):
    if z in PN: return PN[z]
    if z.startswith('victory_road_') and z.split('_')[2].isdigit(): return 'Victory Road'
    n=title(re.sub(r'_(outside)$','',z)); n=re.sub(r' (\d)$','',n) if not z.startswith('route') else n
    n=re.sub(r'^Route (\d+) (North|South|East|West)$',lambda m:f'Route {m.group(1)} ({m.group(2).lower()})',n)
    n=re.sub(r'^(Great Marsh).*',r'\1',n); n=re.sub(r'Route 209 Lost Tower.*','Lost Tower',n); n=re.sub(r'^Mt Coronet.*','Mt. Coronet',n)
    n=re.sub(r' (1f|B1f|B2f)( .*)?$',lambda m:' '+m.group(1).upper(),n); return n.replace('Low Water','').strip()
def ways4(v,ab):
    o=[]
    land={t:v.get(t,0) for t in('morning','day','night')}; mx=max(land.values())
    if mx:
        w=[t for t in land if land[t]]
        o.append((mx,f'{mx}%'+('' if len(w)==3 else ', '+' or '.join('morning' if t=='morning' else t for t in w))))
    if 'surf' in ab and v.get('surf'): o.append((v['surf'],f"surfing {v['surf']}%"))
    if 'rod' in ab and v.get('Good Rod'): o.append((v['Good Rod'],f"Good Rod {v['Good Rod']}%"))
    return o
SE={'spring':'spring','summer':'summer','autumn':'autumn','winter':'winter'}
def ways5(v,ab):
    o=[]
    for k,x in v.items():
        if 'od' in k and 'Rod' in k or k.startswith('rod'): continue
        if k in('surf','ripples') and 'surf' not in ab: continue
        m=max(x.values()); s='' if len(x)==4 else ', '+'/'.join(x)
        lab={'grass':'','dark grass':'dark grass ','rustling':'rustling spots ','surf':'surfing ','ripples':'rippling water '}[k]
        o.append((m if k in('grass','surf') else m*.6 if k=='dark grass' else m*.35,f'{lab}{m}%{s}'))
    return o
def forms(k):
    if k=='Shellos': return [('west sea','West Sea Shellos','route_205_south'),('east sea','East Sea Shellos','route_213')]
    return None
def cnt(c):
    a,m,f=c; o=[]
    if m: o.append(f'{m} ♂')
    if f: o.append(f'{f} ♀')
    if a: o.append(f'{a} any' if o else str(a))
    return ' + '.join(o)
def catches(gen):
    n=need(gen); ZZ=Z4 if gen==4 else Z5; X=X4 if gen==4 else X5; F=plat if gen==4 else bw; W=ways4 if gen==4 else ways5; out=[]; done=set()
    man={s for l in X.values() for s,_ in l}
    for i,(zs,ab) in enumerate(ZZ):
        L=[]
        D={z:F(z) for z in zs.split()}
        for s,c in n.items():
            if s in done or s in man: continue
            if gen==4 and s=='Shellos':
                continue
            q=s; alt=ALT.get(s) if gen==5 else None
            best=[]
            for z,d in D.items():
                hit=d.get(s); via=''
                if not hit and alt and d.get(alt): hit=d[alt]; via=alt
                if gen==5 and s=='Basculin': continue
                if gen==5 and s=='Deerling' and hit: hit={k:{e:v for e,v in x.items()} for k,x in hit.items()}
                if hit:
                    w=sorted(W(hit,ab.split()),reverse=True)
                    if w: best.append((w[0][0],pn(z),w[0][1].replace('rustling spots','flying shadows' if 'bridge' in z else 'dust clouds' if re.search('cave|passage|chamber|tunnel',z) else 'rustling grass'),via))
            if not best: continue
            best.sort(reverse=True)
            if best[0][0]<3.4 : continue
            seen=[];ps=[]
            for r,p_,t,via in best:
                if p_ in seen or len(ps)==2 or r<best[0][0]*.45: continue
                seen.append(p_); ps.append(f'{p_} ({t})')
            v=best[0][3]; L.append((s,c,('evolved form '+v+', then breed: ' if v else '')+', '.join(ps),None)); done.add(s)
        if gen==4 and i==2: L.append(('Shellos',(2,0,0),'West Sea: Route 205 (south, 65%)','west sea'))
        if gen==4 and i==5: L.append(('Shellos',(2,0,0),'East Sea: Route 213 (45% at night, 35% by day)','east sea'))
        if gen==5 and i==6: L.append(('Basculin',(2,0,0),'Red-Striped: surfing on Routes 19, 20 and 6. Blue-Striped: rippling water in the same places',None))
        for s,t in X.get(i,[]): L.append((s,n.get(s,[1,0,0]),t,None)); done.add(s)
        if gen==5:
            L=[(s,c,'any season, and change the season for each form: Route 6 (30%). The Season Research Lab gives you one' if s=='Deerling' else t,f) for s,c,t,f in L]
        out.append(L)
    if gen==4: out.append([('Burmy',n['Burmy'],'one of each cloak, plus 3 ♀ and 1 ♂ to evolve later',None),('Combee',n['Combee'],'only 1 in 8 is ♀',None),('Cherubi',n['Cherubi'],'any tree',None),('Aipom',n['Aipom'],'any tree',None),('Munchlax',n['Munchlax'],'your 4 Munchlax trees only',None)])
    miss=[s for s in n if s not in done]
    return out,miss
def catch_html(L):
    if not L: return ''
    return '<div class="catch"><h4>Living dex: catch here</h4><ul>'+''.join(f'<li data-mon="{H.escape(s)}"'+(f' data-form="{f}"' if f else '')+f'>{s} × {cnt(c)}: {H.escape(t,quote=False)}</li>' for s,c,t,f in L)+'</ul></div>'
def make(gen):
    global G; G=gen
    maps,err=(maps_gen4 if gen==4 else maps_gen5).make(); used=set(); C,miss=catches(gen); print('maps err',err); print('not caught here:',miss)
    src=open(ROOT+f'/tools/walkthrough/text-gen{gen}.md').read().split('\n'); o=[]; st=[]; toc=[]; sec=-1; i=0
    def close(k=0):
        while len(st)>k: o.append(st.pop())
    num=0
    for ln in src:
        if not ln.strip(): continue
        if ln.startswith(' - '):
            assert st, 'sub-bullet with no list open (put maps after the bullets): '+ln
            if len(st)<2: 
                o[-1]=o[-1][:-5]; o.append('<ul>'); st.append('</ul></li>')
            o.append('<li>'+inl(ln[3:])+'</li>'); continue
        if len(st)==2: close(1)
        m=re.match(r'(\d+)\. (.*)',ln)
        if m:
            if st!=['</ol>']: close(); o.append('<ol>' if m.group(1)=='1' else f'<ol start="{m.group(1)}">'); st.append('</ol>')
            o.append('<li>'+inl(m.group(2))+'</li>'); continue
        if ln.startswith('- '):
            if st!=['</ul>']: close(); o.append('<ul>'); st.append('</ul>')
            o.append('<li>'+inl(ln[2:])+'</li>'); continue
        if ln.startswith('[] '):
            if st!=['</ul> ']: close(); o.append('<ul class="check">'); st.append('</ul> ')
            o.append('<li>'+inl(ln[3:])+'</li>'); continue
        if ln.startswith('| '):
            c=[inl(x.strip()) for x in ln[2:].split(' | ')]
            if st!=['</table></div>']: close(); o.append('<div class="tablewrap"><table>'); st.append('</table></div>'); o.append('<tr>'+''.join(f'<th>{x}</th>' for x in c)+'</tr>')
            else: o.append('<tr>'+''.join(f'<td>{x}</td>' for x in c)+'</tr>')
            continue
        close()
        if ln.startswith('# '): sec+=1; toc.append(ln[2:]); o.append(f'<h2 id="w{gen}-{"honey" if ln.startswith("# Honey") else "unown" if ln.startswith("# Unown") else "greatmarsh" if ln.startswith("# Great Marsh") else sec}">{inl(ln[2:])}</h2>')
        elif ln.startswith('### '): o.append(f'<h3>{inl(ln[4:])}</h3>')
        elif ln.startswith('> '): o.append(boss(ln[2:].strip()))
        elif ln.startswith('@ '):
            ids=ln[2:].split(); used|=set(ids)
            for k in ids: assert k in maps,k
            fs=''.join(f'<figure data-map="{k}"></figure>' for k in ids); o.append(fs if len(ids)==1 else f'<div class="wm-row">{fs}</div>')
        elif ln=='!honey': o.append('<div class="honey" data-honey="'+H.escape(json.dumps([[t[0],i+1,t[1]] for i,t in enumerate(maps_gen4.TREES)],ensure_ascii=False))+'"></div>')
        elif ln=='!marshcal': o.append('<div class="marshcal" data-marshcal></div>')
        elif ln=='!unown': o.append('<div class="unown" data-unown></div>')
        elif ln=='!catch': o.append(catch_html(C[sec]))
        elif re.match(r'\[(Bulb|Part)',ln): o.append(f'<p class="muted small">More detail: {inl(ln)}</p>')
        else: o.append(f'<p>{inl(ln)}</p>')
    close()
    print('sections',len(toc),len(C),'unused maps',set(maps)-used)
    name='Pokémon Platinum' if gen==4 else 'Pokémon Black 2'
    intro=f'<h2>{name} walkthrough</h2><p>The whole story in order: one section per badge, then the League and the postgame. Every map is drawn from the game’s own tile data, so one square is one step and north is up'+(' (four steps on the Honey Tree overview)' if gen==4 else '')+'. The red line is a route you can really walk.</p><p>Tap a map to zoom in, tap a blue dot to see that trainer’s team (Def and Sp. Def are the real stats at that level), and tap any other dot to see what it is. Green boxes list what your living dex needs from that part of the game; tap a sprite to mark it collected.</p><div data-switches></div><h3>Contents</h3><ol class="toc">'+''.join(f'<li><a href="#w{gen}-{i}" data-to="w{gen}-{i}">{inl(t)}</a></li>' for i,t in (("honey" if t.startswith("Honey") else "unown" if t.startswith("Unown") else "greatmarsh" if t.startswith("Great Marsh") else i,t) for i,t in enumerate(toc)))+'</ol>'
    src_='<h3>Sources</h3><p class="muted small">Maps, items, trainers, levels and encounter rates come from the community decompilation projects '+('<a href="https://github.com/pret/pokeplatinum" target="_blank" rel="noopener">pret/pokeplatinum</a>' if gen==4 else '<a href="https://github.com/fuddlesworth/pokebw2" target="_blank" rel="noopener">pokebw2</a>')+'. Story order was checked against Bulbapedia’s walkthrough.</p>'
    d={'html':intro+''.join(o)+src_,'maps':{k:v for k,v in maps.items() if k in used}}
    ids={}; mons=[]   # what the team pop-up shows: [sprite, types, weaknesses ("Water4" is 4x)]
    for v in d['maps'].values():
        for m in v['m']:
            if m[0]!='t': continue
            m[4:]=[[],sum(stats(gen,m[3].key,m[3].data),[])]   # m[5]: Def, Sp. Def, Def, Sp. Def, ...
            for p in m[3].mons:
                t=mon(gen,p); m[4].append(ids.setdefault(json.dumps(t),len(ids)))
                if len(ids)>len(mons): mons.append(t)
    d['mon']=mons
    js='window.WALK=window.WALK||{};window.WALK[%d]='%gen+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n'
    open(ROOT+f'/walkthrough-gen{gen}.js','w').write(js); print(gen,len(js.encode()))
    return C
if __name__=='__main__':
    for g in (4,5):
        C=make(g)
        for i,L in enumerate(C): print(i,'; '.join(f'{s} {cnt(c)}: {t}' for s,c,t,f in L))
