"""Fetch a pinned BodyParts3D arm subset. See docs/DATA.md."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import tempfile, re, subprocess, urllib.parse, json
revision = 'fd527e6f4daf732fd814314d9257df5877b844bc'
cache = Path(tempfile.gettempdir()) / 'atlas_arms'
cache.mkdir(exist_ok=True)
def category(path):
    n=int(re.search(r'FJ(\d+)',path)[1])
    label=path.split('_')[-1][:-4].lower()
    if 'nerve' in label:return 'nervous'
    if 3170<=n<=3460 and re.search(r'(humerus|scapula|clavicle|radius|ulna|capitate|hamate|pisiform|trapezium|trapezoid|triquetral|scaphoid|lunate|metacarpal bone|finger|thumb)$',label):return 'skeletal'
    if 1466<=n<=1518:return 'muscular'
    if re.search(r'\b(radial|ulnar|musculocutaneous|median|axillary|medial cutaneous nerve of (?:arm|forearm)) nerve$',label):return 'nervous'
    if re.search(r'\b(brachial|deep brachial|basilic|cephalic|axillary|radial|ulnar|median cubital|subclavian) (artery|vein)$',label) and 'branch' not in label:return 'circulatory'
def fetch(path):
    out=cache/Path(path).name
    if not out.exists():
        url='https://media.githubusercontent.com/media/olivercase/body_parts_3d_api/'+revision+'/'+urllib.parse.quote(path)
        subprocess.run(['curl.exe','-fsSL','--retry','2','--max-time','25',url,'-o',str(out)],check=True)
    return out
if __name__=='__main__':
    manifest=Path('tools/arms.json')
    paths=json.loads(manifest.read_text())
    with ThreadPoolExecutor(5) as pool:
        files=list(pool.map(fetch,paths))
    print(len(files),sum(p.stat().st_size for p in files))

# Each row gives a coronal source control point, its source AP depth,
# and target XYZ coordinates in the female and male skin envelopes (mm).
# The shape transfer is an illustration, not subject-specific segmentation.
controls = [
 (0,1320,140, 0,534,-1, 0,574,68),
 (80,1330,85, 86,540,-70, 90,580,-3),
 (167,1310,76, 167,511,-97, 180,552,-27),
 (75,1190,25, 82,412,-148, 88,437,-91),
 (190,1190,75, 198,407,-88, 224,438,-23),
 (219,1040,73, 245,295,-77, 275,301,-19),
 (256,1040,73, 274,307,-77, 310,318,-19),
 (180,1040,73, 215,283,-77, 239,285,-19),
 (235,920,94, 303,186,-57, 337,181,-14),
 (251,805,114, 348,108,-42, 388,113,-2),
 (281,805,114, 375,119,-42, 416,127,-2),
 (220,805,114, 323,94,-42, 359,99,-2),
 (307,766,146, 418,90,-6, 462,97,28),
 (317,730,165, 449,73,10, 504,79,42),
 (286,722,134, 427,37,-23, 471,38,12),
 (264,722,128, 410,24,-30, 451,28,8),
 (245,730,130, 392,19,-30, 432,25,8),
 (228,735,135, 372,15,-28, 413,22,12),
 (306,668,177, 466,-9,0, 510,-10,34),
 (276,660,186, 441,-40,1, 482,-42,40),
 (249,669,186, 410,-51,-6, 446,-47,38),
 (223,682,175, 379,-33,-10, 412,-29,33),
]

def fit(sex,side):
    import numpy as np
    marks=np.array(controls,float)
    base=marks[:,:2]
    target=marks[:,3:6 if sex=='f' else 9][:,-3:].copy()
    target[:,2]-=marks[:,2]*(.78 if sex=='f' else .87)
    if side<0:
        target[:,0]+=np.interp(base[:,0],[0,165,250,320],[0,8,12,14] if sex=='f' else [0,-5,0,1])
    def features(p):
        r2=np.sum((p[:,None,:]-base[None,:,:])**2,axis=2)
        return np.column_stack((r2*np.log(1+r2),np.ones(len(p)),p))
    a=features(base)
    matrix=np.vstack([a,np.column_stack((a[:,-3:].T,np.zeros((3,3))))])
    weights=np.linalg.solve(matrix,np.vstack([target,np.zeros((3,3))]))
    def deform(v):
        result=features(v[:,[0,2]]*[side,1])@weights
        result[:,0]*=side
        result[:,2]-=v[:,1]*(.78 if sex=='f' else .87)
        return result/1000
    return deform

def build(paths):
    import numpy as np, gzip, struct
    items=[]
    for path in paths:
        label=Path(path).stem.split('_')[-1]
        system=category(path)
        vertices,faces=[],[]
        for line in fetch(path).read_text().splitlines():
            if line.startswith('v '):vertices.append(list(map(float,line.split()[1:])))
            if line.startswith('f '):faces.append([int(x.split('/')[0])-1 for x in line.split()[1:]])
        v=np.array(vertices)
        f=np.array(faces,dtype='<u4')
        assert f.shape[1]==3 and f.max()<len(v)
        side=1 if v[:,0].mean()>0 else -1
        ident=Path(path).stem.split('_')[2].replace('FMA','FMA:')
        items.append((label,system,side,v,f,ident,False))
        if system=='nervous' or label in ['Trunk of left radial artery','Trunk of left ulnar artery']:
            items.append((label.replace('Left','Right').replace('left','right'),system,-side,v*[-1,1,1],f[:,::-1],'',True))
    for sex in 'fm':
        transforms={s:fit(sex,s) for s in [1,-1]}
        data=bytearray()
        meta=[]
        for label,system,side,v,f,ident,mirror in items:
            points=transforms[side](v)
            assert np.isfinite(points).all() and abs(points).max()<1, label
            data.extend(struct.pack('<II',len(v),len(f)))
            data.extend(points.astype('<f4').tobytes())
            data.extend(f.tobytes())
            name=label.lower().replace(' ','_')
            meta.append(dict(name=name,label=label,id=ident,system=system,external=True,arm=True,mirror=mirror,
                             path=['left_upper_limb' if side==1 else 'right_upper_limb',system,name]))
        Path(f'public/{sex}-arms.bin').write_bytes(gzip.compress(data,mtime=0))
    Path('src/arms.json').write_bytes((json.dumps(meta,indent=1)+'\n').encode())
    print(len(meta))

if __name__=='__main__':
    build(paths)
