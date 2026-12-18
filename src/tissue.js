import { adipose } from "./adipose.js";
import nails from "./nails.json";
import { MeshStandardMaterial, DoubleSide } from "three";

// Object-space variation remains attached to the surface through rotation.
// This is a rendering treatment, not a microscopic measurement.
function tissueShader(shader) {
  shader.uniforms.envelopeMask = { value: this.userData.mask.texture };
  shader.uniforms.clipSkin = this.userData.mask.active;
  if (this.defines.EXTERIOR)
    shader.uniforms.digits = { value: this.userData.digits };
  shader.uniforms.hairAmount = this.userData.hair;
  shader.uniforms.faceOrigin = { value: this.userData.faceOrigin };
  shader.uniforms.kind = { value: this.userData.kind };
  shader.uniforms.tissueStrength = this.userData.strength;
  shader.vertexShader =
    `varying vec3 tissuePoint,restPoint;
#ifdef CARDIAC_WALL
 attribute float proximity;
 varying float vesselWeight;
#endif
` +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
 restPoint=position;
 tissuePoint=(modelMatrix*vec4(position,1.)).xyz;
 #ifdef CARDIAC_WALL
 vesselWeight=proximity;
 #endif
`,
    );
  shader.fragmentShader =
    `
 varying vec3 tissuePoint,restPoint;
 #ifdef CARDIAC_WALL
 varying float vesselWeight;
 #endif
 uniform float tissueStrength,kind;
 #ifdef EXTERIOR
 uniform vec4 digits[20];
 #endif
 uniform float hairAmount;
 uniform vec3 faceOrigin;
 uniform highp usampler3D envelopeMask;
 uniform bool clipSkin;
 float hash3(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
 }
 float noise3(vec3 p){
 vec3 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 vec3 u=vec3(1.,0.,0.);
 return mix(mix(mix(hash3(i),hash3(i+u),f.x),
 mix(hash3(i+u.yxz),hash3(i+u+u.yxz),f.x),f.y),
 mix(mix(hash3(i+u.yzx),hash3(i+u+u.yzx),f.x),
 mix(hash3(i+u.yzx+u.yxz),hash3(i+vec3(1.)),f.x),f.y),f.z);
 }
 ` +
    shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 vec3 mm=tissuePoint*1000.;
 if(clipSkin && kind!=6.){
    ivec3 p=ivec3(floor((mm+vec3(576.,960.,240.))/3.));
    uint bits=texelFetch(envelopeMask,ivec3(p.x>>3,p.yz),0).r;
    if((bits & (128u >> uint(p.x & 7)))==0u)discard;
 }
 mm=restPoint*1000.;
 float footprint=length(fwidth(mm));
 float coarse=noise3(mm*.066)-.5;
 vec3 flow=mm+vec3(coarse*4.,noise3(mm*.047)*6.,noise3(mm*.081)*3.);
 float detail=(noise3(flow*.47)-.5)*(1.-smoothstep(.9,2.,footprint));
 float fine=(noise3(mm*3.1)-.5)*(1.-smoothstep(.15,.55,footprint));
 float relief=coarse*.23+detail*.14+fine*.08;
 vec3 tint=vec3(1.);
 if(kind==9.){
   float septa=1.-smoothstep(.01,.085,abs(noise3(flow*.21)-.48));
   relief+=.15*detail-.08*septa;
   tint=mix(vec3(1.,.97,.89),vec3(1.12,1.18,1.48),septa*.65);
 }
 if(kind==1. || kind==2.){
   // Skeletal and myocardial fibre directions are illustrative.
   vec3 axis=kind==1.?vec3(1.3,.044,1.3):vec3(.33,.72,.47);
   vec3 fibre=flow;
   if(kind==2.)fibre.y+=flow.x*.41+6.*sin(flow.z*.074+flow.x*.05);
   float bundle=noise3(fibre*axis*.39)-.5;
   float strand=(noise3((fibre+coarse*2.)*axis*1.8)-.5)*(1.-smoothstep(.25,1.1,footprint));
   float fascia=smoothstep(.17,.47,bundle+strand*.2);
   tint+=vec3(.32,.94,.84)*fascia;
   relief+=.36*bundle+.24*strand;
   if(kind==2.){
    float streak=noise3(fibre*vec3(.055,.092,.065));
    tint*=mix(vec3(.56,.32,.34),vec3(1.45,1.18,1.06),streak);
    tint+=vec3(.44,.6,.37)*smoothstep(.5,.8,coarse+streak*.46);
   }
 }else if(kind==3.){
   float lobular=noise3(flow*.20);
   float seam=1.-smoothstep(.004,.046+footprint*.06,abs(lobular-.48));
   float speckle=noise3(flow*.96);
   tint*=vec3(1.05,.94,.94)-vec3(.4,.35,.31)*(seam*.38+smoothstep(.6,.92,speckle));
   tint+=vec3(.26,.31,.28)*detail;
   relief+=detail*.28-.055*seam;
 }else if(kind==4.){
   float lobule=noise3(flow*1.02);
   float marbling=noise3(flow*.087+coarse);
   tint*=mix(vec3(.58,.34,.49),vec3(1.54,1.1,1.02),marbling);
   relief+=.19*(lobule-.5);
 }else if(kind==5.){
   float mottling=noise3(flow*.25);
   tint*=mix(vec3(.83,.72,.7),vec3(1.08,1.16,1.22),mottling);
 }
 if(kind==6.){
   float pores=(smoothstep(.66,.88,noise3(mm*2.6))-.12)*(1.-smoothstep(.12,.62,footprint));
   float warmth=noise3(flow*.036);
   tint=mix(vec3(.94,.88,.85),vec3(1.07,.99,.97),warmth);
   vec3 head=mm-faceOrigin;
   bool female=faceOrigin.z<60.;
   // The anterior skin and the iris reference have different midlines.
   float lateral=abs(head.x-(female?-1.5:5.5));
   float face=smoothstep(-2.,13.,head.z);
   float mouthY=head.y+(female?72.:78.)-.0014*lateral*lateral;
   float lipScale=max(0.,1.-pow(lateral/(female?24.:26.),2.));
   float bow=exp(-pow(abs(lateral-5.)/4.,2.));
   float seam=mouthY+.34*bow-.34*exp(-lateral*lateral/8.);
   float edge=abs(seam)-(seam>0.?4.1+1.25*bow:5.4)*lipScale;
   float lips=face*(1.-smoothstep(-.7,1.5,edge))*smoothstep(0.,.22,lipScale);
   tint*=mix(vec3(1.),vec3(.88,.51,.52)+vec3(.12,.11,.09)*smoothstep(-1.,2.,-seam),lips);
   tint*=1.-.54*lips*(1.-smoothstep(.08,1.26,abs(seam+detail*.29)));
   tint*=1.-.29*face*exp(-pow(abs(lateral-24.)/2.,2.)-mouthY*mouthY/3.);
   vec2 ala=vec2(lateral-(female?8.:10.),head.y+(female?48.:55.));
   float nostril=length(vec2(ala.x*.23,(ala.y-.2*ala.x)*.57));
   tint*=1.-face*.68*(1.-smoothstep(.28,1.3,nostril));
   float cheek=exp(-pow(abs(lateral-38.)/19.,2.)-pow(abs(head.y+37.)/17.,2.));
   tint*=mix(vec3(1.),vec3(1.06,.90,.88),face*cheek);
   vec2 outlet=mm.xz-(female?vec2(-8.,-106.):vec2(1.,-38.));
   if(mm.y< -37.&&mm.y> -88.){
     float ring=length(outlet);
     tint*=1.-.63*(1.-smoothstep(2.,5.,ring));
     tint*=1.-.17*(1.-smoothstep(.1,1.4,abs(ring-6.)));
     if(female){
       vec2 vestibule=(mm.xz-vec2(-8.,-63.))/vec2(4.,8.);
       float radius=length(vestibule);
       tint*=mix(vec3(1.),vec3(.49,.21,.26),1.-smoothstep(.55,1.15,radius));
       tint*=1.-.21*(1.-smoothstep(.05,.42,abs(radius-1.65)));
     }
   }
   float side=female?31.5:33.;
   vec2 eye=vec2(lateral-side,head.y+(female?8.:11.)-.07*(lateral-side));
   float arc=max(0.,1.-pow(abs(eye.x)/13.5,2.));
   float upper=4.52*arc-.48-.044*eye.x;
   float lower=-4.55*arc-.48+.018*eye.x;
   float border=max(eye.y-upper,lower-eye.y);
   float ocular=smoothstep(-9.,1.,head.z)*(1.-smoothstep(12.,14.,abs(eye.x)));
   vec2 gaze=vec2(head.x-(female?-1.5:5.5)<0.?-eye.x:eye.x,eye.y);
   float r=length(gaze);
   float spokes=sin(atan(gaze.y,gaze.x)*43.+detail*2.);
   vec3 iris=mix(vec3(.026,.011,.006),vec3(.24,.108,.043),.5+detail*.66+.14*spokes);
   iris*=.52+.48*smoothstep(1.,4.,r);
   iris*=1.-.74*smoothstep(4.4,5.5,r);
   iris=mix(iris,vec3(.006),1.-smoothstep(2.1,2.55,r));
   vec3 white=mix(iris,vec3(.65,.60,.55)*(1.-.56*smoothstep(5.,14.,abs(eye.x))),smoothstep(5.25,5.7,r));
   white*=.54+.46*smoothstep(0.,3.5,upper-eye.y);
   white+=vec3(.8)*(1.-smoothstep(.26,.88,length(gaze-vec2(-1.55,1.45))));
   float lash=1.-smoothstep(.05,1.32,abs(eye.y-upper-.1));
   float crease=1.-smoothstep(.05,1.18,abs(eye.y-upper-2.8-.85*arc));
   float rim=1.-smoothstep(.1,1.3,abs(eye.y-lower));
   float lashTips=smoothstep(.46,.72,noise3(vec3(eye.x*2.-eye.y*.55,0.,0.)))*
     (1.-smoothstep(.2,2.35,abs(eye.y-upper-1.)))*smoothstep(-9.,6.,eye.x);
   tint*=1.-ocular*(.70*lash+.16*crease+.25*rim+.18*lashTips);
   if(!female&&head.z>0.&&head.y< -30.&&head.y> -134.){
     float jaw=exp(-pow(abs(head.y+108.-.43*lateral)/18.,2.));
     float cheekHair=exp(-pow(abs(lateral-49.)/14.,2.)-pow(abs(head.y+72.)/21.,2.));
     float stache=exp(-pow(abs(head.y+65.+.13*lateral)/5.,2.))*exp(-lateral*lateral/480.);
     float stubble=max(max(jaw,stache),cheekHair)*smoothstep(1.,11.,head.z)*(1.-smoothstep(50.,70.,lateral));
     float fleck=noise3(head*vec3(2.4,1.25,2.));
     tint*=1.-stubble*min(hairAmount,1.5)*(1.-lips)*(.32+.24*fleck+.14*detail);
   }
   float opening=(1.-smoothstep(-.45,.25,border))*ocular;
   diffuseColor.rgb=mix(diffuseColor.rgb,white,opening*tissueStrength);
   tint=mix(tint,vec3(1.),opening);
   float line=52.+min(0.,head.z-10.)*.84-.002*lateral*lateral+2.*sin(head.x*.13);
   float cap=smoothstep(line,line+9.,head.y)*smoothstep(-74.,-62.,head.y)*(1.-smoothstep(77.,87.,lateral));
   cap*=1.-smoothstep(63.,72.,lateral)*(1.-smoothstep(4.,15.,head.y))*smoothstep(-99.,-90.,head.z);
   tint*=mix(vec3(1.),vec3(.055,.046,.04)*(1.+.38*detail),cap*smoothstep(0.,.85,hairAmount));
   float distal=max(smoothstep(320.,365.,abs(mm.x))*(1.-smoothstep(85.,136.,mm.y)),1.-smoothstep(-716.,-674.,mm.y));
   tint*=1.-distal*.11*detail;
   #ifdef EXTERIOR
   if(distal>.05){
     bool toe=mm.y< -670.;
     int base=(mm.x<0.?10:0)+(toe?5:0);
     vec2 pos=vec2(abs(mm.x),toe?mm.z:mm.y);
     float crease=0.;
     for(int j=0;j<5;j++){
       vec4 center=digits[base+j];
       vec2 delta=pos-center.xy;
       float t=dot(delta,center.zw);
       float sideDist=abs(dot(delta,vec2(-center.w,center.z)));
       float folds=abs(t+14.+.026*sideDist*sideDist+coarse);
       if(!toe)folds=min(folds,abs(t+36.+.017*sideDist*sideDist+coarse));
       float wrinkle=(1.-smoothstep(.15,1.05,folds))*(1.-smoothstep(3.,8.,sideDist));
       crease=max(crease,.18*wrinkle);
       if(toe&&j<4){
         vec2 mid=mix(center.xy,digits[base+j+1].xy,j==0?.57:.5);
         vec2 q=pos-mid;
         float gap=abs(q.x+q.y*.35);
         float lengthFade=smoothstep(-26.,-4.,q.y);
         crease=max(crease,lengthFade*(.39*(1.-smoothstep(.3,1.35,gap))+.31*(1.-smoothstep(0.,4.3,gap))));
       }
     }
     tint*=1.-crease;
     relief-=.48*crease;
   }
   #endif
   if(faceOrigin.z>60.&&abs(mm.x-5.)<20.&&mm.z>87.&&mm.y< -49.){
     float edge=1.-smoothstep(0.,2.,abs(mm.y+88.+mm.x*.15));
     tint*=mix(vec3(1.),vec3(.94,.67,.72),1.-smoothstep(-92.,-85.,mm.y))*(1.-edge*.2);
   }
   relief+=-.17*coarse-.08*detail-.04*fine-.14*pores;
 }else if(kind==7.||kind==8.){
   float fold=noise3(flow*.104);
   float web=1.-smoothstep(.003,.023+footprint*.056,abs(fold-.54));
   float trace=web*smoothstep(.42,.8,noise3(flow*.051));
   tint*=mix(vec3(1.),vec3(.74,.31,.32),trace);
   tint*=mix(vec3(.83,.69,.63),vec3(1.14,1.19,1.24),noise3(flow*.075));
   relief+=trace*.24+.09*(fold-.5);
 }else if(kind>=2.&&kind<=4.){
   float grain=noise3(flow*.36);
   float network=1.-smoothstep(.002,.026+footprint*.05,abs(noise3(flow*.085+grain*.09)-.47));
   float trace=network*smoothstep(.38,.72,noise3(flow*.029));
   tint*=mix(vec3(1.),vec3(.79,.37,.46),trace);
   relief+=.21*trace+.14*(grain-.5);
 }
 #ifdef CARDIAC_WALL
 float deposits=smoothstep(.34,.81,vesselWeight+coarse*.61+detail*.29);
 float lobes=noise3(flow*.62);
 vec3 fat=mix(vec3(.41,.19,.076),vec3(.76,.49,.22),lobes);
 diffuseColor.rgb=mix(diffuseColor.rgb,fat,deposits*.65*tissueStrength);
 tint=mix(tint,vec3(1.),deposits);
 relief+=deposits*(.52*lobes+.22);
 #endif
 relief*=tissueStrength;
 diffuseColor.rgb*=mix(vec3(1.),tint,tissueStrength)*(1.+relief*vec3(.8,1.15,1.2));
  `,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+relief*.21,.24,1.);
      `,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `
 #include <normal_fragment_maps>
 vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);
 vec3 a=cross(dy,normal),b=cross(normal,dx);
 float det=dot(dx,a);
 vec3 grad=(a*dFdx(relief)+b*dFdy(relief))*.00014;
 normal=normalize(normal+sign(det)*grad/max(abs(det),1e-13));
 #ifdef EXTERIOR
 // Blend the closed-lid scan normals into a smoother orbital surface.
 vec3 localFace=restPoint*1000.-faceOrigin;
 bool faceF=faceOrigin.z<60.;
 vec2 socket=vec2(abs(localFace.x-(faceF?-1.5:5.5))-(faceF?31.5:33.),localFace.y+(faceF?8.:11.));
 vec2 eyeScale=socket/vec2(24.,17.);
 float soften=(1.-smoothstep(.6,1.45,length(eyeScale)))*smoothstep(-7.,5.,localFace.z);
 vec3 browNormal=normalize(mat3(viewMatrix)*vec3(localFace.x*.009,-.12,1.));
 normal=normalize(mix(normal,browNormal,soften*.62*tissueStrength));
 #endif
 `,
      );
}
export function tissue(d, mask) {
  const mat = new MeshStandardMaterial({ side: DoubleSide });
  if (d.name === "skin") {
    mat.defines.EXTERIOR = 1;
    mat.userData.digits = new Float32Array(
      nails[d.sex].flatMap((patch, i) => {
        const j = i % 10,
          angle = [0.42, 0.37, 0.46, 0.65, 0.95][j] ?? -0.45;
        return [
          Math.abs(patch[40][0]),
          patch[40][j < 5 ? 1 : 2],
          Math.sin(angle),
          (j < 5 ? -1 : 1) * Math.cos(angle),
        ];
      }),
    );
  }
  mat.userData.hair = { value: 0 };
  mat.userData.faceOrigin = d.sex === "m" ? [1, 811, 93] : [-5, 765, 29];
  mat.userData.mask = { texture: mask.texture, active: { value: false } };
  const organ = d.path[0];
  if (organ === "heart" && /atrium|ventricle/.test(d.name))
    mat.defines.CARDIAC_WALL = 1;
  mat.userData.kind = adipose(d)
    ? 9
    : d.name === "skin"
      ? 6
      : organ === "Allen_brain"
        ? 7
        : /renal|kidney/.test(organ)
          ? 8
          : organ === "heart"
            ? 2
            : organ === "lungs"
              ? 3
              : organ === "liver"
                ? 4
                : d.system === "muscular"
                  ? 1
                  : d.system === "skeletal"
                    ? 5
                    : 0;
  mat.userData.strength = { value: 1 };
  mat.onBeforeCompile = tissueShader;
  mat.userData.roughness =
    {
      skeletal: 0.73,
      integumentary: 0.66,
      digestive: 0.39,
      respiratory: 0.54,
      muscular: 0.45,
      nervous: 0.58,
      circulatory: 0.38,
    }[d.system] ?? 0.48;
  if (organ === "heart") mat.userData.roughness = 0.36;
  if (organ === "liver") mat.userData.roughness = 0.33;
  if (organ === "lungs") mat.userData.roughness = 0.46;
  if (organ === "Allen_brain") mat.userData.roughness = 0.39;
  return mat;
}
