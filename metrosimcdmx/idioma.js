import {formulario,activarMonto} from '../src/cafecito.js'
const dictionary={
  en:{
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
  document.title='Metro Ciudad de México · '+dictionary[code].eyebrow
}
buttons.forEach(b=>b.onclick=()=>{switchTo(b.lang);history.replaceState(null,'','?lang='+b.lang)})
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
