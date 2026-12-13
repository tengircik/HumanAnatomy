"""Project nail plates onto the full HRA skin. Dimensions in mm, illustrative."""
import json
import numpy as np
from pathlib import Path
from envelope import skin

def project(tris,xy):
    # The last coordinate points toward the viewer.
    a,b,c=tris.transpose(1,2,0)
    b,c=b-a,c-a
    det=b[0]*c[1]-b[1]*c[0]
    det[abs(det)<1e-10]=np.nan
    h=[]
    for x,y in xy:
        u=((x-a[0])*c[1]-(y-a[1])*c[0])/det
        v=((y-a[1])*b[0]-(x-a[0])*b[1])/det
        ok=(u>=0)&(v>=0)&(u+v<=1)
        if not ok.any():return None
        h.append((a[2]+u*b[2]+v*c[2])[ok].max())
    return np.array(h)
out={}
for s in 'fm':
    pos,faces=skin(s)
    result=[]
    for side in [1,-1]:
        for foot in [False,True]:
            if foot:
                v=pos[:,[0,2,1]]*[side,1,1]
                vsel=v[:,2]<-680
                start=(120 if side==1 else 139) if s=='f' else (193 if side==1 else 205)
                marks=[(start+dx,0,-.45,w,l) for dx,w,l in [(0,13,12),(19,9,9),(34,8,8),(47,7,7),(56,6,6)]]
            else:
                v=pos*[side,1,-1]
                vsel=v[:,0]>320
                marks=[(379,-33,.42,7,9),(411,-53,.37,9,11),(441,-41,.46,10,12),(467,-7,.65,10,12),(449,71,.95,11,12)] if s=='f' else [(414,-29,.4,8,9),(447,-48,.37,10,12),(482,-42,.44,11,13),(512,-9,.55,11,12),(502,76,1.02,12,13)]
                if side<0:
                    marks=[(x+(13 if s=='f' else [0,0,0,-1,-3][i]),y+(0 if s=='f' else [5,7,9,8,8][i]),a,w,l) for i,(x,y,a,w,l) in enumerate(marks)]
            local=v[faces[vsel[faces].any(1)]]
            for i,(x,y,angle,width,length) in enumerate(marks):
                if foot:
                    y=v[vsel&(abs(v[:,0]-x)<4),1].max()-length*.8-6
                center=np.array([x,y])
                tris=local[np.all(abs(local[:,:,:2].mean(1)-center)<23,axis=1)]
                axis=np.array([np.sin(angle),-np.cos(angle)]) if not foot else np.array([np.sin(angle),np.cos(angle)])
                cross=np.array([axis[1],-axis[0]])
                grid=np.array([(a,b) for b in np.linspace(-1,1,9) for a in np.linspace(-1,1,9)])
                a,b=grid.T
                for scale in [1,.88,.74,.6,.46,.32]:
                    xy=center+scale*((width*.5*a*(1-.21*b**4))[:,None]*cross+(length*.5*b*(1-.13*a**4))[:,None]*axis)
                    h=project(tris,xy)
                    if h is not None and np.ptp(h)<12:break
                assert h is not None,(s,side,i,foot)
                coords=np.column_stack([xy,h+.32+.43*(1-a*a)])
                coords[:,0]*=side
                if foot:coords=coords[:,[0,2,1]]
                else:coords[:,2]*=-1
                result.append(coords.round(3).tolist())
                print(s,side,foot,i,scale,round(np.ptp(h),1))
    out[s]=result
Path('src/nails.json').write_bytes((json.dumps(out,separators=(',',':'))+'\n').encode())
