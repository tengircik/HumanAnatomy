"""Place supplemental BodyParts3D tissue and vessel surfaces in male reference space."""
from arms import fetch
import json,struct,gzip
from pathlib import Path
files=[
"FJ3132_BP21512_FMA19618_Corpus cavernosum of penis",
"FJ3133_BP21164_FMA19617_Corpus spongiosum of penis",
"FJ3134_BP23770_FMA18247_Glans penis",
"FJ2056_BP20844_FMA21354_Deep dorsal vein of penis",
"FJ2208_BP21193_FMA21384_Superficial dorsal vein of penis",
"FJ2070_BP21108_FMA20819_Left dorsal artery of penis",
"FJ3592_BP21071_FMA20818_Right dorsal artery of penis"]
buf=bytearray()
metadata=[]
for stem in files:
    label=stem.split('_')[-1]
    vertices,indices=[],[]
    for line in fetch('meshes/'+stem+'.obj').read_text().splitlines():
        if line.startswith('v '):
            x,y,z=map(float,line.split()[1:])
            depth=-y-84
            length=min(1,max(0,(depth-35)/55))
            vertices.append(((x+1.5+length*3)/1000,(z-786-length*30)/1000,(depth+length*3)/1000))
        if line.startswith('f '):
            indices.append([int(a.split('/')[0])-1 for a in line.split()[1:]])
    buf.extend(struct.pack('<II',len(vertices),len(indices)))
    for v in vertices:buf.extend(struct.pack('<fff',*v))
    for f in indices:buf.extend(struct.pack('<III',*f))
    name=label.lower().replace(' ','_')
    metadata.append(dict(name=name,label=label,external=True,key=stem.split('_')[0],id=stem.split('_')[2].replace('FMA','FMA:'),path=['penis',name],system='circulatory' if 'vein' in name or 'artery' in name else 'reproductive'))
Path('public/m-penis.bin').write_bytes(gzip.compress(buf,mtime=0))
Path('src/penis.json').write_bytes((json.dumps(metadata,indent=2)+'\n').encode())
