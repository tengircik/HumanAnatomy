import { MeshStandardMaterial, DoubleSide } from "three";

// Object-space variation remains attached to the surface through rotation.
// This is a rendering treatment, not a microscopic measurement.
function tissueShader(shader) {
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
 uniform float tissueStrength;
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
 float coarse=noise3(mm*.09)-.5;
 float detail=noise3(mm*.62+coarse)-.5;
 float fine=(noise3(mm*3.6)-.5)*(1.-smoothstep(.12,.48,length(fwidth(mm))));
 float relief=(coarse*.41+detail*.21+fine*.16)*tissueStrength;
 diffuseColor.rgb*=1.+relief*vec3(.77,1.1,1.18);
 `,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `
 #include <normal_fragment_maps>
 vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);
 vec3 a=cross(dy,normal),b=cross(normal,dx);
 float det=dot(dx,a);
 vec3 grad=(a*dFdx(relief)+b*dFdy(relief))*.00028;
 normal=normalize(normal+sign(det)*grad/max(abs(det),1e-13));
 `,
      );
}
export function tissue(d) {
  const mat = new MeshStandardMaterial({ side: DoubleSide });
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
  return mat;
}
