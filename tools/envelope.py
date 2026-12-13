"""Rasterize the full HRA skin into a compact 3 mm interior mask."""
import gzip
import json
import struct
from pathlib import Path
import numpy as np

def skin(sex):
    buf = gzip.decompress(Path(f"public/{sex}-integumentary.bin").read_bytes())
    offset = 0
    for row in json.loads(Path(f"public/{sex}.json").read_bytes()):
        if row["system"] != "integumentary":
            continue
        n, k = struct.unpack_from("<II",buf,offset)
        offset += 8
        if row["name"] == "skin":
            vertices = np.frombuffer(buf, "<f4", 3*n,offset).reshape(-1,3)
            faces = np.frombuffer(buf, "<u4",3*k,offset+12*n).reshape(-1,3)
            return vertices.astype(float)*1000, faces
        offset += 12*(n+k)
    raise ValueError("Missing skin")

def raster(sex):
    vertices, faces = skin(sex)
    v = (vertices+[576,960,240])/3 - .5
    hits = np.zeros((144,640,384),np.uint8)
    for start in range(0,len(faces),8192):
        tri = v[faces[start:start+8192]]
        lo = np.ceil(tri[:,:,:2].min(1)).astype(int)
        dim = np.maximum(0,np.floor(tri[:,:,:2].max(1)).astype(int)-lo+1)
        count = dim.prod(1)
        ids = np.repeat(np.arange(len(tri)),count)
        index = np.arange(len(ids))-(count.cumsum()-count)[ids]
        x = lo[ids,0]+index%dim[ids,0]
        y = lo[ids,1]+index//dim[ids,0]
        a,b,c = tri[ids].transpose(1,2,0)
        b,c = b-a,c-a
        dx,dy = x-a[0],y-a[1]
        det = b[0]*c[1]-c[0]*b[1]
        det[det==0]=np.nan
        u,w = (dx*c[1]-dy*c[0])/det,(dy*b[0]-dx*b[1])/det
        inside = (u>=0)&(w>=0)&(u+w<=1)
        z = np.ceil((a[2]+u*b[2]+w*c[2])[inside]).astype(int)
        np.bitwise_xor.at(hits,(z,y[inside],x[inside]),1)
    mask = np.bitwise_xor.accumulate(hits,axis=0)
    print(sex,round(mask.sum()*27/1e6,2),"L",mask[-1].sum(),"open rays")
    assert mask[-1].sum()<50
    Path(f"public/{sex}-envelope.bin").write_bytes(gzip.compress(np.packbits(mask).tobytes(),mtime=0))

if __name__=="__main__":
    for s in "fm":
        raster(s)
