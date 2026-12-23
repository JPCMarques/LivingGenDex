import pickle,sys,os
O=os.environ.get('TRAVEL_OUT','.')+'/'
g=int(sys.argv[1]); T=sys.argv[2:]
R=pickle.load(open(O+'r3.pkl','rb')) if g==3 else {**pickle.load(open(O+f'r{g}_0.pkl','rb')),**pickle.load(open(O+f'r{g}_1.pkl','rb'))}
def d(a,b,c,e):
    x,y=c-a,e-b; o=[]
    if y: o.append(f"{'S' if y>0 else 'N'}{abs(y)}")
    if x: o.append(f"{'E' if x>0 else 'W'}{abs(x)}")
    return ''.join(o)
for t in T:
    n=1
    if ':' in t: t,n=t.split(':'); n=int(n)
    G=1 if t.endswith('*') else 0; t=t.rstrip('*'); k='MAP_'+t.upper() if g==3 else t
    c=sorted((r[G][k][0],f,r[G][k][1]) for f,r in R.items() if k in r[G])[:max(n,2)]
    print(f'## {t}'+(' grass' if G else ''),'NONE' if not c else '')
    for i,(s,f,tr) in enumerate(c):
        print(f'   {f} {s}'+(': '+' > '.join(q[0].replace('MAP_','').lower()+'('+d(*q[1:5])+')' for q in tr) if i<n else ''))
