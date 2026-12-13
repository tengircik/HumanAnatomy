"""Fit supplemental soft tissues to the skin before display. Run after arms.py and regions.py."""
import gzip,json,struct
from pathlib import Path
import numpy as np
from scipy.ndimage import binary_erosion
from scipy.spatial import cKDTree

def fit(sex):
    bits = gzip.decompress(Path(f'public/{sex}-envelope.bin').read_bytes())
    mask = np.unpackbits(np.frombuffer(bits,np.uint8)).reshape(144,640,384)
    core = binary_erosion(mask,iterations=2)
    def points(volume):
        return np.argwhere(volume)[:,::-1]*3+1.5-[576,960,240]
    tree = cKDTree(points(core & ~binary_erosion(core)))
    for layer in ['regions','arms']:
        path = Path(f'public/{sex}-{layer}.bin')
        items = json.loads(Path('src/'+(sex+'-regions' if layer=='regions' else 'arms')+'.json').read_bytes())
        data=bytearray(gzip.decompress(path.read_bytes()))
        offset=0
        total=0
        for d in items:
            n,t=struct.unpack_from('<II',data,offset)
            v=np.frombuffer(data,'<f4',3*n,offset+8).reshape(-1,3)
            offset+=8+12*(n+t)
            p=v.astype(float)*1000
            # Registration offsets estimated against the full skin, in mm.
            # Blend back to zero near the ankle and wrist.
            left=p[:,0].mean()>0
            if layer=='regions' and d.get('region')!='skull':
                shift=([3,9,3] if left else [-6,9,3]) if sex=='f' else ([-9,0,-12] if left else [-3,3,-12])
                weight=np.clip((p[:,2]+70)/82,0,1)*np.clip((-p[:,1]-645)/76,0,1)
                p+=weight[:,None]*shift
            if layer=='arms':
                shift=([0,0,0] if left else [3,3,-3]) if sex=='f' else ([-3,0,-3] if left else [3,6,-3])
                weight=np.clip((100-p[:,1])/105,0,1)
                p+=weight[:,None]*shift
            if d['system']=='skeletal' and d.get('region')=='skull' and sex=='m':
                p=(p-[0,785,0])*.978+[0,785,0]
            v[:]=p*.001
            if d['system']=='skeletal':continue
            x,y,z=((p+[576,960,240])/3).astype(int).T
            move=~core[z,y,x]
            q=p[move]
            if not len(q):continue
            dist,i=tree.query(q,12)
            target=tree.data[i].mean(1)
            # Smooth pull toward the interior. Preserve separation of nearby surfaces.
            strength=np.minimum(.93,.18+.075*dist[:,0])[:,None]
            v[move]=(q+(target-q)*strength)*.001
            total+=len(q)
        print(sex,layer,total)
        path.write_bytes(gzip.compress(data,compresslevel=5,mtime=0))
if __name__=='__main__':
    for sex in 'fm':fit(sex)
