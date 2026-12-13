import { MeshStandardMaterial, DoubleSide } from "three";

// Object-space variation remains attached to the surface through rotation.
// This is a rendering treatment, not a microscopic measurement.
function tissueShader(shader) {
  shader.uniforms.kind = { value: this.userData.kind };
  shader.uniforms.tissueStrength = this.userData.strength;
  shader.vertexShader =
    "varying vec3 tissuePoint;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n tissuePoint=position;",
    );
  shader.fragmentShader =
    `
 varying vec3 tissuePoint;
 uniform float tissueStrength,kind;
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
 float footprint=length(fwidth(mm));
 float coarse=noise3(mm*.066)-.5;
 vec3 flow=mm+vec3(coarse*4.,noise3(mm*.047)*6.,noise3(mm*.081)*3.);
 float detail=(noise3(flow*.47)-.5)*(1.-smoothstep(.9,2.,footprint));
 float fine=(noise3(mm*3.1)-.5)*(1.-smoothstep(.15,.55,footprint));
 float relief=coarse*.23+detail*.14+fine*.08;
 vec3 tint=vec3(1.);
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
 `,
      );
}
export function tissue(d) {
  const mat = new MeshStandardMaterial({ side: DoubleSide });
  const organ = d.path[0];
  mat.userData.kind =
    organ === "heart"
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
  if (organ === "heart") mat.userData.roughness = 0.42;
  if (organ === "liver") mat.userData.roughness = 0.33;
  if (organ === "lungs") mat.userData.roughness = 0.46;
  return mat;
}
