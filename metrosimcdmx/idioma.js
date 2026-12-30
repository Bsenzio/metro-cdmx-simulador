import {formulario,activarMonto} from '../src/cafecito.js'
const dictionary={
  en:{
    jump:'Arcade cabinet',blog:'Bruno’s blog ↗',arcade:'ARCADE CONCEPT',operator:'Take the controls of the Mexico City Metro',
    open3:'Rotate in 3D',only:'Cabinet',panel:'Controls',parts:'Exploded',photo:'Photo',
    greet:'Step right up! You’re next in line.',loading:'Getting the cab ready…',drag:'Drag to turn the cabinet or use the arrow keys.',
    exploded:'1 Base · 2 Seat · 3 Cabinet · 4 Console · 5 Displays · 6 Marquee',oops:'3D view unavailable. Give it another try.',
    arcText:'Ajolín, the Line 2 axolotl, is pulling into Bellas Artes. Your turn! Take the levers, check the platform on both side screens and brake right on the mark.',
    width:'Width',depth:'Depth',height:'Height',call:'Can you picture this cabinet at your venue or next event?',talk:'Talk to SenzioTek.',email:'Email',
    eyebrow:'TRAIN DRIVING SIMULATOR',title:'All aboard,<br> Mexico City!',intro:'Open the doors at Cuatro Caminos. Take the train to Tasqueña and hit the stopping mark at every station.',
    play:'Play online',download:'Download for Windows',details:'Desktop and mobile · Game in Spanish',
    ride:'THE ROUTE',next:'Next stop,<br>Bellas Artes',route:'Choose from 12 lines and 195 stops, counting transfer stations on each line. Switch between nine views, dispatch twelve trains from Control Central or discover the history of each station.',
    atlas:'Explore the station atlas ↗',riders:'Rush hour · Walking, boarding and holding on',
    trailer:'Trailer · Mi Metrito, Ciudad Mex',short:'Vertical cut',keys:'CONTROLS',lesson:'Your first trip',
    instructions:'Select Automática to ride along. In Cabina mode, use E to open and close doors. Press Q at the green signal. W adds power, S brakes and N selects neutral. Switch views with C. On mobile, use the on-screen buttons.',
    zip:'For Windows x64, extract the entire ZIP and run MetroCDMX.exe. The app is unsigned.',
    coffee:'Buy me a coffee',tip:'Support with PayPal · MXN',footer:'Support the game with PayPal ↗',close:'Close'
  },
  ja:{
    jump:'アーケード筐体',blog:'ブルーノのブログ ↗',arcade:'アーケード筐体の構想',operator:'あなたもメキシコシティの地下鉄運転士に！',
    open3:'3Dで回してみる',only:'筐体',panel:'運転台',parts:'分解図',photo:'写真',
    greet:'さあ、次はあなたの番です！',loading:'運転台を準備中…',drag:'ドラッグまたは矢印キーで回転できます。',
    exploded:'1 台座 · 2 座席 · 3 本体 · 4 運転台 · 5 モニター · 6 行先表示板',oops:'3D表示を開けませんでした。もう一度お試しください。',
    arcText:'2号線のウーパールーパー、アホリンがまもなくベジャス・アルテス駅に到着します。次はあなたの番。レバーを握り、左右の画面でホームを確認して、停止位置にぴったり止めてみよう。',
    width:'幅',depth:'奥行き',height:'高さ',call:'お店やイベントにこんな筐体はいかがですか？',talk:'SenzioTek までお気軽にご相談ください。',email:'メール',
    eyebrow:'地下鉄運転シミュレーター',title:'メキシコシティの<br>地下鉄を運転しよう！',intro:'クアトロ・カミーノス駅でドアを開けて、タスケーニャ駅へ出発。各駅の停止位置にぴったり止めてみよう。',
    play:'ブラウザで遊ぶ',download:'Windows版をダウンロード',details:'PC・スマートフォン用。ゲーム内はスペイン語です。',
    ride:'路線案内',next:'次は、<br>ベジャス・アルテス',route:'全12路線、乗換駅を路線ごとに数えて195駅。9種類の視点で運転したり、指令室で12本の列車を管理したり、各駅の歴史を読んだりできます。',
    atlas:'ホーム図鑑を見る ↗',riders:'ラッシュアワー · 歩行、乗車、手すりやつり革の動き',
    trailer:'予告編 · Mi Metrito, Ciudad Mex',short:'縦型ショート動画',keys:'操作方法',lesson:'初めての乗務',
    instructions:'乗客として楽しむなら「Automática」を選択。「Cabina」ではEでドアを開閉し、信号が青になったらQで出発確認。Wで加速、Sでブレーキ、Nでニュートラル。Cで視点を切り替えます。スマートフォンでは画面のボタンを使います。',
    zip:'Windows x64版はZIPファイルをすべて展開し、MetroCDMX.exeを起動してください。アプリにデジタル署名はありません。',
    coffee:'コーヒーで応援',tip:'PayPalで応援する · MXN',footer:'PayPalでゲームを応援する ↗',close:'閉じる'
  }
}
const els=[...document.querySelectorAll('[data-i]')]
dictionary.es=Object.fromEntries(els.map(el=>[el.dataset.i,el.innerHTML]))
const buttons=document.querySelectorAll('nav button')
function switchTo(code){
  if(!['ja','en','es'].includes(code))code='es'
  document.documentElement.lang=code
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.lang===code)))
  els.forEach(el=>el.innerHTML=dictionary[code][el.dataset.i])
  document.querySelector('.close').setAttribute('aria-label',dictionary[code].close||'Cerrar')
  document.querySelector('.modelo canvas')?.setAttribute('aria-label',dictionary[code].drag)
  document.title='Metro Ciudad de México · '+dictionary[code].eyebrow
}
buttons.forEach(b=>b.onclick=()=>{switchTo(b.lang);history.replaceState(null,'','?lang='+b.lang+location.hash)})
switchTo(new URLSearchParams(location.search).get('lang')||navigator.language.slice(0,2))

