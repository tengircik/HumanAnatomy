"""Build supplementary reference layers in HRA coordinates.

Data adapted from DBCLS BodyParts3D. See docs/DATA.md for attribution.
The fitted shapes are teaching overlays and must not be used for morphometry.
"""
import gzip
import json
import struct
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

from arms import fetch


def transform(v, sex, region, side):
    # BodyParts3D is Z-up in mm. HRA has positive Y up and Z anterior.
    x, y, z = v[:, 0], v[:, 2], -v[:, 1]
    female = sex == "f"
    if region == "skull":
        result = (x*.964-5, (y-1520)*.935+749, z*.96-132) if female else (
            x*1.035+1, (y-1520)*1.03+789, z*1.04-68)
    elif region == "chest":
        result = (x*.96-6, (y-1290)*.827+510, z*.95-185) if female else (
            x*1.09+2, (y-1290)*.945+546, z*1.08-125)
    else:
        # Source stations from plantar surface, talus, calf, knee, thigh,
        # hip joint, pelvic crest and psoas. Fit both legs separately.
        stations = [-90,0,135,375,550,810,960,1110]
        def interp(f,m):
            return np.interp(y,stations,f if female else m)
        height = interp([-800,-714,-594,-369,-214,19,165,303],
                        [-914,-816,-677,-405,-235,30,182,335])
        lateral = interp([137,137,139,137,120,99,91,90],
                         [196,196,186,151,127,94,91,90])
        depth = interp([-90,-90,-91,-74,-65,-63,-88,-93],
                       [-82,-82,-66,-18,-10,-10,-22,-31])
        width = interp([.89,.89,.92,.94,1,1.03,1.05,1.05],
                       [1.04,1.04,1.05,1.03,1.03,1,1,1])
        center = np.interp(y,stations,[70,70,76,81,86,90,90,90])
        dz = z-np.interp(y,stations,[77,77,85,79,85,77,82,82])
        dx = x*side-center
        # Preserve midline attachments while moving the extremities apart.
        shift = (lateral-center*width)*(1-np.clip((y-550)/250,0,1)*np.clip(1-x*side/45,0,1))
        angle = np.clip(1-y/155,0,1)*(.405 if female else .29)
        a,b = np.cos(angle),np.sin(angle)
        lat = (dx*a-dz*b)*width+center*width+shift
        ap = (dz*a+dx*b)*interp([1.05,1.05,.88,.89,.99,1.08,1.04,1],
                                [1,1,1.04,1.04,1.06,1.05,1.05,1])
        result = (side*lat + (-10 if female else 2),height,depth+ap)
    return np.column_stack(result)/1000


def group_for(label, region):
    if region=='skull':return 'skull'
    if region=='chest':return 'thoracic_cage'
    if region=='foot':return 'foot'
    if region=='circulatory':return 'lower_limb_vessels'
    if any(t in label for t in ('gluteus','iliacus','psoas','piriformis','obturator','gemellus','quadratus femoris','tensor fasciae')):
        return 'hip_muscles'
    if any(t in label for t in ('vastus','sartorius','biceps femoris','semitendinosus','semimembranosus','gracilis','pectineus','iliotibial','adductor ')) and 'hallucis' not in label:
        return 'thigh_muscles'
    if any(t in label for t in ('foot','hallucis brevis','digitorum brevis','abductor hallucis','adductor hallucis','flexor accessorius','plantar ligament')):
        return 'foot_muscles'
    return 'leg_muscles'


def build():
    sources = json.loads(Path('tools/regions.json').read_text())
    with ThreadPoolExecutor(5) as pool:
        files = list(pool.map(fetch,sources))
    for sex in 'fm':
        records, buf = [], bytearray()
        for path, (source,region) in zip(files,sources.items()):
            if region=='guide':continue
            label=path.stem.split('_')[-1]
            if sex=='f' and label in ['Body of sternum','Manubrium']:continue
            vertices,faces=[],[]
            for line in path.read_text().splitlines():
                if line.startswith('v '):vertices.append(list(map(float,line.split()[1:])))
                if line.startswith('f '):faces.append([int(t.split('/')[0])-1 for t in line.split()[1:]])
            v=np.asarray(vertices)
            f=np.asarray(faces,dtype='<u4')
            side=1 if v[:,0].mean()>0 else -1
            p=transform(v,sex,region,side)
            assert np.isfinite(p).all() and abs(p).max()<1 and f.shape[1]==3 and f.max()<len(v),label
            buf.extend(struct.pack('<II',len(v),len(f)))
            buf.extend(p.astype('<f4').tobytes())
            buf.extend(f.tobytes())
            group=group_for(label.lower(),region)
            if region not in ('chest','skull'):
                group=('left_' if side==1 else 'right_')+group
            system='skeletal' if region in ('foot','chest','skull') else region
            name=label.lower().replace(' ','_')
            records.append(dict(name=name,label=label,system=system,external=True,region=region,
                                id=path.stem.split('_')[2].replace('FMA','FMA:'),
                                key=path.stem.split('_')[0],path=[group,name]))
        Path(f'public/{sex}-regions.bin').write_bytes(gzip.compress(buf,compresslevel=5,mtime=0))
        Path(f'src/{sex}-regions.json').write_text(json.dumps(records,indent=1)+'\n',newline='\n')
        print(sex,Counter(r['path'][0] for r in records))

if __name__=='__main__':
    build()
