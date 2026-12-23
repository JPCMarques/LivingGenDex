# How useful each move is beyond power x accuracy, for the story and for competitive battles. Loaded by make.py.
W=lambda s:set(s.split())
NEVER=W('fissure horn-drill guillotine sheer-cold counter mirror-coat bide metal-burst comeuppance dream-eater snore spit-up last-resort belch synchronoise fling natural-gift hidden-power present beat-up steel-roller struggle shell-trap flail reversal endeavor sonic-boom dragon-rage super-fang natures-madness ruination guardian-of-alola final-gambit focus-punch magnitude razor-wind skull-bash sky-drop trump-card fake-out first-impression burn-up double-shock poltergeist-x hold-back false-swipe upper-hand')
CHARGE=W('solar-beam solar-blade sky-attack freeze-shock ice-burn meteor-beam electro-shot'); AWAY=W('fly dig dive bounce shadow-force phantom-force')
RECHARGE=W('hyper-beam giga-impact blast-burn frenzy-plant hydro-cannon rock-wrecker roar-of-time prismatic-laser eternabeam meteor-assault')
BOOM=W('explosion self-destruct misty-explosion memento healing-wish')
SELFDROP={'overheat':.7,'draco-meteor':.7,'leaf-storm':.7,'psycho-boost':.7,'fleur-cannon':.7,'superpower':.85,'close-combat':.95,'dragon-ascent':.95,'headlong-rush':.95,'armor-cannon':.95,'v-create':.85,'hammer-arm':.97,'ice-hammer':.97,'make-it-rain':.85,'spin-out':.85,'clanging-scales':.97,'hyperspace-fury':.95,'glaive-rush':.75,'clangorous-soulblaze':1}
LOCK=W('outrage thrash petal-dance raging-fury'); CRIT=W('storm-throw frost-breath wicked-blow surging-strikes flower-trick'); BLOOD=W('gigaton-hammer blood-moon')
SELFHALF=W('mind-blown steel-beam chloroblast')
SETUP={'swords-dance':(0,2),'dragon-dance':(0,2.2),'bulk-up':(0,1.5),'howl':(0,1),'coil':(0,1.7),'shift-gear':(0,2.3),'hone-claws':(0,1.2),'belly-drum':(0,1.6),'victory-dance':(0,2.4),'curse':(0,1.3),'meditate':(0,1),'sharpen':(0,1),'nasty-plot':(1,2),'calm-mind':(1,1.7),'quiver-dance':(1,2.5),'tail-glow':(1,2.3),'take-heart':(1,1.8),'growth':(2,1.2),'work-up':(2,1.1),'shell-smash':(2,2.3),'agility':(2,.9),'rock-polish':(2,.9),'autotomize':(2,.8),'no-retreat':(2,1.6),'clangorous-soul':(2,1.8),'fillet-away':(2,1.8),'geomancy':(1,2.4),'charge':(3,.3),'shelter':(3,.2)}
HEAL={'recover':1,'soft-boiled':1,'milk-drink':1,'slack-off':1,'roost':1,'moonlight':.9,'morning-sun':.9,'synthesis':.9,'heal-order':1,'shore-up':1,'strength-sap':1,'wish':.8,'rest':.2,'leech-seed':.7,'ingrain':.2,'aqua-ring':.2,'jungle-healing':.6,'lunar-blessing':.8}
AIL={'spore':1.3,'sleep-powder':.85,'hypnosis':.6,'sing':.45,'lovely-kiss':.8,'grass-whistle':.4,'dark-void':.8,'yawn':.6,'thunder-wave':.75,'stun-spore':.6,'glare':.8,'will-o-wisp':.8,'toxic':.8,'poison-powder':.3,'poison-gas':.3,'confuse-ray':.35,'supersonic':.15,'sweet-kiss':.25,'swagger':.2,'toxic-thread':.4}
HAZ={'stealth-rock':1,'spikes':.7,'toxic-spikes':.55,'sticky-web':.9}
MISC={'taunt':.55,'substitute':.6,'protect':.45,'detect':.4,'kings-shield':.7,'spiky-shield':.55,'baneful-bunker':.6,'silk-trap':.5,'burning-bulwark':.55,'defog':.45,'reflect':.5,'light-screen':.5,'aurora-veil':.7,'encore':.55,'haze':.4,'roar':.4,'whirlwind':.45,'heal-bell':.5,'aromatherapy':.5,'trick':.5,'switcheroo':.45,'trick-room':.3,'tailwind':.35,'parting-shot':.7,'memento':.25,'healing-wish':.35,'baton-pass':.25,'destiny-bond':.35,'pain-split':.4,'perish-song':.25,'disable':.3,'knock-down':.1,'court-change':.4,'tidy-up':.6,'teleport':.3,'chilly-reception':.5,'whirlwind-x':0,'rain-dance':.2,'sunny-day':.2,'sandstorm':.1,'snowscape':.2}
AVG={'triple-kick':47,'triple-axel':94,'population-bomb':120,'return':102,'frustration':25,'crush-grip':75,'wring-out':75,'eruption':100,'water-spout':100,'dragon-energy':100,'payback':65,'avalanche':80,'revenge':80,'brine':78,'rage-fist':60,'last-respects':60,'assurance':65,'bolt-beak':125,'fishious-rend':125,'power-trip':25,'stored-power':25,'punishment':62,'weather-ball':50,'smelling-salts':70,'wake-up-slap':70,'surging-strikes':75,'ice-ball':45,'rollout':45,'fury-cutter':35,'echoed-voice':50,'round':60,'dragon-darts':100,'double-iron-bash':120,'veevee-volley':80,'pika-papow':80,'terrain-pulse':50,'triple-dive':90,'barb-barrage':65,'infernal-parade':65,'hex':68,'venoshock':68,'spike-cannon':60}
KIND={'seismic-toss':'level','night-shade':'level','low-kick':'weight','grass-knot':'weight','gyro-ball':'slow','electro-ball':'fast','heavy-slam':'heavy','heat-crash':'heavy','psyshock':'def','psystrike':'def','secret-sword':'def','foul-play':'foul','body-press':'press','facade':'','revelation-dance':'own','photon-geyser':'best','tera-blast':'best','light-that-burns-the-sky':'best','shell-side-arm':'best','tera-starstorm':'best'}
SLICE=W('aerial-ace air-cutter air-slash aqua-cutter behemoth-blade bitter-blade ceaseless-edge cross-poison cut fury-cutter kowtow-cleave leaf-blade mighty-cleave night-slash population-bomb psyblade psycho-cut razor-leaf razor-shell sacred-sword secret-sword slash solar-blade stone-axe tachyon-cutter x-scissor')
def rule(s,g,vg,cls,pw,ac,pp,me,sc,fl,row):
    n=lambda k:int(me.get(k) or 0); st=cp=1.; tags=''; note=''; kind=KIND.get(s,'')
    if cls==2:
        for T,k in((SETUP,'s'),(HEAL,'h'),(AIL,'a'),(HAZ,'z'),(MISC,'m')):
            if s in T:
                if k=='s': return T[s][1],T[s][1],'',k+str(T[s][0]),''
                a=T[s]
                if s=='toxic' and g in(3,4): a*=.95
                if s=='leech-seed': note='Drains HP every turn'
                return a,a,'',k+('w' if s in('will-o-wisp',) else 't' if s=='toxic' else 'p' if s in('thunder-wave','stun-spore','glare') else 'l' if s=='leech-seed' else ''),note
        return 0,0,'','',''
    if s in NEVER: return 0,0,'','',{'false-swipe':'','super-fang':''}.get(s,'')
    if not pw and not kind and s not in AVG: return 0,0,'','',''
    base=AVG.get(s,pw); f=1.
    if s=='acrobatics' and g>=5: f=1.6; note='Double power without a held item'
    if s=='return': note='Power 102 at full friendship'
    if s=='facade': note='Double power when burned, poisoned or paralyzed'
    if s in('eruption','water-spout','dragon-energy'): note='Weaker as HP drops'
    lo,hi=n('min_hits'),n('max_hits')
    if hi and s not in AVG: h=2 if hi==2 else 3 if hi in(3,5) else hi; f*=h; tags+='k' if hi==5 else ''
    f*=base/pw if pw else 1; st*=f; cp*=f
    if vg!='24':
        if s in CHARGE: st*=.5; cp*=.5; note='Charges for a turn first'; tags+='c'
        if s in AWAY: st*=.62; cp*=.4; note='Takes two turns'
        if s in RECHARGE: st*=.5; cp*=.42; note='Skips the next turn'
    if s in BOOM: st*=.18; cp*=.3; note='The user faints'
    if s in SELFHALF: st*=.6; cp*=.7; note='Costs half your HP'
    if s in SELFDROP and vg!='24': st*=SELFDROP[s]; cp*=min(1,SELFDROP[s]+.12); note='Lowers your own stats after use'
    if s in LOCK and vg!='24': st*=.8; cp*=.75; note='Locks you in for 2–3 turns, then confuses you'
    if s in('rollout','ice-ball','uproar'): st*=.6; cp*=.4
    if s in BLOOD: st*=.65; cp*=.75; note="Can't be used twice in a row"
    if s in CRIT: st*=1.5 if g>5 else 2; cp*=1.5 if g>5 else 2; note='Always a critical hit'
    if s in('future-sight','doom-desire'): st*=.45; cp*=.6; note='Hits two turns later'
    if s=='sucker-punch': st*=.85; cp*=.95; note='Fails if the target is not attacking'
    if s=='thunderclap': st*=.85; cp*=.95; note='Fails if the target is not attacking'
    if s in('high-jump-kick','jump-kick','axe-kick','supercell-slam'): st*=.88; cp*=.92; note='Hurts you if it misses'
    if s in('payback','avalanche','revenge'): st*=.9; cp*=.85; note='Stronger when you move second'
    if s=='knock-off' and g>=6: st*=1.15; cp*=1.45
    elif s=='knock-off': cp*=1.5
    if s in('expanding-force','rising-voltage','grassy-glide','misty-explosion'): note='Stronger on its terrain'
    if s=='poltergeist': st*=.7; note='Fails if the target holds no item'
    if s=='tera-blast' : note='Changes type when Terastallized'
    if s=='dark-void': st=cp=0
    d=n('drain')
    if d<0: r=-d; m=1-r/100*.42; st*=m; cp*=min(1,m+.03); note='Recoil damage'; tags+='r'
    elif d>0: st*=1+d/100*.35; cp*=1+d/100*.35; note='Heals you'
    if n('crit_rate')>0 and s not in CRIT: st*=1.06; cp*=1.05
    fc=n('flinch_chance'); 
    if fc: st*=1+fc/100*.22; cp*=1+fc/100*.18
    a=n('ailment_chance'); 
    if a: k={'1':.5,'2':.6,'3':.7,'4':.4,'5':.35,'6':.25}.get(me.get('meta_ailment_id'),.15); st*=1+a/100*k*.6; cp*=1+a/100*k*.8
    c=n('stat_chance')
    if c and s not in SELFDROP:
        up=sum(int(x['change']) for x in sc); st*=1+c/100*(.22 if up>0 else .08); cp*=1+c/100*(.25 if up>0 else .1)
        if c==100 and s in('power-up-punch','flame-charge','trailblaze','torch-song','aqua-step','rapid-spin','meteor-beam','electro-shot'): note=note or 'Raises your stats'
    if fc or a or c: tags+='e'
    if int(row['priority'] or 0)>0: tags+='q'; note=note or 'Usually moves first'
    if s in('u-turn','volt-switch','flip-turn'): tags+='u'; note='Switches you out'
    if s in('rapid-spin','mortal-spin'): tags+='x'
    if pp and pp<=5: st*=.9
    if '1' in fl: tags+='t'
    if '8' in fl: tags+='f'
    if '16' in fl: tags+='b'
    if '17' in fl: tags+='w'
    if '9' in fl: tags+='n'
    if s in SLICE: tags+='i'
    return st,cp,kind,tags,note
