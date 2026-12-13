"""Recover female pelvic surfaces absent from HRA United v1.10."""
import gzip
import hashlib
import json
from pathlib import Path
import struct
import tempfile
import urllib.request

import numpy as np

from metrics import measure

SOURCE = "https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/assets/3d-vh-f-united.glb"
SHA = "472567a56896b9b7890508da6501fbf858e56aaa30745365f7a71ade782b529c"
path = Path(tempfile.gettempdir())/"f.glb"
if not path.exists():
    urllib.request.urlretrieve(SOURCE,path)
raw = path.read_bytes()
assert hashlib.sha256(raw).hexdigest()==SHA
end = 20 + struct.unpack_from('<I',raw,12)[0]
doc = json.loads(raw[20:end])

def read(index):
    a = doc['accessors'][index]
    view = doc['bufferViews'][a['bufferView']]
    kind = {5125:'<u4',5126:'<f4',5123:'<u2'}[a['componentType']]
    width = 3 if a['type']=='VEC3' else 1
    offset = end+8+view.get('byteOffset',0)+a.get('byteOffset',0)
    return np.frombuffer(raw,kind,width*a['count'],offset).reshape(-1,3)

data,meta = bytearray(),[]
for node in doc['nodes']:
    name=node['name'].removeprefix('VH_F_')
    if 'mesh' not in node or not name.startswith(('pubis_', 'ischium_')):
        continue
    primitive=doc['meshes'][node['mesh']]['primitives'][0]
    v=read(primitive['attributes']['POSITION'])
    f=read(primitive['indices']).astype('<u4')
    assert f.max()<len(v) and np.max(abs(v))<.2
    data.extend(struct.pack('<II',len(v),len(f)))
    data.extend(v.tobytes())
    data.extend(f.tobytes())
    e=node['extras']
    meta.append(dict(name=name,path=['pelvis',name.split('_')[0],name],label=e['label'],
                     id=e['ontologyid'],system='skeletal',legacy=True,metrics=measure(v.astype(float),f)))
assert len(meta)==8
Path('public/f-pelvis.bin').write_bytes(gzip.compress(data,mtime=0))
Path('src/pelvis.json').write_text(json.dumps(meta,indent=1)+'\n',newline='\n')
