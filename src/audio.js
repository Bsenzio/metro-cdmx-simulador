import {clamp} from './model.js'
// Sonidos sintetizados a partir de la velocidad y las maniobras.
export class AudioTrain{
  constructor(){this.enabled=true;this.active=false;this.joint=0}
  start(){
    if(!window.AudioContext)return
    if(!this.ctx){
      const c=this.ctx=new AudioContext()
      this.main=c.createGain()
      this.main.connect(c.destination)
      this.main.gain.value=0
      const buffer=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
      const samples=buffer.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      this.noise=buffer
      this.run=this.source('noise',320)
      this.brakes=this.source('noise',2200)
      this.motor=this.source('triangle',48)
      this.fan=this.source('noise',112)
      this.whine=this.source('sine',390)
    }
    this.ctx.resume().catch(()=>{})
    this.active=true
    this.volume()
  }
  volume(){
    const sound=this.enabled&&this.active
    if(this.main)this.main.gain.setTargetAtTime(sound?.55:0,this.ctx.currentTime,.05)
    if(!sound&&this.talking){window.speechSynthesis?.cancel();this.talking=false}
  }
  source(type,hz){
    const c=this.ctx
    const node=type==='noise'?c.createBufferSource():c.createOscillator()
    const gain=c.createGain()
    gain.gain.value=0
    let freq=node.frequency
    if(type==='noise'){
      const filter=c.createBiquadFilter();filter.type='bandpass';filter.Q.value=.83
      freq=filter.frequency;node.buffer=this.noise;node.loop=true
      node.connect(filter);filter.connect(gain)
    }else{node.type=type;node.connect(gain)}
    freq.value=hz
    gain.connect(this.main);node.start()
    return {gain:gain.gain,freq,node}
  }
  fx(hz,ms,level,delay=0,noise=false){
    if(!this.ctx||!this.enabled)return
    const c=this.ctx,t=c.currentTime+delay
    const g=c.createGain(),n=noise?c.createBufferSource():c.createOscillator()
    if(noise){
      n.buffer=this.noise
      const filter=c.createBiquadFilter()
      filter.type='bandpass';filter.frequency.value=hz
      n.connect(filter);filter.connect(g)
    }else{n.frequency.value=hz;n.type='sine';n.connect(g)}
    g.connect(this.main);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.014)
    g.gain.exponentialRampToValueAtTime(.0001,t+ms/1000)
    n.start(t);n.stop(t+ms/1000+.02)
  }
  event(evt,s){
    if(!this.enabled)return
    if(evt==='horn'){this.fx(303,820,.21);this.fx(395,810,.14);this.fx(583,570,.093);this.fx(460,440,.16,.02,true)}
    if(evt==='lever'){this.fx(280,135,.23,0,true);this.fx(105,83,.044)}
    if(evt==='confirm')this.fx(680,288,.09)
    if(evt==='open'){this.fx(1410,1310,.22,0,true);this.fx(110,380,.3,1.65,true)}
    if(evt==='close'){
      for(let i=0;i<3;i++)this.fx(925,258,.087,i*.371)
      this.fx(1380,1600,.19,1.27,true)
    }
    if(evt==='lock'){this.fx(160,420,.52,0,true);this.fx(91,240,.2)}
    if(evt==='brake')this.fx(1540,1350,.46,0,true)
    if(evt==='depart'&&'speechSynthesis' in window){
      const msg=new SpeechSynthesisUtterance('Próxima estación, '+s.current.n.replace('/',' ') + (s.last?'. Terminal.':s.current.links.length?'. Correspondencia con línea '+s.current.links.join(' y '):''))
      msg.lang='es-MX';msg.volume=.66;msg.rate=.98
      const v=speechSynthesis.getVoices().find(v=>v.lang==='es-MX')||speechSynthesis.getVoices().find(v=>v.lang.startsWith('es'))
      if(v)msg.voice=v
      if(this.talking)speechSynthesis.cancel()
      this.talking=true;msg.onend=()=>this.talking=false
      speechSynthesis.speak(msg)
    }
  }
  update(s){
    if(!this.ctx||!this.enabled||!this.active)return
    const t=this.ctx.currentTime,k=s.speed/22
    this.motor.freq.setTargetAtTime(42+85*k,t,.1)
    this.motor.gain.setTargetAtTime(k*.086+(s.accel>.1?.044:0),t,.13)
    this.fan.gain.setTargetAtTime(.21+s.door*.18,t,.22)
    this.whine.freq.setTargetAtTime(158+459*k,t,.06)
    this.whine.gain.setTargetAtTime(k*(s.accel>.12?.024:.007),t,.1)
    this.run.freq.setTargetAtTime(205+320*k,t,.1)
    this.run.gain.setTargetAtTime(.38*k+.011,t,.1)
    this.brakes.gain.setTargetAtTime(clamp(-s.accel,0,1)*Math.min(1,k*3.2)*.076,t,.05)
    if(Math.abs(this.joint-s.x)>15){this.joint=s.x;this.fx(180,163,.37*k,0,true);this.fx(210,135,.25*k,.12,true)}
  }
}
