import {T} from './materials.js'
import {GLTFLoader} from '../vendor/gltf.js'
export const roles=['architect','florist','man','woman','worker','dancer','officer','ceramist','photographer','electrician','runner','bookseller','cook','violinist','busdriver']
const loader=new GLTFLoader()
// Reproducir walk e idle del GLB con tiempos individuales por instancia.
// Una fila de la textura contiene todas las matrices óseas de una pose.
function animationAtlas(source,body){
  const rig=body.skeleton
  const frames=32,bones=rig.bones.length
  const data=new Float32Array(bones*16*frames*2)
  const mixer=new T.AnimationMixer(source.scene)
  for(const [id,name] of ['idle','walk'].entries()){
    const clip=source.animations.find(a=>a.name===name)
    const action=mixer.clipAction(clip)
    action.play()
    for(let k=0;k<frames;k++){
      mixer.setTime(k*clip.duration/frames)
      source.scene.updateMatrixWorld(true)
      rig.update()
      data.set(rig.boneMatrices,(id*frames+k)*bones*16)
    }
    action.stop()
  }
  const map=new T.DataTexture(data,bones*4,frames*2,T.RGBAFormat,T.FloatType)
  map.needsUpdate=true
  return map
}
const declarations=`
  attribute vec4 motion;
  attribute vec4 skinIndex;
  attribute vec4 skinWeight;
  uniform highp sampler2D poses;
  mat4 joint(float bone,int row){
    ivec2 a=ivec2(int(bone)*4,row);
    return mat4(texelFetch(poses,a,0),texelFetch(poses,a+ivec2(1,0),0),
                texelFetch(poses,a+ivec2(2,0),0),texelFetch(poses,a+ivec2(3,0),0));
  }
  mat4 poseAt(int i){
    return skinWeight.x*joint(skinIndex.x,i)+skinWeight.y*joint(skinIndex.y,i)
          +skinWeight.z*joint(skinIndex.z,i)+skinWeight.w*joint(skinIndex.w,i);
  }
  mat4 animatePose(){
    float f=fract(motion.x)*32.;
    int frame=int(f),offset=motion.y>.0?32:0;
    mat4 anim=(1.-fract(f))*poseAt(frame+offset)+fract(f)*poseAt((frame+1)%32+offset);
    if(motion.y>0.&&motion.y<.999)anim=motion.y*anim+(1.-motion.y)*poseAt(int(motion.z));
    return anim;
  }
`
function animate(material,poses,depth){
  material.onBeforeCompile=shader=>{
    shader.uniforms.poses={value:poses}
    shader.vertexShader=declarations+shader.vertexShader.replace('void main() {','void main() {\nmat4 bones=animatePose();')
      .replace('#include <begin_vertex>','vec3 transformed=(bones*vec4(position,1.)).xyz;')
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=mat3(bones)*objectNormal;')
    if(!depth){
      shader.vertexShader='varying float vTop;\n'+shader.vertexShader.replace('#include <project_vertex>','vTop=smoothstep(.84,1.08,transformed.y)*(1.-smoothstep(1.38,1.52,transformed.y));\n#include <project_vertex>')
      shader.fragmentShader='varying float vTop;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #ifdef USE_INSTANCING_COLOR
          diffuseColor.rgb*=mix(vec3(1.),vColor.rgb,.58*vTop);
        #endif`)
    }
  }
  material.customProgramCacheKey=()=>depth?'ubr-depth':'ubr-people'
}
export async function citizen(role){
  const gltf=await loader.loadAsync('assets/ubr/ped_'+role+'.glb')
  let body
  gltf.scene.traverse(o=>{if(o.isSkinnedMesh)body=o})
  if(!body)throw Error(role)
  const poses=animationAtlas(gltf,body)
  const material=body.material
  material.roughness=.95;material.metalness=.1
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  animate(material,poses,false);animate(depth,poses,true)
  const geo=body.geometry
  geo.deleteAttribute('tangent')
  geo.computeBoundingBox()
  return {near:geo,far:geo,material,depth,rigged:true,scale:1.73/geo.boundingBox.max.y}
}
