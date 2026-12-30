import {clamp} from './model.js'
import {stock,newsAt,cries,chatter} from './tv.js'
// Sonidos sintetizados a partir de la velocidad y las maniobras.
export class AudioTrain{
  constructor(){this.enabled=true;this.active=false;this.joint=0;this.atmosphere=true;this.paUntil=0;this.nextTalk=0}
  // El usuario puede elegir un aviso sonoro y locuciones propias, sin subir archivos.
  normalized(name){return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')}
  async addSounds(files){
    this.recordings??=new Map()
    if(!this.ctx){this.start();this.active=false;this.volume()}
    let count=0
    for(const file of files){
      try{
        const key=this.normalized(file.name.replace(/\.[^.]+$/,''))
        this.recordings.set(key,await this.ctx.decodeAudioData(await file.arrayBuffer()))
        count++
      }catch{continue}
    }
    return count
  }
  async setVendor(file){
    if(!this.ctx){this.start();this.active=false;this.volume()}
    const data=await this.ctx.decodeAudioData(await file.arrayBuffer())
    // Guardar sólo los primeros ocho segundos en memoria de la sesión.
    const seconds=Math.min(8,data.duration)
    const clip=this.ctx.createBuffer(Math.min(2,data.numberOfChannels),Math.floor(seconds*data.sampleRate),data.sampleRate)
    for(let c=0;c<clip.numberOfChannels;c++)clip.copyToChannel(data.getChannelData(c).subarray(0,clip.length),c)
    this.clip=clip;this.clipName=file.name
  }
  speaker(level){
    if(!this.clip||!this.ctx||!this.enabled)return
    this.stopSpeech()
    const c=this.ctx,t=c.currentTime,d=this.clip.duration
    const src=c.createBufferSource(),g=c.createGain(),filter=c.createBiquadFilter()
    src.buffer=this.clip
    filter.type='highpass';filter.frequency.value=178
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(level,t+Math.min(.15,d*.3))
    g.gain.setValueAtTime(level,t+d*.72)
    g.gain.linearRampToValueAtTime(0,t+d)
    this.sources.add(src);src.connect(filter);filter.connect(g);g.connect(this.main)
    src.onended=()=>{this.sources.delete(src);src.disconnect();filter.disconnect();g.disconnect()}
    src.start();this.nextTalk=performance.now()+d*1000+4000
  }
  stopSpeech(){
    clearTimeout(this.pending)
    if(this.talking)window.speechSynthesis?.cancel()
    this.talking=false
    for(const one of this.sources||[])try{one.stop()}catch{}
    this.sources=new Set()
  }
  playPA(buffer){
    const source=this.ctx.createBufferSource()
    this.sources.add(source);source.buffer=buffer
    source.connect(this.main);source.onended=()=>this.sources.delete(source);source.start()
  }
  announce(s){
    this.stopSpeech()
    this.paUntil=performance.now()+9500
    const st=s.current,terminal=s.last
    const custom=this.recordings?.get('aviso')
    if(custom)this.playPA(custom)
    else{
      // Pulso original de megafonía, dos golpes con resonancia metálica.
      for(const d of [0,.255]){
        this.fx(776,680,.113,d)
        this.fx(1561,329,.029,d)
        this.fx(2530,94,.021,d,true)
      }
    }
    this.pending=setTimeout(()=>{
      if(!this.active||!this.enabled)return
      const wav=this.recordings?.get(this.normalized(st.n))||this.recordings?.get(this.normalized(st.n.split('/')[0]))
      if(wav){this.playPA(wav);return}
      if(!window.speechSynthesis)return
      const msg=new SpeechSynthesisUtterance('Próxima estación. '+st.n.replace('/',' ') + (terminal?'. Terminal.':st.links.length?'. Correspondencia con línea '+st.links.join(' y '):''))
      const voices=speechSynthesis.getVoices().filter(v=>/^es/i.test(v.lang))
      const score=v=>(/es[-_]MX/i.test(v.lang)?4:0)+(/Sabina|Dalia|Paulina|Marisol|Mónica|Elvira|Paloma|Mia|Mía|Elena|female|Fernanda|Luisa|Renata|Lucía/i.test(v.name)?7:0)-(/Jorge|Raúl|Pablo|Diego|Carlos|Alvaro|Alfonso|Javier|Andrés/i.test(v.name)?9:0)
      const voice=voices.sort((a,b)=>score(b)-score(a))[0]
      if(voice)msg.voice=voice
      msg.lang=voice?.lang||'es-MX';msg.volume=.82;msg.rate=.94
      this.talking=true;msg.onend=msg.onerror=()=>this.talking=false
      speechSynthesis.speak(msg)
    },custom?1000*custom.duration+90:788)
  }
  tip(){
    if(!this.enabled||!window.AudioContext)return
    const ctx=this.ctx||new AudioContext()
    ctx.resume().catch(()=>{})
    // Tres golpes de monedas en una alcancía.
    for(const [i,f] of [1720,1427,2115].entries()){
      const t=ctx.currentTime+[0,.084,.224][i]
      for(const s of [1,1.426,2.32]){
        const osc=ctx.createOscillator(),gain=ctx.createGain()
        osc.frequency.setValueAtTime(f*s,t);osc.frequency.exponentialRampToValueAtTime(f*s*.956,t+.115)
        gain.gain.setValueAtTime(.034/s,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.26)
        osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.28)
      }
    }
    if(ctx!==this.ctx)setTimeout(()=>ctx.close(),1050)
  }
  start(){
    window.speechSynthesis?.getVoices()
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
    if(!sound)this.stopSpeech()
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
    if(evt==='depart')this.announce(s)
  }
  voices(s,view,car){
    if(!this.atmosphere)return
    const now=performance.now()
    if(this.lastService!==s){
      this.lastService=s;this.nextTalk=now+3700;this.lastCry=-1;this.paUntil=0
    }
    const onboard=view===4||view===5
    const platform=[1,6,7,8].includes(view)
    const cab=view===0
    const selling=s.vendor?.at===s.i&&s.phase==='exchange'
    if(selling&&s.elapsed>=s.vendor.time+1.72&&this.lastCry!==s.i&&this.clip&&now>=this.paUntil){
      this.lastCry=s.i
      this.speaker(onboard&&car===s.vendor.car?.72:platform?.48:cab?.19:.27)
      return
    }
    if(!window.speechSynthesis||this.talking||this.paUntil>now||speechSynthesis.speaking||speechSynthesis.pending||this.sources?.size)return
    let lines=[]
    if(selling&&this.lastCry!==s.i){
      if(s.elapsed<s.vendor.time+1.72||this.clip)return
      this.lastCry=s.i
      lines=[cries[(s.current.index+Math.floor(s.i/4))%4]]
    }else if(s.phase==='exchange'&&this.lastCry!==s.i&&s.line.id==='2'&&(onboard||platform)){
      this.lastCry=s.i
      lines=[cries[s.current.index%4]]
    }else if(now>=this.nextTalk){
      if(onboard||cab){
        lines=stock(s.line.id)!=='clásico'&&(cab||Math.floor(s.elapsed/16)%2===0)?
          ['Estas son las noticias. En vivo desde el andén. '+newsAt(s).slice(0,2).join('. ')]:onboard?chatter[(s.i+Math.floor(s.elapsed/16))%chatter.length]:[]
      }
    }
    if(!lines.length)return
    this.nextTalk=now+27500
    const voices=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('es')).sort((a,b)=>Number(/MX/i.test(b.lang))-Number(/MX/i.test(a.lang)))
    this.talking=true
    lines.forEach((line,j)=>{
      const msg=new SpeechSynthesisUtterance(line)
      msg.lang='es-MX';msg.volume=cab?.33:.49;msg.pitch=j?1.11:.93;msg.rate=j?1.02:1.06
      const anchor=voices.find(v=>/Raúl|Pablo|Jorge|Diego|Carlos|Alvaro|Alfonso|Javier|Andrés|Rafael|Damián/i.test(v.name))
      if(voices.length)msg.voice=line.startsWith('Estas son')&&anchor?anchor:voices[(j+1)%voices.length]
      if(j===lines.length-1)msg.onend=msg.onerror=()=>this.talking=false
      speechSynthesis.speak(msg)
    })
  }
  update(s,view,car){
    if(!this.ctx||!this.enabled||!this.active)return
    this.voices(s,view,car)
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
