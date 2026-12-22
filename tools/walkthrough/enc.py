from core import *
from collections import defaultdict
SL=[20,20,10,10,10,10,5,5,4,4,1,1]; WS=[60,30,5,4,1]; OR=[60,30,5,4,1]; GR=[40,40,15,4,1]
def base(b):
    b=re.sub(r'\(.*?\)','',b); b=re.sub(r'^(Male|Female)\s+','',b); return b.split(',')[0].strip()
def need(g):
    n=defaultdict(lambda:[0,0,0])
    for r in json.loads(re.sub(r'^window\.DEX\s*=|;\s*$','',open(ROOT+'/data.js').read().strip()))[str(g)]['rows']:
        k=base(r[3]); k=re.sub(r'^(West Sea|East Sea|Red-Striped|Blue-Striped) ','',k)
        i=1 if r[3].startswith('Male') else 2 if r[3].startswith('Female') else 0; n[k][i]+=1
    return n
def plat(z):
    p=P+f'res/field/maps/{z}/encounters.json'
    if not os.path.exists(p): return {}
    d=json.load(open(p)); o=defaultdict(dict)
    L=[e['species'] for e in d.get('land_encounters',[])]
    if d.get('land_rate'):
        for t,key in (('day','day'),('night','night'),('morning',None)):
            l=L[:]
            if key: l[2],l[3]=d[key]
            for s,r in zip(l,SL): o[s][t]=o[s].get(t,0)+r
    for k,n,tb in (('surf','surf',WS),('old_rod','Old Rod',OR),('good_rod','Good Rod',GR),('super_rod','Super Rod',GR)):
        for q in d:
            if q.startswith(k) and q.endswith('encounters') and d.get(k+'_rate'):
                for e,r in zip(d[q],tb): o[e['species']][n]=o[e['species']].get(n,0)+r
    return {species(s):v for s,v in o.items()}
def bw(z,ver='black2'):
    zn=json.load(open(B+f'res/field/zones/{z}.json')); e=zn.get('encounters')
    if not e: return {}
    d=json.load(open(B+'res/field/encounters/'+e[11:].lower()+'.json')); o=defaultdict(dict)
    for se in ('spring','summer','autumn','winter'):
        S=d.get(se) or d.get('spring') or d.get('all_year')
        for k,n,tb in (('grass','grass',SL),('dark_grass','dark grass',SL),('shaking_grass','rustling',SL),('surf','surf',WS),('rippling_surf','ripples',WS),('fishing','Super Rod',GR),('rippling_fishing','rod in ripples',GR)):
            t=S.get(k)
            if isinstance(t,dict): t=t.get(ver)
            if not t or not S['rates'].get(k): continue
            for q,r in zip(t,tb):
                s=q[0]; s=s+(':%s'%q[3] if len(q)>3 else ''); o[s].setdefault(n,{}); o[s][n][se]=o[s][n].get(se,0)+r
    return {species(s):v for s,v in o.items()}
