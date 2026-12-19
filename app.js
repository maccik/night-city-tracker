'use strict';
const $=id=>document.getElementById(id);
const tracks={ot:{title:'01 // GAME STATUS',labels:['NORMAL','NO GIGS 1','NO GIGS 2','OVERTIME'],colors:['#22d3be','#f6ef42','#ffa53a','#fa465c'],desc:['STANDARD PLAY','EMPTY FIXERS · TURN 1/2','EMPTY FIXERS · TURN 2/2','7+ GIGS = INSTANT WIN']},re:{title:'02 // ROUND END',labels:['OFF','TURN 0','TURN 1','TURN 2','TURN 3'],colors:['#45c9ef','#5aa8f5','#8a8cf7','#c46be8','#fa465c'],desc:['ROUND IN PROGRESS','FINISH CURRENT TURN','3 TURNS REMAINING','2 TURNS REMAINING','FINAL TURN']}};
const initial=()=>({ot:0,re:0,p1:0,p2:0});
const valid=s=>s&&Object.keys(initial()).every(k=>Number.isInteger(s[k])&&s[k]>=0&&s[k]<=(k==='ot'?3:k==='re'?4:2))&&!(s.p1===2&&s.p2===2);
let state=initial(),history=[],prefs={theme:'night'};
try{const old=JSON.parse(localStorage.getItem('nc-tracker-v1'));const data=JSON.parse(localStorage.getItem('nc-tracker-v2'));if(data?.state&&valid({...initial(),...data.state})){state={...initial(),...data.state};history=Array.isArray(data.history)?data.history.map(s=>({...initial(),...s})).filter(valid).slice(-50):[]}else if(old&&valid({...initial(),ot:old.ot,re:old.re}))state={...initial(),ot:old.ot,re:old.re};if(['night','arasaka','militech','samurai'].includes(data?.prefs?.theme))prefs.theme=data.prefs.theme}catch{}
function save(){try{localStorage.setItem('nc-tracker-v2',JSON.stringify({state,history,prefs}))}catch{}}
function buzz(){if(typeof navigator.vibrate==='function'){try{navigator.vibrate(35)}catch{}}}
function change(next){if(!valid(next)||JSON.stringify(next)===JSON.stringify(state))return;history.push({...state});history=history.slice(-50);state=next;save();render();buzz()}
const view=()=>location.hash.slice(1);
function render(){
  const v=view(),t=Object.hasOwn(tracks,v)&&tracks[v];
  $('menu').hidden=!!(t||v==='score');$('phase').hidden=!t;$('score').hidden=v!=='score';
  for(const k in tracks){$(k+'-val').textContent=tracks[k].labels[state[k]];$(k+'-val').parentNode.style.setProperty('--c',tracks[k].colors[state[k]])}
  $('score-val').textContent=state.p1+' – '+state.p2;
  if(t){const i=state[v],last=i===t.labels.length-1;$('tap').style.setProperty('--c',t.colors[i]);$('title').textContent=t.title;$('label').textContent=t.labels[i];$('desc').textContent=t.desc[i];$('steps').textContent=t.labels.map((_,j)=>j===i?'●':'○').join('');$('hint').textContent=last?'↶ TO UNDO':'TAP TO ADVANCE'}
  $('p1').textContent=state.p1;$('p2').textContent=state.p2;
  $('score').classList.toggle('done',state.p1===2||state.p2===2);$('h1').classList.toggle('lose',state.p2===2);$('h2').classList.toggle('lose',state.p1===2);
  document.querySelectorAll('.undo-btn').forEach(b=>b.disabled=!history.length);
  // status bar matches the full-screen color
  document.querySelector('meta[name=theme-color]').content=t?t.colors[state[v]]:v==='score'?'#22d3be':'#111419';
  if(!t&&v!=='score'&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
}
let pushed=false;
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{pushed=true;location.hash=b.dataset.go;document.documentElement.requestFullscreen?.().catch(()=>{})});
// back gesture on Android returns to the menu instead of closing the app
document.querySelectorAll('.back').forEach(b=>b.onclick=()=>{if(pushed)window.history.back();else location.replace('#')});
window.addEventListener('hashchange',()=>{if(!view())pushed=false;render()});
$('tap').onclick=()=>{const v=view();if(Object.hasOwn(tracks,v))change({...state,[v]:Math.min(state[v]+1,tracks[v].labels.length-1)})};
for(const n of [1,2])$('h'+n).onclick=()=>{if(state.p1<2&&state.p2<2)change({...state,['p'+n]:state['p'+n]+1})};
document.querySelectorAll('.undo-btn').forEach(b=>b.onclick=()=>{if(history.length){state=history.pop();save();render();buzz()}});
$('game').onclick=()=>{if(confirm('Reset game trackers and keep match score?'))change({...state,ot:0,re:0})};
$('reset').onclick=()=>{if(confirm('Reset trackers and match score?'))change(initial())};
let lock=null,pending=false;
async function wake(){
  if(document.visibilityState!=='visible'){
    if(lock){const l=lock;lock=null;try{await l.release()}catch{}}
    return;
  }
  if(!('wakeLock' in navigator)||lock||pending)return;
  pending=true;
  try{
    const l=await navigator.wakeLock.request('screen');
    if(document.visibilityState!=='visible'){await l.release();return}
    lock=l;
    l.addEventListener('release',()=>{if(lock===l)lock=null});
  }catch{}finally{pending=false}
}
document.addEventListener('visibilitychange',wake);
window.addEventListener('focus',wake);
document.addEventListener('pointerup',wake);
function settings(){document.body.dataset.theme=prefs.theme;$('theme').value=prefs.theme;save()}
$('theme').onchange=()=>{prefs.theme=$('theme').value;settings()};
let install;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();install=e;$('install').hidden=false});$('install').onclick=async()=>{if(install){await install.prompt();install=null;$('install').hidden=true}};window.addEventListener('appinstalled',()=>{$('install').hidden=true});
if('serviceWorker'in navigator&&location.protocol!=='file:'){let controlled=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(controlled){$('update').hidden=false}else controlled=true});$('update').onclick=()=>{save();location.reload()};navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{const check=()=>reg.update().catch(()=>{});check();window.addEventListener('online',check);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check()});setInterval(check,300000)}).catch(console.warn)}
render();settings();wake();
