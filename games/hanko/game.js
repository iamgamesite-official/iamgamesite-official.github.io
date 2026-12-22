'use strict'
const names=['青葉印刷','北野製菓','みなと文具','東雲運輸']
const fake=['青菜印刷','北野制菓','みなと文貝','東雲運輪']
const goods=[['名刺','チラシ'],['焼き菓子','最中'],['鉛筆','便せん'],['宅配便','速達便']]
const danger=['全財産を譲渡する。','違約金は一億円とする。','社長の自宅を無償譲渡。']
function deck(seed){
 let i=0,s=Number(seed)>>>0
 const random=seed===null?Math.random:()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(random()*a.length)]
 return ()=>{
  i++;const bad=random()<.45,kind=bad?pick(i<=5?[1,5]:[1,3,4,5]):0
  const id=pick([0,1,2,3]),unit=pick([100,200,300,400,500]),qty=pick([1,2,3,4,5,6,7,8,9])
  const company=kind===1?fake[id]:names[id],seal=kind===4?pick(['',names[(id+1)%4]]):company
  const date=pick(['12月18日','3月22日','9月10日'])
  const total=unit*qty+(kind===3?pick([100,200]):0)
  const term=kind===5?pick(danger):pick(['返品は7日以内に限る。','代金は月末に支払う。','送料は甲の負担とする。'])
  const reason=['これは正しい',company+' → '+names[id],null,unit+'円×'+qty+'なのに、'+total.toLocaleString('ja-JP')+'円',seal?seal+'の印':'社印がない',term][kind]
  return {kind,id,company,seal,date,total,unit,qty,term,item:pick(goods[id]),reason,cheap:bad&&random()<.3,angle:random()*4-2}
 }
}
const $=id=>document.getElementById(id), put=(id,v)=>$(id).textContent=v
const q=new URLSearchParams(location.search),duration=q.get('t')==='8'?8:60
const main=document.querySelector('main'),card=$('card'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
const lessons=[
 ['全部まともなら、右へスワイプして承認！',0],
 ['名刺と見比べて。１文字ちがうかも…？ 怪しかったら左へ！',1],
 ['500円×9…合計、合ってる…？',3],
 ['印はある？ 名刺と同じ会社かな…？',4],
 ['最後の一文、ちゃんと読んだ…？',5]
]
let training=false,lesson=0,done=false
try{done=localStorage.hankoPractice==='1'}catch{}
function practicePaper(){
 const kind=lessons[lesson][1],id=lesson%4,company=kind===1?fake[id]:names[id]
 return {kind,id,company,seal:kind===4?names[0]:company,date:'12月18日',unit:500,qty:9,total:kind===3?4600:4500,
 item:goods[id][0],term:kind===5?danger[0]:'送料は甲の負担とする。',angle:-1}
}
let phase='loading',remaining,wait,next,doc,score,combo,peak,attempts,errors,last,drag,best=0,paused=false
try{best=Number(localStorage.hankoBest)||0}catch{}
function layout(){
 if(document.hidden)resetDrag();if(!CSS.supports('height:100dvh'))document.body.style.height=innerHeight+'px'
 $('rotate').hidden=!(innerHeight<500&&innerWidth>innerHeight&&innerWidth<900)
 const wasPaused=paused;paused=!$('volume').hidden||document.hidden||!$('rotate').hidden
 if(wasPaused!==paused){syncMusic();if(slide)paused?slide.pause():slide.play()}
 if(wasPaused!==paused||last===undefined)last=performance.now()
 if($('play').hidden)return
 const w=main.clientWidth,h=main.clientHeight,pc=innerWidth>=900
 const k=pc?Math.min(w/1000,h/800,1.22):w/375
 const mix=Math.max(0,Math.min(1,(h/k-553)/259))
 const step=(a,b)=>a+(b-a)*mix
 function place(id,x,y,width,height){
  const px=n=>n*k+'px'
  Object.assign($(id).style,{left:px(x),top:px(y),width:px(width),height:height?px(height):'auto',bottom:'auto'})
 }
 let height,watch
 if(pc){
  let x=w/k/2-640,y=h/k/2-400
  card.style.setProperty('--side',400*k*.07+'px')
  place('card',x+448,y+106,400,height=566)
  place('watch',x+236,y+120,watch=172)
  place('cards',x+214,y+352,242)
  place('tray',x+876,y+108,186)
  place('score',x+998,y+280,78)
  place('mute',x+1076,y+566,46/k)
  $('play').style.fontSize=17*k+'px'
 }else{
  card.style.removeProperty('--side')
  const H=h/k,top=step(121,160),bottom=step(88,126)
  height=H-top-bottom
  place('card',step(12,17),top,step(351,341),height)
  place('watch',2,0,watch=step(84,106))
  place('cards',step(92,107),step(7,14),192)
  place('tray',307,-39,95)
  place('score',293,step(14,60),78)
  place('mute',187.5-23/k,H-bottom/2-23/k,46/k)
  $('play').style.fontSize=Math.min(17,16*k)+'px'
 }
 for(const id of ['left','right']){
  const right=id==='right'
  place(id,pc?w/k/2+(right?228:-358):(right?239:6),pc?h/k/2+180:step(121,160)+height+13,130)
 }
 card.style.setProperty('--seal',Math.min(63,height*.163)*k+'px')
 card.style.setProperty('--pad',Math.min(34,height*.066)*k+'px')
 $('watch').style.setProperty('--seconds',watch*k*.16+'px')
 $('terms').classList.toggle('wide',height>370)
}
onresize=layout
document.onvisibilitychange=layout
function show(id){
 for(const name of ['title','play','result','loading'])$(name).hidden=name!==id
 $('mute').hidden=!['title','play'].includes(id)
 $('mute').removeAttribute('style')
 layout()
}
let audio,fx,machineNode
function volume(id){
 try{return Math.min(1,Math.max(0,Number(localStorage.getItem('hanko-'+id)??1)))}catch{return 1}
}
let effects=volume('effects'),bgm=volume('bgm')
const machine=new Audio('assets/shred.wav')
const music=new Audio('assets/night-jazz.mp3')
music.loop=true
let musicLive=false,fastMusic=false,level,fadeTimer
function setTempo(speed){ fastMusic=speed>1
 try{
  music.preservesPitch=true
  music.webkitPreservesPitch=true
  music.playbackRate=speed
 }catch{}
}
function syncMusic(){
 if(!musicLive||paused||!bgm){music.pause();return}
 if(music.paused)music.play().catch(()=>{})
}
function startMusic(){
 clearTimeout(fadeTimer)
 music.pause()
 try{
  music.currentTime=0
  if(!level&&audio&&location.protocol!=='file:'){
   const gain=audio.createGain()
   audio.createMediaElementSource(music).connect(gain).connect(audio.destination)
   level=gain.gain
  }
 }catch{}
 setTempo(1)
 if(level){
  const t=audio.currentTime
  level.cancelScheduledValues(t);level.setValueAtTime(0,t);level.linearRampToValueAtTime(.37*bgm,t+.65)
 }else{try{music.volume=.37*bgm}catch{}}
 musicLive=true
 syncMusic()
}
function endMusic(){
 musicLive=false
 if(level){
  const t=audio.currentTime
  level.cancelScheduledValues(t);level.setValueAtTime(level.value,t);level.linearRampToValueAtTime(0,t+.55)
  fadeTimer=setTimeout(()=>music.pause(),570)
 }else{
  const start=performance.now()
  function fade(){
   const u=Math.min(1,(performance.now()-start)/550)
   try{music.volume=.37*bgm*(1-u)}catch{}
   if(u<1)fadeTimer=setTimeout(fade,20)
   else music.pause()
  }
  fade()
 }
}

function sound(type){
 if(!effects||!audio)return
 const t=audio.currentTime,r=.94+Math.random()*.12
 if(type==='shred'){
  machine.currentTime=0;machine.playbackRate=r;machine.volume=.65*r*(machineNode?1:effects)
  machine.play().catch(()=>{});setTimeout(()=>machine.pause(),300);return
 }
 function play(freq,end,len,volume,noise=false){
  const gain=audio.createGain(),src=noise?audio.createBufferSource():audio.createOscillator()
  if(noise){
   const b=audio.createBuffer(1,Math.floor(audio.sampleRate*len),audio.sampleRate),data=b.getChannelData(0)
   for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
   src.buffer=b
  }else{src.frequency.value=freq*r;src.frequency.exponentialRampToValueAtTime(end*r,t+len)}
  gain.gain.setValueAtTime(volume*r,t);gain.gain.exponentialRampToValueAtTime(.0001,t+len)
  src.connect(gain).connect(fx);src.start();src.stop(t+len)
 }
 if(type==='good'){
  const f=[660,740,831,988,1109][Math.min(4,combo-1)]
  play(f,f,.32,.115);play(f*2.01,f*2,.16,.035);return
 }
 if(type==='bad'){
  for(const f of [105,112,212,315])play(f,f*.61,.26,.16)
  return
 }
 if(type==='bell'){for(const f of [810,1628,2450,3750])play(f,f,1.65,.09);return}
 if(type==='stamp')play(195,45,.16,.55)
 if(type==='pen')play(1850,560,.12,.038)
 play(0,0,type==='tick'?.025:.25,type==='tick'?.11:.055,true)
}
function toggleMemo(){
 resetDrag()
 $('volume').hidden=!$('volume').hidden
 $('mute').setAttribute('aria-expanded',!$('volume').hidden)
 layout()
}
$('mute').onclick=toggleMemo
document.addEventListener('pointerdown',e=>{
 if(e.target.closest('#volume,#mute'))return
 if(!$('volume').hidden)toggleMemo()
 else if(phase==='guide'&&!paused)closeGuide()
},true)
for(const id of ['effects','bgm']){
 const input=$(id)
 input.value=(id==='effects'?effects:bgm)*100
 input.oninput=()=>{
  const v=input.value/100
  try{localStorage.setItem('hanko-'+id,v)}catch{}
  if(id==='effects'){
   effects=v
   if(fx)fx.gain.value=v
   machine.muted=!v
   if(!machineNode)machine.volume=.65*v
  }else{
   bgm=v
   if(level){level.cancelScheduledValues(audio.currentTime);level.value=.37*v}
   else music.volume=.37*v
   syncMusic()
  }
 }
}
function tally(){
 put('count',score);$('count').style.fontSize=score>=100?'1.25em':''
 const strokes=['M3 5H27','M15 5V27','M15 15H26','M7 13V27','M1 27H29']
 $('combo').innerHTML=combo>10?'正正'+combo:[0,5].filter(n=>combo>n).map(n=>'<svg viewBox="0 0 30 31" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="'+strokes.slice(0,combo-n).join(' ')+'"/></svg>').join('')
 $('combo').style.fontSize=combo>10?'.8em':''
 $('combo').setAttribute('aria-label','連続'+combo+'枚')
}
function deal(){
 $('seal').style.borderColor=''
 doc=training?practicePaper():next()
 put('hint',training?'練習 '+(lesson+1)+'/5　'+lessons[lesson][0]:'')
 $('hint').className=''
 $('cards').children[1].classList.toggle('glow',training&&lesson===1)
 for(const id of ['item','company','date'])put(id,doc[id])
 put('price',doc.unit+'円 × '+doc.qty+' ＝ '+doc.total.toLocaleString('ja-JP')+'円')
 put('term','※'+doc.term)
 put('seal',doc.seal.slice(0,-2)+'\n'+doc.seal.slice(-2)+'\n之印')
 $('seal').style.visibility=doc.seal?'visible':'hidden'
 card.style.backgroundImage='url(assets/paper-'+(doc.cheap?'cheap':'good')+'.jpg)'
 card.style.setProperty('--angle',doc.angle+'deg')
 if(q.has('seed'))card.dataset.answer=doc.kind?'shred':'stamp'
 document.querySelector('.error')?.classList.remove('error')
 put('why','');$('loss').hidden=true
 put('mark','印');$('mark').className=''
 sound('paper')
}
function clock(extra=0){
 const seconds=Math.ceil(remaining)
 if(+$('time').textContent!==seconds&&seconds<=10&&seconds)sound('tick')
 put('time',seconds)
 const fraction=(remaining+extra)/duration
 document.querySelector('#watch circle[stroke-width="166"]').setAttribute('stroke-dasharray',521.5*fraction+' 1043')
 $('hand').setAttribute('transform','rotate('+fraction*360+')')
 $('watch').classList.toggle('urgent',seconds<=10&&phase!=='ready')
}
function begin(force=false){
 if(!['title','result'].includes(phase)||paused)return
 try{audio??=new AudioContext();audio.resume()
  if(!fx){
   fx=audio.createGain();fx.gain.value=effects;fx.connect(audio.destination)
   if(location.protocol!=='file:'){machineNode=audio.createMediaElementSource(machine);machineNode.connect(fx)}
  }}catch{}
 training=force||phase==='title'&&(q.get('tutorial')==='1'||(!done&&q.get('tutorial')!=='0'))
 lesson=0
 if(phase==='title'){
  put('start','社長');$('start').className='ink'
  $('title').querySelector('article').animate([{},{transform:'perspective(600px) rotateY(-90deg)'}],{duration:340,delay:150,fill:'forwards'})
 }
 sound('stamp')
 startMusic()
 phase='intro';wait=.5;last=performance.now()
 next=deck(q.get('seed'));remaining=duration;score=attempts=combo=peak=0;errors=[]
 tally()
}
$('start').onclick=$('retry').onclick=()=>begin()
$('practice').onclick=()=>begin(true)
function finish(){
 endMusic();phase='result';resetDrag();show('result');sound('bell')
 best=Math.max(best,score)
 try{localStorage.hankoBest=best}catch{}
 put('rank',['見習い社長','新任社長','やり手社長','鉄壁の社長','罠を見抜く者'][Math.min(4,Math.floor(score/10))])
 put('total',score);put('rate',Math.round(score*100/(attempts||1))+'%')
 put('peak',peak+'枚');put('best',best+'枚')
 put('signed',new Date().toLocaleDateString('ja-JP',{month:'long',day:'numeric'})+ '\n1分ハンコ株式会社')
 put('list',errors.map(e=>'× '+e).join('\n')||'見のがしなし')
 $('share').href='https://twitter.com/intent/tweet?text='+encodeURIComponent('1分ハンコで'+score+'枚！ 称号は「'+$('rank').textContent+'」 #1分ハンコ')
}

let slide
function sendPaper(action,dx){
 const right=action==='stamp'
 if(right){put('mark','社長');$('mark').className='ink'}
 sound(action);sound('good')
 phase='moving';wait=.42
 slide=card.animate([
  {translate:dx+'px'},
  {translate:dx+'px',offset:right?.32:.04},
  {translate:(right?120:-120)+'vw'}
 ],{duration:420,easing:'ease-in',fill:'forwards'})
}
function answer(action,dx=0){
 if(paused||phase!=='active'||drag)return
 advance(performance.now())
 if(phase!=='active')return
 if(!training)attempts++
 if((action==='shred')===!!doc.kind){
  if(!training){score++;peak=Math.max(peak,++combo)}
  else combo++
  sendPaper(action,dx)
 }else{
  phase='wrong';wait=1.5;combo=0
  sound('pen');sound('bad')
  if(!reduced.matches)document.body.animate([0,-4,4,-3,3,-1,0].map(x=>({translate:x+'px'})),300)
  if(training){$('hint').className='again';return}
  remaining=Math.max(0,remaining-3)
  $('loss').hidden=false
  const field=$(['card','company','date','price','seal','term'][doc.kind])
  if(!doc.seal){field.style.visibility='visible';put('seal','');field.style.borderColor='transparent'}
  field.classList.add('error')
  const row=doc.kind?field.closest('footer')||field.parentElement:card.querySelector('header')
  if(doc.kind===4)row.before($('why'))
  else row.after($('why'))
  put('why',['これは正しい',names[doc.id]+'！',null,'計算違い！',doc.seal?'別会社！':'印がない！','危険！'][doc.kind])
  if(doc.kind&&errors.length<3)errors.push(doc.reason)
  clock(Math.min(3,duration-remaining))
 }
 if(!training)tally()
}
function advance(now){
 if(paused||now<last)return
 const dt=(now-last)/1000;last=now;wait-=dt
 if(phase==='intro'&&wait<=0){
  if(training){
   phase='guide';show('play');deal();clock()
   $('guide').hidden=false
   $('play').classList.add('guiding')
   return
  }
  phase='ready';show('play');deal();clock();wait=3;card.classList.add('ready')
 }
 if(phase==='fade'&&wait<=0){
  $('guide').hidden=true
  $('play').classList.remove('guiding','fading')
  phase='active';return
 }
 if(phase==='ready'){
  if(wait>0){card.dataset.ready=Math.ceil(wait);return}
  put('hint','');card.classList.remove('ready');phase='active';if(remaining<=10)setTempo(1.1);return
 }
 if(!['moving','wrong','active'].includes(phase))return
 if(phase==='moving'&&wait<=0){slide.cancel();slide=null}
 if(training){
  if(phase==='active'||wait>0)return
  if(phase==='moving'&&++lesson===lessons.length){
   training=false;done=true;combo=0
   try{localStorage.hankoPractice='1'}catch{}
   phase='ready';deal();card.classList.add('ready');card.dataset.ready=3;wait=3
   put('hint','準備OK！本番いくよ');return
  }
  phase='active';deal();return
 }
 remaining=Math.max(0,remaining-dt)
 if(remaining<=10&&!fastMusic)setTempo(1.1)
 clock(phase==='wrong'?Math.max(0,wait-1.2)*10:0)

 if(!remaining&&(phase==='active'||wait<=0)){finish();return}
 if(phase!=='active'&&wait<=0){
  $('seal').style.borderColor=''
  phase='active';deal()
 }
}
function frame(t){advance(t);requestAnimationFrame(frame)}
function closeGuide(){
 phase='fade';wait=.3;last=performance.now()
 $('play').classList.add('fading')
}
onkeydown=e=>{
 if(phase==='guide'&&!paused&&['Enter',' ','ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault()
  if(!e.repeat)closeGuide()
  return
 }
 if(paused)return
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault()
 if(!e.repeat)answer(e.key==='ArrowLeft'?'shred':'stamp')
}
function resetDrag(){
 drag=null
 card.style.translate=card.style.rotate=card.style.filter=''
 $('left').className=$('right').className='direction'
}
{
 const el=card
 el.onpointerdown=e=>{
  if(drag||paused||phase!=='active')return
  drag={x:e.clientX,y:e.clientY,id:e.pointerId}
  el.setPointerCapture(e.pointerId)
 }
 el.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.x
  el.style.translate=dx+'px '+(e.clientY-drag.y)+'px'
  el.style.rotate=dx/16+'deg'
  el.style.filter='drop-shadow(0 8px 8px rgba(0,0,0,'+Math.min(.7,Math.abs(dx)/150)+'))'
  $('left').classList.toggle('pull',dx<0)
  $('right').classList.toggle('pull',dx>0)
 }
 el.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  resetDrag()
  if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy))answer(dx>0?'stamp':'shred',dx)
  else el.animate([{translate:dx+'px '+dy+'px'},{}],135)
 }
 el.onpointercancel=resetDrag
}
const preload=['paper-good.jpg','paper-cheap.jpg','desk-phone.jpg','desk-pc.jpg'].map(file=>{
 const img=new Image();img.src='assets/'+file;return img
})
layout()
Promise.all([...Array.from(document.fonts,f=>f.load()),...[...document.images,...preload].map(img=>img.decode())]).then(()=>{
 $('record').hidden=!best;put('old',best+'枚');phase='title';show('title');requestAnimationFrame(frame)
}).catch(()=>put('loading','素材を読み込めませんでした。'))
