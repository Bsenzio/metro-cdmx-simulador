import {T} from './materials.js'
import {GLTFLoader} from '../vendor/gltf.js'
export const roles=['architect','florist','man','woman','worker','dancer','officer','ceramist','photographer','electrician','runner','bookseller','cook','violinist','busdriver']
const loader=new GLTFLoader()
// Reproducir walk e idle del GLB con tiempos individuales por instancia.
// Una fila de la textura contiene todas las matrices óseas de una pose.
function animationAtlas(source,body){
  const rig=body.skeleton
  const frames=32,bones=rig.bones.length
  const data=new Float32Array(bones*16*frames*3)
  const mixer=new T.AnimationMixer(source.scene)
  // Contacto de las suelas en el GLB original. El alzado del pie cambia en cada fotograma.
  const vertices=body.geometry.attributes.position,sole=[],v=new T.Vector3()
  for(let i=0;i<vertices.count;i++)if(vertices.getY(i)<.12)sole.push(i)
  const feet=rig.bones.map(b=>/Toe|Foot/.test(b.name)?1:/UpLeg/.test(b.name)?.15:/Leg/.test(b.name)?.6:0)
  const cycle=source.animations.find(a=>a.name==='walk')
  const sample=mixer.clipAction(cycle)
  sample.play()
  mixer.setTime(0)
  const rest=rig.bones.map(b=>b.quaternion.clone())
  mixer.setTime(.5*cycle.duration)
  rig.bones.forEach((b,j)=>rest[j].slerp(b.quaternion,.5))
  sample.stop()
  const at=name=>rig.bones.find(b=>b.name.endsWith(name))
  const v1=new T.Vector3(),v2=new T.Vector3(),parent=new T.Quaternion(),world=new T.Quaternion()
  function bend(joint,tip,x,y,z){
    if(!joint||!tip)return
    const dir=tip.getWorldPosition(v1).sub(joint.getWorldPosition(v2)).normalize()
    const q=new T.Quaternion().setFromUnitVectors(dir,v2.set(x,y,z).normalize())
    joint.parent.getWorldQuaternion(parent)
    joint.getWorldQuaternion(world)
    joint.quaternion.copy(parent.invert().multiply(q).multiply(world))
    joint.updateMatrixWorld(true)
  }
  for(const [id,name] of ['idle','walk','idle'].entries()){
    const clip=source.animations.find(a=>a.name===name)
    const action=mixer.clipAction(clip)
    action.play()
    for(let k=0;k<frames;k++){
      mixer.setTime(k*clip.duration/frames)
      if(id!==1)rig.bones.forEach((b,j)=>{
        if(/Arm|Shoulder|Hand/.test(b.name))b.quaternion.slerp(rest[j],.88)
        if(/Hips|Spine/.test(b.name))b.quaternion.slerp(rest[j],.68)
      })
      source.scene.updateMatrixWorld(true)
      // Sentarse con rotación de los huesos en el espacio del personaje.
      if(id===2)for(const side of ['Left','Right']){
        const d=side==='Left'?1:-1
        bend(at(side+'UpLeg'),at(side+'Leg'),d*.07,-.085,1)
        bend(at(side+'Leg'),at(side+'Foot'),-d*.06,-1,.095)
        bend(at(side+'Foot'),at(side+'ToeBase'),d*.1,-.52,1)
        bend(at(side+'Arm'),at(side+'ForeArm'),d*.21,-1,.3)
        bend(at(side+'ForeArm'),at(side+'Hand'),-d*.43,-.47,1)
      }
      rig.update()
      let ground=Infinity
      const seated=id===2?at('Hips')?.getWorldPosition(v1):null
      if(seated)ground=seated.y-.53
      else for(const i of sole){
        body.getVertexPosition(i,v)
        ground=Math.min(ground,v.y)
      }
      if(!Number.isFinite(ground))ground=0
      const start=(id*frames+k)*bones*16
      data.set(rig.boneMatrices,start)
      for(let j=0;j<bones;j++){
        const ix=start+j*16
        data[ix+13]-=ground
        if(seated){data[ix+12]-=seated.x;data[ix+14]-=seated.z}
        // Quitar la zancada de la pose de espera sin perder la animación del torso.
        if(!id&&feet[j]){
          const z=rig.bones[j].matrixWorld.elements[14]
          const side=rig.bones[j].name.includes('Left')?1:-1
          data[ix+14]-=feet[j]*(z-side*.052)*.76
          data[ix+12]+=feet[j]*side*.04
        }
      }
    }
    action.stop()
  }
  const map=new T.DataTexture(data,bones*4,frames*3,T.RGBAFormat,T.FloatType)
  map.needsUpdate=true
  map.minFilter=map.magFilter=T.NearestFilter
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
    int frame=int(f),offset=motion.w>0.5?64:(motion.y>.0?32:0);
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
