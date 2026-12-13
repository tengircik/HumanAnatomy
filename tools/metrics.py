"""Measure reference surfaces. Only report enclosed volume for oriented closed meshes."""
from pathlib import Path
import gzip, json, struct
import numpy as np

def measure(v,f):
    a,b,c = v[f].transpose(1,0,2)
    area = np.linalg.norm(np.cross(b-a,c-a),axis=1).sum()/2
    result = {"area":round(float(area*1e4),5)}
    edges = np.concatenate((f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]),axis=0).astype(np.int64)
    starts,ends = edges.T
    n = len(v)
    forward = np.sort(starts*n+ends)
    backward = np.sort(ends*n+starts)
    if np.array_equal(forward,backward) and np.all(np.diff(forward)>0) and np.all(starts!=ends):
        volume = abs(np.einsum('ij,ij->',a,np.cross(b,c)))/6
        result["volume"] = round(float(volume*1e6),6)
    return result

def generate(sex):
    path = Path('public',sex+'.json')
    items = json.loads(path.read_text())
    for system in sorted({d['system'] for d in items}):
        buf = gzip.decompress(Path('public',f'{sex}-{system}.bin').read_bytes())
        offset=0
        for d in items:
            if d['system']!=system: continue
            n,k=struct.unpack_from('<II',buf,offset)
            offset+=8
            v=np.frombuffer(buf,'<f4',3*n,offset).reshape(-1,3).astype(float)
            offset+=n*12
            f=np.frombuffer(buf,'<u4',3*k,offset).reshape(-1,3)
            offset+=k*12
            d['metrics']=measure(v,f)
        assert offset==len(buf)
    path.write_text(json.dumps(items,indent=1))
    print(sex,len(items),sum('volume' in d['metrics'] for d in items))

if __name__=='__main__':
    for s in 'fm':generate(s)
