import * as T from "three";

// Depth differences in opposing directions estimate local occlusion.
// Ignore the background and distant surfaces across a silhouette.
export function contactLighting(renderer, scene, camera) {
  const size = new T.Vector2();
  const buffer = new T.WebGLRenderTarget(1, 1, {
    samples: Math.min(4, renderer.capabilities.maxSamples),
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    colorSpace: T.SRGBColorSpace,
  });
  const pass = new T.Scene(),
    screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const material = new T.ShaderMaterial({
    uniforms: {
      ink: { value: false },
      colorMap: { value: buffer.texture },
      depthMap: { value: buffer.depthTexture },
      resolution: { value: size },
      clipPlanes: { value: new T.Vector2() },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader:
      "varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
  varying vec2 st;
  uniform sampler2D colorMap,depthMap;
  uniform vec2 resolution,clipPlanes;
 uniform bool ink;
  float depthAt(vec2 pos){
    float d=texture2D(depthMap,pos).x;
    return clipPlanes.x*clipPlanes.y/mix(clipPlanes.y,clipPlanes.x,d);
  }
  float horizon(float delta,float r){
    return delta*inversesqrt(delta*delta+r*r)*(1.-smoothstep(r*4.,r*12.,abs(delta)));
  }
  void main(){
    vec4 color=texture2D(colorMap,st);
    float z=depthAt(st);
    if(color.a>.02 && z<clipPlanes.y*.98){
      if(ink){
        vec2 dx=vec2(1.25/resolution.x,0.);
        vec2 dy=vec2(0.,1.25/resolution.y);
        float footprint=max(1e-7,z*.5735/resolution.y);
        float curve=abs(depthAt(st+dx)+depthAt(st-dx)-2.*z)+abs(depthAt(st+dy)+depthAt(st-dy)-2.*z);
        float edge=smoothstep(1.1,4.3,curve/footprint);
        vec3 fill=mix(color.rgb,vec3(.95,.9,.8),.20);
        color.rgb=mix(fill,vec3(.008,.019,.032),edge*.92);
      }else{
      vec2 dir=vec2(.94,.342);
      float occ=0.;
      for(int i=0;i<12;i++){
        float pixels=(2.+float(i)*1.75)*min(1.6,resolution.y/760.);
        vec2 stepUV=dir*pixels/resolution;
        float r=z*.5735*pixels/resolution.y;
        float h=horizon(z-depthAt(st+stepUV),r)+horizon(z-depthAt(st-stepUV),r);
        occ+=clamp(h-.045,0.,1.);
        dir=mat2(.36236,.93204,-.93204,.36236)*dir;
      }
      color.rgb*=exp(-vec3(1.5,1.85,2.1)*occ/12.);
      }
    }
    gl_FragColor=color;
    #include <colorspace_fragment>
  }`,
  });
  pass.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
  return function render(ink = false) {
    material.uniforms.ink.value = ink;
    renderer.getDrawingBufferSize(size);
    buffer.setSize(size.x, size.y);
    material.uniforms.clipPlanes.value.set(camera.near, camera.far);
    renderer.setRenderTarget(buffer);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(pass, screen);
  };
}