const caja=document.querySelector('#caja')
const area=document.querySelector('#apoyo')
const boton=document.querySelector('#cafecito')
function abrirCafe(event){
  if(caja.open)return
  area.innerHTML=formulario(document.documentElement.lang)
  activarMonto(area.querySelector('form'))
  caja.showModal()
  if(event&&navigator.userActivation?.isActive){
    import('../src/audio.js').then(({AudioTrain})=>new AudioTrain().tip()).catch(()=>{})
  }
}
boton.onclick=abrirCafe
document.querySelector('.support').onclick=abrirCafe
document.querySelector('.close').onclick=()=>caja.close()
caja.addEventListener('click',e=>{
  if(e.target!==caja)return
  const r=caja.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)caja.close()
})
function enlace(){
  if(location.hash==='#cafecito')abrirCafe()
  else if(caja.open)caja.close()
}
caja.addEventListener('close',()=>{
  if(location.hash==='#cafecito')history.replaceState(null,'',location.pathname+location.search)
  if(window.parent!==window&&document.referrer){
    try{if(parent.location.origin===location.origin&&parent.location.hash==='#cafecito')parent.history.replaceState(null,'',parent.location.pathname+parent.location.search)}catch{}
  }
})
window.addEventListener('hashchange',enlace)
enlace()

// La lámina se ve de inmediato. El modelo se descarga al pedirlo.
const poster=document.querySelector('.cabina')
const escenario=poster.parentNode
const modos=document.querySelector('.vistas')
const ver=document.querySelector('.ver3d')
const volver=document.querySelector('.foto')
let visor
function mensaje(i){
  document.querySelectorAll('.maquina figcaption span').forEach((p,n)=>p.hidden=n!==i)
}
function elige(n){
  modos.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.v===n)))
  visor.cambiar(n)
  mensaje(n===3?3:2)
}
modos.querySelectorAll('button').forEach(b=>b.onclick=()=>elige(+b.dataset.v))
function mostrarFoto(error=false){
  if(visor){visor.pausar();visor.canvas.hidden=true}
  poster.hidden=ver.hidden=ver.disabled=false
  modos.hidden=volver.hidden=true
  mensaje(error?4:0)
}
ver.onclick=async()=>{
  ver.disabled=true
  mensaje(1)
  try{
    if(!visor){
      const {abrir}=await import('./visor.js?v=405')
      visor=await abrir(escenario,()=>{visor=null;mostrarFoto(true)})
    }
    visor.canvas.setAttribute('aria-label',document.querySelector('[data-i="drag"]').textContent)
    ver.hidden=poster.hidden=true
    visor.canvas.hidden=modos.hidden=volver.hidden=false
    elige(0)
    visor.canvas.focus({preventScroll:true})
  }catch(err){console.warn(err);mostrarFoto(true)}
}
volver.onclick=()=>{mostrarFoto();ver.focus({preventScroll:true})}
const operador=document.querySelector('#operador')
function saltoOperador(){
  operador.scrollIntoView({block:'start'})
}
function desdePortada(){
  if(location.hash==='#operador')return true
  try{return window!==parent&&parent.location.hash==='#operador'}catch{return false}
}
if(desdePortada())document.fonts.ready.then(()=>requestAnimationFrame(saltoOperador))
document.querySelector('.salto').addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  try{
    if(window!==parent&&parent.location.origin===location.origin){
      e.preventDefault()
      parent.history.replaceState(null,'',parent.location.pathname+parent.location.search+'#operador')
      saltoOperador()
    }
  }catch{}
})
