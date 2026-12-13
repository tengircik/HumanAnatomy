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
    gl_FragColor=color;
    #include <colorspace_fragment>
  }`,
  });
  pass.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
  const preview = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
  });
  const copy = new T.MeshBasicMaterial({
    // Keep the preview's alpha channel intact over the CSS viewport grid.
    map: preview.texture,
    transparent: true,
    blending: T.NoBlending,
    depthTest: false,
    depthWrite: false,
  });
  return function render(quick = false) {
    renderer.getDrawingBufferSize(size);
    const screenQuad = pass.children[0];
    if (quick) {
      preview.setSize(
        Math.max(1, Math.round(size.x * 0.64)),
        Math.max(1, Math.round(size.y * 0.64)),
      );
      renderer.setRenderTarget(preview);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      screenQuad.material = copy;
      renderer.render(pass, screen);
      return;
    }
    screenQuad.material = material;
    buffer.setSize(size.x, size.y);
    material.uniforms.clipPlanes.value.set(camera.near, camera.far);
    renderer.setRenderTarget(buffer);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(pass, screen);
  };
}
