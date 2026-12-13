import gzip, hashlib, json, struct, tempfile, urllib.request
from pathlib import Path
import numpy as np
from fast_simplification import simplify

hashes = ['95f0c3d2f918582608692ca1139e8bdb18c147a16470e9ee9af8b276bd77c422',
          'fae3ac193835e9e24cd13a0d0f11e6788183b290b0691b9b83ec81d907d94581']
out = Path('public')
out.mkdir(exist_ok=True)

def process(sex, digest):
    s = sex[0]
    path = Path(tempfile.gettempdir()) / f'{s}-10.glb'
    if not path.exists():
        urllib.request.urlretrieve(f'https://cdn.humanatlas.io/digital-objects/ref-organ/united-{sex}/v1.10/assets/3d-vh-{s}-united.glb',path)
    data = path.read_bytes()
    assert hashlib.sha256(data).hexdigest() == digest
    end = 20 + struct.unpack_from('<I',data,12)[0]
    doc = json.loads(data[20:end])
    nodes = doc['nodes']
    def read(i):
        a = doc['accessors'][i]
        b = doc['bufferViews'][a['bufferView']]
        dtype = {5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]
        n = 3 if a['type']=='VEC3' else 1
        assert b.get('byteStride',n*np.dtype(dtype).itemsize)==n*np.dtype(dtype).itemsize
        return np.frombuffer(data,dtype,a['count']*n,end+8+b.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3)
    meta, blobs = [], {}
    def pack(key,v,f):
        buf = blobs.setdefault(key,bytearray())
        buf.extend(struct.pack('<II',len(v),len(f)))
        buf.extend(v.astype('<f4').tobytes())
        buf.extend(f.astype('<u4').tobytes())
    def visit(i,parent,names):
        node = nodes[i]
        name = node['name'].removeprefix('VH_'+s.upper()+'_')
        if name in ['placenta','umbilical']: return
        names = names+[name]
        m = np.eye(4)
        x,y,z,w = node.get('rotation',[0,0,0,1])
        m[:3,:3] = np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
                              [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
                              [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*node.get('scale',[1]*3)
        m[:3,3] = node.get('translation',[0]*3)
        m = parent @ m
        if 'mesh' in node:
            system = names[0].replace('_system','').removeprefix('male_')
            p = doc['meshes'][node['mesh']]['primitives'][0]
            v = read(p['attributes']['POSITION'])@m[:3,:3].T + m[:3,3]
            f = read(p['indices']).astype(np.int32)
            assert np.max(abs(v)) < 2 and f.max()<len(v),name
            e = node['extras']
            meta.append(dict(name=name,system=system,path=names[1:],label=e.get('label',''),id=e.get('ontologyid','')))
            # Weld coincident vertices split by UV seams before reducing topology.
            if len(v)>len(f)*.75:
                _,first,remap = np.unique(v,axis=0,return_index=True,return_inverse=True)
                v,f = v[first],remap.reshape(-1)[f].astype(np.int32)
            pack(system,v,f)
            target = min(40000,max(160,int(len(f)*.085)))
            if target<len(f):
                a,b = simplify(v,f,target_count=target)
                def area(points,faces):
                    u,w,q = points[faces].transpose(1,0,2)
                    return np.linalg.norm(np.cross(w-u,q-u),axis=1).sum()
                if len(b)>10 and .92*area(v,f)<=area(a,b)<=1.08*area(v,f): v,f=a,b
            pack('overview',v,f)
        for child in node.get('children',[]): visit(child,m,names)
    for i in nodes[0]['children']: visit(i,np.eye(4),[])
    for key,buf in blobs.items():
        packed = gzip.compress(buf,compresslevel=3,mtime=0)
        print(s,key,len(packed),flush=True)
        (out/f'{s}-{key}.bin').write_bytes(packed)
    (out/f'{s}.json').write_text(json.dumps(meta,indent=1))
for sex,digest in zip(['female','male'],hashes): process(sex,digest)
