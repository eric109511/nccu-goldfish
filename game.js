'use strict';
(()=>{
const {Pond,types,clamp,target}=FestivalRules;
const A=FestivalArt,S=FestivalSound;
const $=id=>document.getElementById(id);
const pool=$('water'),popup=$('popup');
// Only a score travels with the link. No names, tickets, query parameters or analytics.
const online=location.protocol==='https:' && !['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const linkFor=score=>online?location.origin+location.pathname+'#challenge='+score:'';
const rival=/^#challenge=([1-9][0-9]{0,2})$/.exec(location.hash);
const rivalScore=rival?Number(rival[1]):0;
if(rivalScore)$('challenge').textContent='好友挑戰 '+rivalScore+' 分';
const get=(key,fallback)=>{try{return localStorage.getItem('goldfish.nccu.'+key)??fallback}catch{return fallback}};
const save=(key,val)=>{try{localStorage.setItem('goldfish.nccu.'+key,String(val))}catch{}};
let best=Number(get('best','0'))||0, sound=get('sound','on')==='on';
let pond,ctx,fx,mode='home',pane='',stamp=0,playing=false,showAim=false;
let input=null,priorSecond=-1,bannerEnd=-1,keyboard=new Set(),round=0,cardBlob,cardUrl;
let result,confirming=false,finishAt=0;
const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
const nameFor=s=>s>=60?'撈魚之神':s>=target?'撈魚達人':s>=15?'撈魚高手':s?'撈魚新手':'再試一次';
const second=()=>Math.ceil(pond.left);
function text(el,content){
  const str=String(content);
  if(el.textContent!==str)el.textContent=str;
}
function setSound(value,userAction=false){
  sound=value;
  $('sound').querySelector('use').setAttribute('href',sound?'#i-sound':'#i-muted');
  $('sound').setAttribute('aria-pressed',String(sound));
  $('sound').title=sound?'關閉音效':'開啟音效';
  if(userAction||!value)S.set(value);
  if(userAction){save('sound',value?'on':'off');S.cue('tap')}
}
setSound(sound);
$('sound').onclick=()=>{setSound(!sound,true);if(playing)pool.focus({preventScroll:true})};
text($('record'),best);
for(const [i,fish] of types.entries()){
  for(const key of ['legend','species']){
    const item=document.createElement('div'),icon=document.createElement('canvas');
    A.icon(icon,i);icon.setAttribute('aria-hidden','true');item.appendChild(icon);
    if(key==='species')item.append(fish.name);
    else {item.title=fish.name+' '+fish.points+' 分';item.setAttribute('aria-label',item.title)}
    const pts=document.createElement('strong');pts.textContent=fish.points+' 分';item.appendChild(pts);
    $(key).appendChild(item);
  }
}
function banner(message,seconds=1.6){
  const el=$('banner');el.hidden=false;
  text(el,message);bannerEnd=pond.time+seconds;
}
function update(){
  const p=pond,t=second(),hp=Math.ceil(p.hp);
  text($('points'),p.score);text($('time'),t);text($('percent'),hp+'%');
  const progress=rivalScore && p.score<=rivalScore
    ? '再得 '+(rivalScore+1-p.score)+' 分超越好友'
    : p.score>=target?'已解鎖模擬體驗券':'30 分解鎖模擬體驗券';
  text($('goal').lastElementChild,progress);
  const netEl=$('nets');
  if(netEl.dataset.left!==String(p.nets)){
    netEl.dataset.left=String(p.nets);
    netEl.setAttribute('aria-label','剩餘 '+p.nets+' 張紙網');
    for(let i=0;i<3;i++)netEl.children[i].classList.toggle('used',i>=p.nets);
  }
  if($('hp').parentElement.getAttribute('aria-valuenow')!==String(hp)){
    $('hp').style.transform='scaleX('+(hp/100)+')';
    $('hp').parentElement.setAttribute('aria-valuenow',String(hp));
    $('hp').closest('.durability').classList.toggle('low',hp<=25);
  }
  $('time').parentElement.classList.toggle('urgent',t<=5);
  if(p.time<0){
    const n=Math.ceil(-p.time/.6);
    if(priorSecond!==-n){priorSecond=-n;S.cue('count');text($('count'),n)}
  }else if(t!==priorSecond){
    priorSecond=t;if(t<=5&&t>0)S.cue('tick');
  }
  if(p.time>=bannerEnd)$('banner').hidden=true;
  if(!$('banner').hidden){
    // Keep the score preview and the net clear of announcements near the top.
    $('banner').classList.toggle('lower',showAim && p.aim.y < p.height*.43 && Math.abs(p.aim.x-p.width/2)<Math.min(280,p.width*.41));
  }
  pool.classList.toggle('aiming',showAim&&p.active&&!p.waiting);
}
function signal(kind,data){
  const p=pond;
  if(['dip','catch','miss','tear'].includes(kind))fx.add(kind,data,p.time);
  if(kind!=='end')S.cue(kind,data);
  switch(kind){
    case 'go':
      $('count').hidden=true;banner('按住下網，對準魚後放開',2.15);break;
    case 'dip':if(p.casts===1)$('banner').hidden=true;break;
    case 'catch':
      if(data.unlock)banner('達到 30 分！已解鎖模擬體驗券',1.8);
      else if(data.bonus)banner('一網 '+data.fish.length+' 隻！額外加 '+data.bonus+' 分',1.2);
      else if(p.casts===1)$('banner').hidden=true;
      text($('updates'),'這一網得到 '+data.gain+' 分，目前 '+p.score+' 分');break;
    case 'gold':
      $('legend').lastElementChild.classList.remove('dormant');
      banner('最後 10 秒！黃金魚出現了',1.8);break;
    case 'tear':
      banner((data.reason==='water'?'紙網泡破了':'魚太重，紙網破了')+(p.nets?'，剩 '+p.nets+' 張':'！'),1.5);
      resetControls();break;
    case 'end':
      finishAt=performance.now()+(data.reason==='nets'?660:320);
      playing=false;resetControls();S.muteMusic(true);break;
  }
}
function resetControls(){
  keyboard.clear();const old=input;input=null;
  if(typeof old==='number'&&pool.hasPointerCapture(old))pool.releasePointerCapture(old);
}
function fit(){
  if(mode!=='play'||!pond)return;
  const rect=pool.getBoundingClientRect();
  if(rect.width<2||rect.height<2)return;
  const ar=rect.width/rect.height;
  const w=Math.sqrt(560000*ar),h=560000/w;
  pond.resize(w,h);
  ctx=A.resize(pool,w,h);
  A.scene(ctx,pond,fx,showAim);
}
function stage(running){
  $('play').hidden=!running;$('home').hidden=running;
  $('game').classList.toggle('playing',running);
  $('guide').hidden=running;$('pause').hidden=!running;
  mode=running?'play':'home';
}
function hide(){
  if(popup.open)popup.close();
  pane='';
}
function sheet(key,title,focusId){
  pane=key;popup.dataset.view=key;
  for(const section of popup.querySelectorAll('[data-pane]'))section.hidden=section.dataset.pane!==key;
  text($('popTitle'),title);$('close').hidden=key==='result';
  if(!popup.open)popup.showModal();
  popup.querySelector('.shell').scrollTop=0;
  $(focusId).focus({preventScroll:true});
}
function releaseCard(){
  cardBlob=null;
  if(cardUrl)URL.revokeObjectURL(cardUrl);
  cardUrl=null;
  $('poster').removeAttribute('src');
}
function start(){
  resetControls();hide();releaseCard();result=null;round++;
  S.wake();S.muteMusic(false);stage(true);playing=true;finishAt=0;
  priorSecond=0;showAim=false;fx=new A.Effects();
  pond=new Pond(1000,560,signal);fit();
  $('legend').lastElementChild.classList.add('dormant');
  text($('goal').lastElementChild,'30 分解鎖模擬體驗券');
  text($('updates'),'');$('count').hidden=false;
  banner('按住下網，對準魚後放開',3.6);
  stamp=performance.now();update();
  pool.focus({preventScroll:true});
}
function home(){
  hide();resetControls();releaseCard();S.muteMusic(true);
  mode='home';playing=false;result=null;pond=null;finishAt=0;round++;
  stage(false);text($('record'),best);
  $('start').focus({preventScroll:true});
}
function pause(){
  if(!playing||pond.ended||popup.open)return;
  sync(performance.now());
  if(pond.ended)return;
  pond.cancel();pond.paused=true;playing=false;showAim=false;
  resetControls();S.muteMusic(true);pauseSheet();
}
function pauseSheet(){
  text($('pauseText'),'目前 '+pond.score+' 分，還有 '+second()+' 秒');
  sheet('pause','遊戲暫停','resume');
}
function resume(){
  hide();S.wake();S.muteMusic(false);pond.paused=false;playing=true;
  stamp=performance.now();pool.focus({preventScroll:true});
}
function results(){
  if(!result)return;
  const r=result;
  text($('why'),(r.reason==='time'?'時間到！':'紙網用完了！')+(r.isRecord?'　刷新最高紀錄！':''));
  text($('finalScore'),r.score);text($('caught'),r.caught);text($('most'),r.largest);text($('best'),best);
  $('versus').hidden=!rivalScore;
  if(rivalScore){
    const diff=r.score-rivalScore;
    text($('versus'),'好友 '+rivalScore+' 分　'+(diff>0?'你贏了 '+diff+' 分！':diff<0?'你落後 '+(-diff)+' 分':'平手！'));
  }
  const win=r.score>=target;
  $('reward').hidden=!win;
  text($('rewardText'),r.used?'模擬體驗券已核銷':'查看模擬體驗券');
  $('unmet').hidden=win;text($('unmet'),win?'':'再得 '+(target-r.score)+' 分，就能解鎖模擬體驗券');
  sheet('result',nameFor(r.score),'again');
}
function finish(){
  finishAt=0;
  const {score,caught,largest,reason,counts}=pond;
  const isRecord=score>best;
  best=Math.max(best,score);
  if(isRecord)save('best',best);
  const code=Array.from(crypto.getRandomValues(new Uint8Array(4)),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
  result={score,caught,largest,reason,counts:[...counts],isRecord,code,used:false};
  S.cue('end',score>=target);
  results();
}
function ticket(){
  if(!result||result.score<target)return;
  confirming=false;
  text($('voucherScore'),'本局成績 '+result.score+' 分');
  text($('voucherNumber'),'NCCU • '+result.code);
  $('stamp').hidden=!result.used;$('redeem').hidden=result.used;
  text($('ticketInfo'),result.used?'已完成模擬核銷，本券無法重複使用。':'重玩或回到首頁後，本券即失效。');
  text($('redeem'),'模擬核銷');sheet('ticket','模擬體驗券','close');
}
function redeem(){
  if(!result||result.score<target||result.used)return;
  if(!confirming){
    confirming=true;
    text($('ticketInfo'),'確認後，這張體驗券就不能再使用。');
    text($('redeem'),'確認核銷');return;
  }
  result.used=true;S.cue('gold');ticket();
}
function back(){
  if(pane==='help'){
    if(mode==='play')pauseSheet();
    else{hide();$('guide').focus({preventScroll:true})}
  }else if(pane==='pause')resume();
  else if(pane==='ticket'||pane==='share')results();
  else if(pane==='result')home();
}
// The card contains no voucher code or personal data.
function makeCard(r,withArt=true){
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
  const c=canvas.getContext('2d');
  c.fillStyle='#061733';c.fillRect(0,0,1080,1350);
  if(withArt && $('art').naturalWidth){
    const img=$('art'),w=img.naturalWidth,h=img.naturalHeight;
    c.drawImage(img,w*.334,0,w*.666,h,0,0,1080,912);
  }else{
    c.save();c.translate(530,310);c.scale(-9,9);c.rotate(.23);c.drawImage(A.sprite(0,.65),-67,-43,110,86);c.restore();
  }
  const shade=c.createLinearGradient(0,0,0,950);
  shade.addColorStop(0,'#04142b44');shade.addColorStop(.42,'#06173300');shade.addColorStop(.93,'#061733');shade.addColorStop(1,'#061733');
  c.fillStyle=shade;c.fillRect(0,0,1080,950);
  c.strokeStyle='#ffd782';c.lineWidth=3;c.beginPath();c.roundRect(30,30,1020,1290,26);c.stroke();
  c.fillStyle='#081c3ced';c.beginPath();c.roundRect(65,65,332,82,44);c.fill();
  function label(t,x,y,font,color='#fff1cd'){
    c.fillStyle=color;c.font=font;c.textAlign='center';c.fillText(t,x,y)
  }
  label('政大夜市祭',231,123,'48px Festival,serif','#ffd57e');
  c.shadowColor='#021631';c.shadowBlur=16;c.shadowOffsetY=7;
  label('撈金魚挑戰',540,738,'100px Festival,serif');
  c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
  c.fillStyle='#d93825';c.beginPath();c.roundRect(375,784,330,78,39);c.fill();
  label(nameFor(r.score),540,840,'47px Taiwan,sans-serif');
  label(String(r.score),510,1055,'202px Digits,sans-serif','#ffcf64');
  const width=c.measureText(String(r.score)).width;
  label('分',510+width/2+46,1050,'53px Taiwan,sans-serif');
  label('撈到 '+r.caught+' 隻　・　一網最多 '+r.largest+' 隻',540,1147,'45px Taiwan,sans-serif');
  c.fillStyle='#ffce7766';c.fillRect(162,1196,756,2);
  label('35 秒，3 張紙網，換你來挑戰！',540,1270,'40px Taiwan,sans-serif','#ffd57e');
  // This space on the right is outside the fish's eye and the score text.
  if(online && typeof qrcode==='function' && linkFor(r.score).length<=160){
    const code=qrcode(0,'M');code.addData(linkFor(r.score));code.make();
    const count=code.getModuleCount(),module=Math.floor(224/(count+8)),side=(count+8)*module;
    const x=1010-side,y=68;
    c.fillStyle='#0c1f3e';c.beginPath();c.roundRect(x-9,y-9,side+18,side+69,14);c.fill();
    c.fillStyle='#fff';c.fillRect(x,y,side,side);
    c.fillStyle='#041127';
    for(let row=0;row<count;row++)for(let col=0;col<count;col++){
      if(code.isDark(row,col))c.fillRect(x+(col+4)*module,y+(row+4)*module,module,module);
    }
    label('掃碼挑戰',x+side/2,y+side+41,'32px Taiwan,sans-serif');
  }
  return canvas;
}
const fileName=()=>('政大夜市祭－撈金魚挑戰－'+result.score+'分.png');
function fileForSharing(){return new File([cardBlob],fileName(),{type:'image/png'})}
async function card(){
  const id=round;
  sheet('share','分享成績','close');
  $('share').hidden=true;
  $('copyLink').hidden=!online;
  $('challengeUrl').hidden=true;
  if(online){
    $('copyLink').textContent=result.score?'複製挑戰連結':'複製遊戲連結';
    $('challengeUrl').value=linkFor(result.score);
  }
  text($('shareStatus'),'正在製作成績圖卡…');
  $('download').disabled=true;
  try{
    if(document.fonts)await document.fonts.ready;
    if(round!==id||pane!=='share')return;
    if(!cardBlob){
      let blob;
      const render=art=>new Promise(resolve=>makeCard(result,art).toBlob(resolve,'image/png'));
      try{blob=await render(true)}catch{blob=await render(false)}
      if(round!==id||pane!=='share')return;
      if(!blob)throw Error('PNG');
      cardBlob=blob;cardUrl=URL.createObjectURL(blob);
      $('poster').src=cardUrl;
    }
    $('download').disabled=false;
    let native=false;
    try{native=!!navigator.canShare?.({files:[fileForSharing()]})&&!!navigator.share}catch{}
    $('share').hidden=!native;
    text($('shareStatus'),native?'':'下載圖卡後，就能分享給朋友。');
  }catch{
    text($('shareStatus'),'圖卡製作失敗，請返回成績後再試一次。');
  }
}
function download(){
  if(!cardBlob||!result)return;
  const link=document.createElement('a');
  link.href=cardUrl;link.download=fileName();
  document.body.append(link);link.click();link.remove();
  text($('shareStatus'),'若未自動下載，可以長按圖卡儲存。');
}
async function share(){
  if(!cardBlob||!result)return;
  const id=round;
  let message='我在政大夜市祭撈到 '+result.caught+' 隻金魚，拿了 '+result.score+' 分！換你挑戰！';
  if(online)message+=' '+linkFor(result.score);
  try{await navigator.share({title:'政大夜市祭－撈金魚挑戰',text:message,files:[fileForSharing()]})}
  catch(e){if(e.name!=='AbortError'&&round===id)text($('shareStatus'),'這個瀏覽器無法直接分享，請先下載圖卡。')}
}
$('copyLink').onclick=async()=>{
  if(!result||!online)return;
  try{
    await navigator.clipboard.writeText(linkFor(result.score));
    text($('shareStatus'),'連結已複製，可以分享給朋友了！');
  }catch{
    $('challengeUrl').hidden=false;$('challengeUrl').select();
    text($('shareStatus'),'請複製上方連結。');
  }
};
$('start').onclick=$('again').onclick=start;
$('guide').onclick=$('learn').onclick=()=>{S.wake();S.cue('tap');sheet('help','遊戲玩法','close')};
$('close').onclick=$('understand').onclick=back;
$('pause').onclick=pause;$('resume').onclick=resume;
$('quit').onclick=$('exit').onclick=home;
$('reward').onclick=ticket;$('redeem').onclick=redeem;
$('card').onclick=card;$('download').onclick=download;$('share').onclick=share;
for(const b of document.querySelectorAll('.back'))b.onclick=back;
popup.addEventListener('cancel',e=>{e.preventDefault();back()});
popup.addEventListener('click',e=>{if(e.target===popup && pane!=='result')back()});
function aim(e){
  const rect=pool.getBoundingClientRect();
  pond.moveAim((e.clientX-rect.left)*pond.width/rect.width,(e.clientY-rect.top)*pond.height/rect.height);
  showAim=true;
}
function sync(now){
  if(!playing||!pond)return;
  const dt=clamp((now-stamp)/1000,0,120);stamp=now;
  if(keyboard.size && !pond.ended){
    let dx=0,dy=0;
    for(const key of keyboard){dx+=arrows[key][0];dy+=arrows[key][1]}
    const m=Math.min(.06,dt)*(pond.holding?310:460)/Math.max(1,Math.hypot(dx,dy));
    pond.moveAim(pond.aim.x+m*dx,pond.aim.y+m*dy);
  }
  pond.advance(dt);
}
pool.addEventListener('pointerdown',e=>{
  if(!playing||input!==null||e.button!==0||!e.isPrimary)return;
  e.preventDefault();pool.focus({preventScroll:true});sync(performance.now());aim(e);
  if(pond.dip()){input=e.pointerId;pool.setPointerCapture(input)}
});
pool.addEventListener('pointermove',e=>{
  if(!playing)return;
  if(input===e.pointerId||(input===null&&e.pointerType!=='touch'))aim(e);
});
pool.addEventListener('pointerleave',()=>{if(input===null&&!keyboard.size)showAim=false});
pool.addEventListener('pointerup',e=>{
  if(e.pointerId!==input||!playing)return;
  sync(performance.now());aim(e);input=null;
  pond.lift();if(e.pointerType==='touch')showAim=false;
});
for(const type of ['pointercancel','lostpointercapture']){
  pool.addEventListener(type,e=>{
    if(e.pointerId===input){pond.cancel();input=null;showAim=false}
  });
}
window.addEventListener('keydown',e=>{
  if(popup.open||e.metaKey||e.altKey||e.ctrlKey||e.repeat&&e.key==='Escape')return;
  if(!playing){
    if(mode==='home'&&e.key==='Enter'&&e.target===document.body&&!e.repeat)start();
    return;
  }
  if(e.key==='Escape'||e.code==='KeyP'){if(!e.repeat){e.preventDefault();pause()}return}
  if(typeof input==='number')return;
  if(arrows[e.key]){
    e.preventDefault();showAim=true;pool.focus({preventScroll:true});keyboard.add(e.key);
    if(!e.repeat){const [dx,dy]=arrows[e.key];pond.moveAim(pond.aim.x+dx*8,pond.aim.y+dy*8)}
  }else if(e.code==='Space'&&e.target===pool){
    e.preventDefault();if(!e.repeat&&input===null){showAim=true;sync(performance.now());if(pond.dip())input='key'}
  }
});
window.addEventListener('keyup',e=>{
  keyboard.delete(e.key);
  if(e.code==='Space'&&input==='key'&&playing){
    e.preventDefault();sync(performance.now());input=null;pond.lift()
  }
});
pool.addEventListener('blur',()=>{if(input==='key'){pond.cancel();input=null}keyboard.clear()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',pause);
window.addEventListener('pagehide',pause);
window.addEventListener('resize',fit);
if(window.ResizeObserver)new ResizeObserver(fit).observe(pool);
let lastSky=-Infinity;
function frame(){
  const now=performance.now();
  if(mode==='home'){
    if(!A.reduced&&now-lastSky>33){A.sky($('lights'),now/1000);lastSky=now}
  }else if(playing||finishAt){
    sync(now);update();A.scene(ctx,pond,fx,showAim);
    if(pond.active)S.rhythm(pond.time);
    if(finishAt && now>=finishAt)finish();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
