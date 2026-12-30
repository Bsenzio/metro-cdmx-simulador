import {T} from './materials.js'
import {GLTFLoader} from '../vendor/gltf.js'
export const roles=['architect','florist','man','woman','worker','dancer','officer','ceramist','photographer','electrician','runner','bookseller','cook','violinist','busdriver']
const loader=new GLTFLoader()
// Matrices de cinemática inversa horneadas por modelos/marcha.py.
// Cada fila representa todos los huesos en un instante del ciclo.
export async function attachRig(index,near,far,material){
  const response=await fetch('assets/marcha/'+index+'.rig')
  if(!response.ok)throw Error('Esqueleto '+index)
  const bytes=await response.arrayBuffer()
  const view=new DataView(bytes),bones=view.getUint16(4,true),frames=view.getUint16(6,true)
  const stride=view.getFloat32(8,true),modes=view.getUint32(12,true)
  if(view.getUint32(0)!==0x52494735||frames!==32||modes!==(index>=16?10:3)||!stride)throw Error('Ciclo inválido')
  const data=new Float32Array(modes*frames*bones*16)
  let cursor=16
  for(let start=0;start<data.length;start+=16){
    for(let row=0;row<3;row++)for(let col=0;col<4;col++,cursor+=2)
      data[start+col*4+row]=view.getInt16(cursor,true)/8192
    data[start+15]=1
  }
  for(const mesh of new Set([near,far])){
    const n=view.getUint32(cursor,true)
    if(mesh.attributes.position.count!==n)throw Error('Pesos desactualizados '+index)
    cursor+=4
    const skin=new T.InterleavedBuffer(new Uint8Array(bytes,cursor,n*8),8)
    mesh.setAttribute('skinIndex',new T.InterleavedBufferAttribute(skin,4,0,false))
    mesh.setAttribute('skinWeight',new T.InterleavedBufferAttribute(skin,4,4,true))
    cursor+=8*n
  }
  if(cursor!==bytes.byteLength)throw Error('Datos del esqueleto '+index)
  const poses=new T.DataTexture(data,bones*4,frames*modes,T.RGBAFormat,T.FloatType)
  poses.needsUpdate=true
  poses.minFilter=poses.magFilter=T.NearestFilter
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  animate(material,poses,false);animate(depth,poses,true)
  near.computeBoundingBox()
  return {near,far,material,depth,rigged:true,stride,scale:1.73/near.boundingBox.max.y}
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
    int frame=int(f),offset=motion.w>0.5?32*(1+int(motion.w+.5)):(motion.y>.0?32:0);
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
  const material=body.material
  material.roughness=.95;material.metalness=.1
  const geo=body.geometry
  geo.deleteAttribute('tangent')
  return attachRig(16+roles.indexOf(role),geo,geo,material)
}
