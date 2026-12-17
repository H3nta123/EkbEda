import json,sys
src,out=sys.argv[1],sys.argv[2]
d=json.load(open(src,encoding='utf-8'))
def dp(pts,eps):
    if len(pts)<3: return pts
    (x1,y1),(x2,y2)=pts[0],pts[-1];dx,dy=x2-x1,y2-y1;L=(dx*dx+dy*dy)**.5 or 1e-12
    i,m=0,0
    for k in range(1,len(pts)-1):
        x,y=pts[k];dd=abs(dy*x-dx*y+x2*y1-y2*x1)/L
        if dd>m:i,m=k,dd
    if m>eps: return dp(pts[:i+1],eps)[:-1]+dp(pts[i:],eps)
    return [pts[0],pts[-1]]
def enc(g,eps):
    p=dp([(q['lat'],q['lon']) for q in g],eps)
    return [v for a,b in p for v in (round(a*1e4),round(b*1e4))]
def area(g):
    s=0
    for a,b in zip(g,g[1:]+g[:1]): s+=a['lon']*b['lat']-b['lon']*a['lat']
    return abs(s)/2
cls={'motorway':'m','trunk':'m','primary':'m','secondary':'s','tertiary':'t'}
M={'m':[],'s':[],'t':[],'r':[],'w':[]}
for e in d['elements']:
    t=e.get('tags',{})
    if e['type']=='way' and 'geometry' in e:
        if t.get('highway') in cls: M[cls[t['highway']]].append(enc(e['geometry'],.00008))
        elif t.get('waterway')=='river': M['r'].append(enc(e['geometry'],.0001))
        elif t.get('natural')=='water' and area(e['geometry'])>2e-6: M['w'].append(enc(e['geometry'],.00008))
    elif e['type']=='relation':
        for m in e.get('members',[]):
            if m.get('role')=='outer' and 'geometry' in m and area(m['geometry'])>2e-6: M['w'].append(enc(m['geometry'],.00008))
pl=json.load(open(sys.argv[3],encoding='utf-8'))
M['l']=[[e['tags']['name'],round(e['lat'],4),round(e['lon'],4)] for e in pl['elements'] if e['tags'].get('place')=='suburb']+[['Центр',56.838,60.603]]
open(out,'w',encoding='utf-8').write('window.EKB='+json.dumps(M,ensure_ascii=False,separators=(',',':'))+';')
print({k:len(v) for k,v in M.items()})
