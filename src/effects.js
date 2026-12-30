import {T} from './materials.js'
// Un pase de geometría HDR. El alfa del material opaco identifica superficies
// especulares. La proyección inversa recupera posiciones en el espacio de vista.
const vert=`
  varying vec2 q;
  void main(){ q=uv; gl_Position=vec4(position.xy,0.,1.); }
`
const combine=`
  varying vec2 q;
  uniform sampler2D colorTex,depthTex,bloom;
  uniform mat4 invProj,project;
  uniform vec2 pixel;
  uniform float nearClip,farClip;
  float distanceAt(vec2 uv){
    return nearClip*farClip/(farClip-texture2D(depthTex,uv).x*(farClip-nearClip));
  }
  vec3 atPoint(vec2 uv){
    vec4 view=invProj*vec4(uv*2.-1.,1.,1.);
    return view.xyz*distanceAt(uv)/(-view.z);
  }
  vec3 normalAt(vec2 uv,vec3 p){
    vec3 a=atPoint(uv+vec2(pixel.x,0))-p,b=p-atPoint(uv-vec2(pixel.x,0));
    vec3 c=atPoint(uv+vec2(0,pixel.y))-p,d=p-atPoint(uv-vec2(0,pixel.y));
    return normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
  }
  float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005838))));}
  vec3 reflection(vec3 P,vec3 N,vec3 base,float r){
    vec3 V=normalize(P);
    vec3 R=reflect(V,N);
    float t=.123;
    vec3 hit=P+N*.034;
    float prev=0.,lastT=0.;
    for(int i=0;i<23;i++){
      vec3 ray=hit+t*R;
      if(ray.z>-.1)break;
      vec4 a=project*vec4(ray,1.);
      vec2 uv=.5+.5*a.xy/a.w;
      if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>1.)break;
      float diff=-ray.z-distanceAt(uv);
      if(diff>=0. && diff<.17+t*.13 && prev<.05 && t>.18){
        float lo=lastT,hi=t;
        for(int b=0;b<4;b++){
          float mid=(lo+hi)*.5;
          vec3 probe=hit+mid*R;
          vec4 clip=project*vec4(probe,1.);
          uv=.5+.5*clip.xy/clip.w;
          if(-probe.z>distanceAt(uv))hi=mid;
          else lo=mid;
        }
        float edge=clamp((.5-max(abs(uv.x-.5),abs(uv.y-.5)))*12.,0.,1.);
        float fresnel=.34+.66*pow(1.-clamp(dot(-V,N),0.,1.),3.);
        vec2 spread=pixel*(1.15+.15*t);
        vec3 reflected=(texture2D(colorTex,uv+spread).rgb+texture2D(colorTex,uv-spread).rgb+
          texture2D(colorTex,uv+vec2(spread.x,-spread.y)).rgb+texture2D(colorTex,uv+vec2(-spread.x,spread.y)).rgb)*.25;
        return mix(base,min(reflected,vec3(2.25)),r*fresnel*edge*(1.-smoothstep(8.,18.,t)));
      }
      prev=diff;lastT=t;
      t+=.105+.16*t;
    }
    return base;
  }
  // Rebote difuso y oclusión de contacto en espacio de pantalla.
  vec3 indirect(vec3 P,vec3 N,vec3 base){
    vec3 energy=vec3(0.);
    float ao=0.,a=hash(gl_FragCoord.xy)*6.283185;
    for(int i=0;i<12;i++){
      float r=(float(i)+1.)/12.;
      vec2 sampleUV=q+vec2(cos(a)*project[0][0],sin(a)*project[1][1])*(.014+.62*r*r)/max(-P.z,2.);
      a+=2.39996;
      vec3 D=atPoint(sampleUV)-P;
      float dist=length(D);
      float hemi=max(0.,dot(D/max(.001,dist),N)-.055);
      float w=hemi*(1.-smoothstep(.12,1.87,dist));
      ao+=w;
      energy+=w*min(texture2D(colorTex,sampleUV).rgb,vec3(3.));
    }
    return base*(1.-min(ao*.118,.53))+(base+.083)*energy*.076;
  }
  void main(){
    vec4 original=texture2D(colorTex,q);
    vec3 col=original.rgb;
    vec3 P=atPoint(q);
    if(P.z> -49.){
      vec3 n=normalAt(q,P);
      col=indirect(P,n,col);
      if(original.a<.98 && original.a>.34 && P.z> -31.){
        col=reflection(P,n,col,(1.-original.a)*1.07);
      }
    }
    col+=.153*min(vec3(5.),texture2D(bloom,q).rgb);
    gl_FragColor=vec4(max(vec3(0.),col),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=vec3((hash(gl_FragCoord.yx)-.5)*.009);
  }
`
const blur=`
 varying vec2 q;
 uniform sampler2D source;
 uniform vec2 stepUV;
 uniform bool bright;
 vec3 sampleLight(vec2 p){
   vec3 c=min(texture2D(source,p).rgb,vec3(8.));
   return bright ? c*smoothstep(1.08,2.41,dot(c,vec3(.2126,.7152,.0722))) : c;
 }
 void main(){
   vec3 c=.227027*sampleLight(q);
   for(int i=0;i<2;i++){
     vec2 d=stepUV*(i==0?1.385:3.231);
     c+=(sampleLight(q+d)+sampleLight(q-d))*(i==0?.316216:.070270);
   }
   gl_FragColor=vec4(c,1.);
 }
`
export function markReflectors(m){
  for(const [mat,alpha] of [[m.floor,.58],[m.rail,.48],[m.paint,.79],[m.glass,.59]]){
    const before=mat.onBeforeCompile.bind(mat)
    const key=mat.customProgramCacheKey()
    mat.onBeforeCompile=(shader,r)=>{
      before(shader,r)
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a='+alpha.toFixed(2)+';')
    }
    mat.customProgramCacheKey=()=>key+'reflect'+alpha
  }
}
export class Effects{
  constructor(renderer,camera){
    this.renderer=renderer
    this.cam=camera
    this.scene=new T.Scene()
    this.ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
    const target=(depth=false)=>new T.WebGLRenderTarget(1,1,{
      type:T.HalfFloatType,depthBuffer:depth,depthTexture:depth?new T.DepthTexture(1,1,T.UnsignedIntType):null,
      samples:depth?Math.min(2,renderer.capabilities.maxSamples):0
    })
    this.source=target(true)
    this.a=target();this.b=target()
    const shader=(fragmentShader,un)=>new T.ShaderMaterial({
      vertexShader:vert,fragmentShader,depthTest:false,depthWrite:false,
      uniforms:Object.fromEntries(Object.entries(un).map(([k,value])=>[k,{value}]))
    })
    this.final=shader(combine,{colorTex:this.source.texture,depthTex:this.source.depthTexture,bloom:this.b.texture,
      nearClip:camera.near,farClip:camera.far,project:camera.projectionMatrix,invProj:camera.projectionMatrixInverse,pixel:new T.Vector2()})
    this.blur=shader(blur,{source:null,stepUV:new T.Vector2(),bright:true})
    this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.blur)
    this.quad.frustumCulled=false
    this.scene.add(this.quad)
  }
  render(scene){
    const r=this.renderer,w=r.domElement.width,h=r.domElement.height
    const bw=Math.ceil(w/4),bh=Math.ceil(h/4)
    this.source.setSize(w,h)
    this.a.setSize(bw,bh);this.b.setSize(bw,bh)
    r.setRenderTarget(this.source)
    r.render(scene,this.cam)
    this.quad.material=this.blur
    const u=this.blur.uniforms
    for(let j=0;j<4;j++){
      u.source.value=j===0?this.source.texture:j%2?this.a.texture:this.b.texture
      u.bright.value=j===0
      const spread=j>1?1.9:.77
      u.stepUV.value.set(j%2?0:spread/bw,j%2?spread/bh:0)
      r.setRenderTarget(j%2?this.b:this.a)
      r.render(this.scene,this.ortho)
    }
    r.setRenderTarget(null)
    this.final.uniforms.pixel.value.set(1/w,1/h)
    this.quad.material=this.final
    r.render(this.scene,this.ortho)
  }
}
// Nubes en un volumen de densidad tridimensional con muestreo a lo largo del rayo.
export function clouds(){
  const sky=new T.Mesh(new T.SphereGeometry(470,24,14),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{time:{value:0},horizon:{value:new T.Color()},day:{value:1}},
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    varying vec3 ray;
    uniform float time,day;
    uniform vec3 horizon;
    float hsh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
    float noise(vec3 p){
      vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(mix(hsh(i),hsh(i+vec3(1,0,0)),f.x),mix(hsh(i+vec3(0,1,0)),hsh(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(hsh(i+vec3(0,0,1)),hsh(i+vec3(1,0,1)),f.x),mix(hsh(i+vec3(0,1,1)),hsh(i+vec3(1)),f.x),f.y),f.z);
    }
    float density(vec3 p){
      float n=noise(p)*.59+noise(p*2.14)*.28+noise(p*4.5)*.13;
      return smoothstep(.445,.665,n)*smoothstep(1.,1.15,p.y)*(1.-smoothstep(1.24,1.62,p.y));
    }
    void main(){
      vec3 d=normalize(ray);
      vec3 base=mix(horizon,vec3(.039,.182,.39)*(.09+day),smoothstep(.01,.84,d.y));
      if(d.y>.012){
        vec3 drift=vec3(.0024*time+1.75,0.,.001*time);
        vec4 cloud=vec4(0.);
        float stepSize=.046/max(.075,d.y);
        float t=1./d.y;
        for(int i=0;i<14;i++){
          vec3 p=d*t+drift;
          float den=density(p);
          if(den>.015){
            float sun=1.-density(p+vec3(.095,.13,.08));
            vec3 lit=mix(vec3(.48,.54,.64),vec3(1.8,1.75,1.62),sun)*(.036+day);
            float a=(1.-exp(-den*stepSize*6.))*(1.-cloud.a);
            cloud+=vec4(lit*a,a);
          }
          if(cloud.a>.96)break;
          t+=stepSize;
        }
        base=mix(base,cloud.rgb+base*(1.-cloud.a),smoothstep(.02,.24,d.y));
      }
      gl_FragColor=vec4(base,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=200
  return sky
}
export function motes(map){
  const geo=new T.BufferGeometry(),data=new Float32Array(720*3)
  for(let i=0;i<data.length;i+=3){
    data[i]=(Math.random()-.5)*25
    data[i+1]=Math.random()*5
    data[i+2]=(Math.random()-.5)*25
  }
  geo.setAttribute('position',new T.BufferAttribute(data,3))
  const points=new T.Points(geo,new T.PointsMaterial({size:.04,transparent:true,opacity:.38,depthWrite:false,blending:T.AdditiveBlending,map,color:0xffe8ca}))
  points.frustumCulled=false
  points.tick=(camera,t)=>{
    points.position.x=Math.round(camera.position.x/25)*25
    points.position.z=Math.round(camera.position.z/25)*25
    points.position.y=camera.position.y-2.6+.23*Math.sin(t*.4)
    points.rotation.y=t*.019
  }
  return points
}
