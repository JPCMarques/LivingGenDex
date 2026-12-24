#!/usr/bin/env python3
"""Writes walkthrough-gen6.js (Pokémon X, with Y notes) from text-gen6.md, trainers-gen6.js, builder-gen6.js, yields.js and data.js. Needs no game files.
There are no tile maps for X and Y, so there are no `@` lines. `> start of a trainer's text` = boss table, `!fights place, place` = tappable trainers of those places
(names as in tools/battle/xy-places.txt), `!catch` = catch list (CATCH below, one list per section). The rest is the markup of make.py's files.
Run after tools/battle/xy.py."""
import json,os,re,html as H
R=os.path.dirname(os.path.abspath(__file__))+'/../../'; rd=lambda f:open(R+f,encoding='utf8').read()
js=lambda f,pat:json.loads(re.search(pat+r'\s*=\s*(.*?);?\s*$',rd(f),re.S)[1])
B=js('builder-gen6.js',r'BUILD\[6\]'); TR=js('trainers-gen6.js',r'TRAINERS\[6\]'); Y=js('yields.js',r'window\.YIELDS')
D=json.loads(os.popen("node -e 'global.window={};require(\"%sdata.js\");console.log(JSON.stringify(window.DEX[6].rows))'"%R).read())
MON={m[0]:m for m in B['mon']}; L=TR['games']['X, Y']; T=B['types']; PLACES=sorted({t[1] for t in L},key=len,reverse=True)
NO={'levitate':['Ground'],'flash-fire':['Fire'],'water-absorb':['Water'],'dry-skin':['Water'],'volt-absorb':['Electric'],'motor-drive':['Electric'],'sap-sipper':['Grass'],'lightning-rod':['Electric'],'storm-drain':['Water']}
def inl(s):
    s=H.escape(s,quote=False); s=re.sub(r'\[([^\]]+)\]\(([^)]+)\)',lambda m:'<a href="%s" target="_blank" rel="noopener">%s</a>'%(re.sub(r'^B(\d+)$',r'https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_X_and_Y/Part_\1',m[2]),m[1]),s)
    return re.sub(r'\*(.+?)\*',r'<em>\1</em>',re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',s))
def stat(b,iv,lv,n,k):
    f=1 if n//5==n%5 else 1.1 if [1,2,5,3,4][n//5]==k else .9 if [1,2,5,3,4][n%5]==k else 1
    return int((((2*b+iv)*lv)//100+5)*f+1e-9)
def info(p,lv):
    m=MON[p[0]]; ty,st,ab=(p[5][2:5] if len(p)>5 else (m[3],m[4],m[5][-1 if p[3]==3 else 1 if p[3]==2 else 0]))
    w=[]
    for a,name in enumerate(T):
        e=1
        for d in ty: e*=int(B['chart'][a][d])/2
        if name in NO.get(ab,[]): e=0
        if ab=='thick-fat' and name in('Fire','Ice') or ab=='heatproof' and name=='Fire': e/=2
        if e>1: w.append((-e,name+(' (4x)' if e>=4 else '')))
    y=(Y.get('6') or {}).get(str(m[0])) or Y['all'].get(str(m[0])) or Y['all'][str(m[1])]
    ev=', '.join('%s %s'%(c,n) for c,n in zip(y,('HP','Attack','Defense','Sp. Atk','Sp. Def','Speed')) if c!='0')
    return stat(st[2],p[1],lv,p[2],2),stat(st[4],p[1],lv,p[2],4),ev,'/'.join(T[t] for t in ty),', '.join(x for _,x in sorted(w,key=lambda t:t[0])) or 'No weaknesses'
def mons(t): return [re.match(r'(.+) (\d+)$',x).groups() for x in t[0].split(': ',1)[1].split(', ')]
def boss(k):
    c=[t for t in L if t[0].startswith(k)]; assert len(c)==1,(k,[x[0] for x in c]); t=c[0]
    r=''.join('<tr><td>%s</td><td>%s</td><td>%d</td><td>%d</td><td>%s</td><td>%s</td><td>%s</td></tr>'%((n,lv)+info(p,int(lv))) for (n,lv),p in zip(mons(t),t[3]))
    return '<div class="tablewrap" data-boss="%s"><table><tr><th>Pokémon</th><th>Lv.</th><th>Def</th><th>Sp. Def</th><th>EVs given</th><th>Type</th><th>Weak to</th></tr>%s</table></div>'%(H.escape(t[0]),r)
STARTER={'Chespin','Quilladin','Chesnaught','Fennekin','Braixen','Delphox','Froakie','Frogadier','Greninja'}
shown=set()
def page(p):   # Bulbapedia's page for a place: exact item spots, and a map where one exists
    p=p.split(', ')[-1] if p.split(', ')[-1] in('Tower of Mastery','Team Flare Secret HQ','Lysandre Labs','Battle Maison') else p.split(', ')[0]
    p={'Victory Road':'Victory Road (Kalos)','Pokémon League':'Pokémon League (Kalos)'}.get(p,re.sub('^Route','Kalos Route',p)); return 'https://bulbapedia.bulbagarden.net/wiki/'+p.replace(' ','_').replace('é','%C3%A9')
def fights(s):
    o=[]
    while s:
        p=next((p for p in PLACES if s==p or s.startswith(p+', ')),None); assert p,s; s=s[len(p)+2:]; shown.add(p)
        b=[]
        for t in L:
            if t[1]!=p: continue
            w=t[0].split(': ')[0].replace(' (double battle)',''); lv=[int(x[1]) for x in mons(t)]; st=next((x[0] for x in mons(t) if x[0] in STARTER),None)
            if st and re.search('Calem|Serena|Shauna',w): w=w.replace('Pokémon Trainer ','')+' with '+st
            if 'Team Flare Grunt' in w: w='Grunt: '+', '.join(x[0] for x in mons(t))
            if sum(x[1]==p and x[0].split(': ')[0]==t[0].split(': ')[0] for x in L)>1 and ' with ' not in w and 'Grunt' not in w: w+=': '+', '.join(dict.fromkeys(x[0] for x in mons(t)))
            b.append('<button type="button" data-team="%s">%s <small>Lv. %s</small></button>'%(H.escape(t[0]),H.escape(w),lv[0] if min(lv)==max(lv) else '%d–%d'%(min(lv),max(lv))))
        o.append('<div class="fights"><h4>Trainers: %s <a href="%s" target="_blank" rel="noopener">items and layout ↗</a></h4><div>%s</div></div>'%(H.escape(p),page(p),''.join(b)))
    return ''.join(o)
START='your starter, or from another save (see the restart plan in the Guide)'
CATCH={0:[('Chespin',START),('Fennekin',START),('Froakie',START),('Scatterbug','Route 2 and Santalune Forest. Its pattern depends on the save'),('Fletchling','Route 2, Santalune Forest'),('Bunnelby','Route 2, Route 3, Route 22'),('Litleo','Route 22. Only 1 in 8 is ♂')],
2:[('Flabébé','red ones in red flowers on Route 4','red'),('Flabébé','yellow ones in yellow flowers on Route 4 and Route 7','yellow'),('Flabébé','rare (about 4%) in any flowers on Routes 4 and 7','orange'),('Flabébé','rare (about 1%) in any flowers on Routes 4 and 7, or breed it','white'),('Flabébé','blue ones in purple flowers on Route 7','blue'),
 ('Skiddo','Route 5'),('Pancham','Route 5'),('Furfrou','Route 5'),('Espurr','Route 6'),('Honedge','Route 6'),('Swirlix','Route 7, X only'),('Spritzee','Route 7, Y only'),('Inkay','Route 8, or Azure Bay later'),('Binacle','Rock Smash rocks on the beach of Route 8'),('Helioptile','Route 9'),('Tyrunt','Jaw Fossil in Glittering Cave; the other copy by breeding'),('Amaura','Sail Fossil on the other save')],
3:[('Eevee','Route 10'),('Hawlucha','Route 10'),('Dedenne','Route 11'),('Carbink','Reflection Cave'),('Noibat','Reflection Cave B2F, Terminus Cave or Victory Road')],
4:[('Clauncher','the Good Rod at Route 8, Ambrette or Cyllage, X only'),('Skrelp','the Good Rod at Route 8, Ambrette or Cyllage, Y only')],
6:[('Goomy','Route 14')],
7:[('Klefki','Route 15, Route 16 or the Lost Hotel'),('Phantump','Route 16 or Route 20'),('Pumpkaboo','Route 16; common','small'),('Pumpkaboo','Route 16; common','average'),('Pumpkaboo','Route 16; rare','large'),('Pumpkaboo','Route 16; about 1%, always holds a Miracle Seed','super'),('Bergmite','Frost Cavern')],
8:[('Xerneas','Team Flare Secret HQ, Lv. 50, X only'),('Yveltal','Team Flare Secret HQ, Lv. 50, Y only')],
11:[('Zygarde','Terminus Cave, Lv. 70')]}
seen=set()
def catch(sec):
    o=''
    for e in CATCH.get(sec,[]):
        s,t,f=(e+(None,))[:3]; rows=[r for r in D if r[3].split(' (')[0].split(' ♂')[0].split(' ♀')[0]==s and (not f or f in r[2].lower())]; assert rows,(s,f); seen.update(id(r) for r in rows)
        m=sum('♂' in r[3] for r in rows); w=sum('♀' in r[3] for r in rows); a=len(rows)-m-w; c=' + '.join(x for x in ('%d ♂'%m if m else '','%d ♀'%w if w else '',('%d any'%a if m or w else str(a)) if a else '') if x)
        o+='<li data-mon="%s"%s>%s%s × %s: %s</li>'%(H.escape(s),' data-form="%s"'%f if f else '',s,' (%s)'%f.capitalize() if f else '',c,H.escape(t,quote=False))
    return '<div class="catch"><h4>Living dex: catch here</h4><ul>%s</ul></div>'%o if o else ''
o=[]; st=[]; toc=[]; sec=-1
def close(k=0):
    while len(st)>k: o.append(st.pop())
def item(end,start,t):
    if st!=[end]: close(); o.append(start); st.append(end)
    o.append('<li>'+inl(t)+'</li>')
for ln in rd('tools/walkthrough/text-gen6.md').split('\n'):
    if not ln.strip(): continue
    if ln.startswith(' - '):
        assert st,ln
        if len(st)<2: o[-1]=o[-1][:-5]; o.append('<ul>'); st.append('</ul></li>')
        o.append('<li>'+inl(ln[3:])+'</li>'); continue
    if len(st)==2: close(1)
    m=re.match(r'(\d+)\. (.*)',ln)
    if m: item('</ol>','<ol>' if m[1]=='1' else '<ol start="%s">'%m[1],m[2]); continue
    if ln.startswith('- '): item('</ul>','<ul>',ln[2:]); continue
    if ln.startswith('[] '): item('</ul> ','<ul class="check">',ln[3:]); continue
    if ln.startswith('| '):
        c=[inl(x.strip()) for x in ln[2:].split(' | ')]; g='td'
        if st!=['</table></div>']: close(); o.append('<div class="tablewrap"><table>'); st.append('</table></div>'); g='th'
        o.append('<tr>'+''.join('<%s>%s</%s>'%(g,x,g) for x in c)+'</tr>'); continue
    close()
    if ln.startswith('# '): sec+=1; toc.append(ln[2:]); o.append('<h2 id="w6-%d">%s</h2>'%(sec,inl(ln[2:])))
    elif ln.startswith('### '): o.append('<h3>%s</h3>'%inl(ln[4:]))
    elif ln.startswith('> '): o.append(boss(ln[2:].strip()))
    elif ln.startswith('!fights '): o.append(fights(ln[8:]))
    elif ln=='!catch': o.append(catch(sec))
    elif ln.startswith('[Bulb'): o.append('<p class="muted small">More detail: %s</p>'%inl(ln))
    else: o.append('<p>%s</p>'%inl(ln))
close()
intro='<h2>Pokémon X walkthrough</h2><p>The whole story in order: one section per badge, then the League and the postgame. Tap a trainer to see the team: Def and Sp. Def are the real stats at that level. Green boxes list what your living dex needs from that part of the game; tap a sprite to mark it collected.</p><p>There are no drawn maps for Kalos: nobody has taken the games’ map data apart in a form that can be reused. For a map, open <a href="https://www.dittobase.com/x-y/map" target="_blank" rel="noopener">Dittobase’s map of Kalos</a> (items and trainers, very detailed) or <a href="https://www.serebii.net/pokearth/kalos/" target="_blank" rel="noopener">Serebii’s PokéArth</a>.</p><h3>Contents</h3><ol class="toc">'+''.join('<li><a href="#w6-%d" data-to="w6-%d">%s</a></li>'%(i,i,inl(t)) for i,t in enumerate(toc))+'</ol>'
src='<h3>Sources</h3><p class="muted small">Trainers’ teams: the community’s <a href="https://docs.google.com/spreadsheets/d/1flpjsAVSKy-x4SPxu8eRNA0ssFxvW7LihTYhw2Xu76g/" target="_blank" rel="noopener">X/Y Sheets</a>, with the Gym Leaders and the League checked against Serebii and Bulbapedia. Story order, places and puzzles were checked against <a href="https://bulbapedia.bulbagarden.net/wiki/Appendix:X_and_Y_walkthrough" target="_blank" rel="noopener">Bulbapedia’s walkthrough</a> and Serebii.</p>'
out='window.WALK=window.WALK||{};window.WALK[6]='+json.dumps({'html':intro+''.join(o)+src,'maps':{},'mon':[]},ensure_ascii=False,separators=(',',':'))+';\n'
open(R+'walkthrough-gen6.js','w',encoding='utf8').write(out)
print(len(toc),'sections,',len(out.encode()),'bytes; places without a list:',[p for p in PLACES if p not in shown]); print('tracker rows without a reminder:',sorted({r[3] for r in D if id(r) not in seen}))
