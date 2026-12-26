import {Stage} from './scene.js';
import {slides,meta} from 'sermon-data';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const N=slides.length, state={index:0,start:null,elapsed:0,running:false,black:false};
const presenter=location.hash==='#presenter';
$('#foot').firstElementChild.textContent=meta.preacher;$('#foot').lastElementChild.textContent=meta.date;$('#presenter-view h1').textContent='Modo pregador · '+meta.title;document.title=meta.title+' | IASD Central';
const channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel(meta.channel):null;
let popup=null,stage=null,transitionTimer=null;
const fmt=n=>String(n).padStart(2,'0');
const now=()=>Date.now();
function seconds(){return Math.floor((state.elapsed+(state.running&&state.start?now()-state.start:0))/1000);}
function timeText(){const n=seconds();return fmt(Math.floor(n/60))+':'+fmt(n%60);}
function sync(){const x={type:'sync',index:state.index,start:state.start,elapsed:state.elapsed,running:state.running,black:state.black};channel?.postMessage(x);if(popup&&!popup.closed)popup.postMessage(x,'*');}
function send(type,index){const x={type,index};if(window.opener&&!window.opener.closed)window.opener.postMessage(x,'*');else channel?.postMessage(x);}
function setTimer(action){if(action==='reset'){state.elapsed=0;state.start=null;state.running=false;}else if(state.running){state.elapsed+=now()-state.start;state.start=null;state.running=false;}else{state.start=now();state.running=true;}sync();updateClock();}
function updateClock(){all('.clock').forEach(x=>x.textContent=timeText());const min=seconds()/60;$('#clock')?.classList.toggle('late',min>40);}
function setSlide(i,emit=true){i=Math.max(0,Math.min(N-1,Number(i)||0));if(i!==state.index&&emit&&!state.running&&state.elapsed===0&&i>0){state.running=true;state.start=now();}
 state.index=i;const s=slides[i];
 if(presenter){$('#presenter-number').textContent=fmt(i+1)+' / '+fmt(N);$('#presenter-title').textContent=s.title;$('#presenter-body').textContent=s.body;$('#presenter-ref').textContent=s.ref;$('#notes').textContent=s.notes;$('#notes').scrollTop=0;$('#next-title').textContent=slides[i+1]?.title||'Fim do sermão';$('#next-body').textContent=slides[i+1]?.body||'';$('#p-prev').disabled=i===0;$('#p-next').disabled=i===N-1;return;}
 $('#counter').textContent=fmt(i+1)+' / '+fmt(N);$('#progress').style.width=((i+1)/N*100)+'%';$('#previous').disabled=i===0;$('#next').disabled=i===N-1;
 $('#copy').classList.remove('reveal');void $('#copy').offsetWidth;$('#copy').dataset.kind=s.kind;$('#title').textContent=s.title;$('#body').textContent=s.body;$('#reference').textContent=s.ref;$('#scene-label').textContent=s.label;$('#header-date').textContent=i===0?'CULTO DIVINO · '+meta.date:'CULTO DIVINO';
 $('#deck').dataset.theme=s.theme;$('#copy').classList.add('reveal');
 $('#stage-frame').classList.remove('arrive');void $('#stage-frame').offsetWidth;$('#stage-frame').classList.add('arrive');stage?.setSlide(s,i);
 $('#overview').classList.remove('open');all('.overview-item').forEach((b,j)=>b.classList.toggle('active',j===i));
 try{history.replaceState(null,'','#'+(i+1));}catch{}
 if(emit)sync();
}
function openPresenter(){const url=location.href.split('#')[0]+'#presenter';popup=window.open(url,'iasd-pregador','popup,width=1150,height=850');if(!popup){$('#mode-help').textContent='Permita pop-ups para abrir o modo pregador.';$('#mode-help').classList.add('visible');}else popup.focus();}
function fullscreen(){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});}
function black(){state.black=!state.black;$('#blackout').classList.toggle('active',state.black);sync();}
function motion(){if(stage){stage.paused=!stage.paused;$('#motion').setAttribute('aria-pressed',String(stage.paused));$('#motion').title=stage.paused?'Ativar movimento (M)':'Pausar movimento (M)';}}
function navigate(delta){if(presenter)send('goto',state.index+delta);else setSlide(state.index+delta);}
function receive(x){if(!x||typeof x!=='object')return;
 if(x.type==='sync'&&presenter){state.start=x.start;state.elapsed=x.elapsed;state.running=x.running;state.black=x.black;setSlide(x.index,false);updateClock();}
 if(!presenter){if(x.type==='goto')setSlide(x.index);if(x.type==='hello')sync();if(x.type==='timer')setTimer('toggle');if(x.type==='reset')setTimer('reset');}}
channel&&(channel.onmessage=e=>receive(e.data));
window.addEventListener('message',e=>{if(e.source===window.opener||e.source===popup)receive(e.data);});
document.addEventListener('keydown',e=>{if(e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();if(['arrowright','arrowdown','pagedown',' ','enter'].includes(k)){e.preventDefault();navigate(1);}else if(['arrowleft','arrowup','pageup','backspace'].includes(k)){e.preventDefault();navigate(-1);}else if(k==='home'){e.preventDefault();presenter?send('goto',0):setSlide(0);}else if(k==='end'){e.preventDefault();presenter?send('goto',N-1):setSlide(N-1);}else if(!presenter&&k==='f')fullscreen();else if(!presenter&&k==='b')black();else if(!presenter&&k==='p')openPresenter();else if(!presenter&&k==='m')motion();else if(!presenter&&k==='g')$('#overview').classList.toggle('open');else if(k==='escape')$('#overview')?.classList.remove('open');});
if(presenter){document.body.classList.add('presenter-mode');$('#p-prev').onclick=()=>navigate(-1);$('#p-next').onclick=()=>navigate(1);$('#p-timer').onclick=()=>send('timer');$('#p-reset').onclick=()=>send('reset');setSlide(0,false);send('hello');}
else{stage=new Stage($('#world'),$('#stage-frame'));const initial=parseInt(location.hash.slice(1),10)-1;$('#previous').onclick=()=>navigate(-1);$('#next').onclick=()=>navigate(1);$('#full').onclick=fullscreen;$('#presenter').onclick=openPresenter;$('#motion').onclick=motion;$('#blank').onclick=black;$('#blackout').onclick=black;$('#grid').onclick=()=>$('#overview').classList.toggle('open');$('#close-overview').onclick=()=>$('#overview').classList.remove('open');slides.forEach((s,i)=>{const b=document.createElement('button');b.className='overview-item';const num=document.createElement('span');num.textContent=fmt(i+1);const t=document.createElement('strong');t.textContent=s.title;b.append(num,t);b.onclick=()=>setSlide(i);$('#overview-list').append(b);});let x=0,y=0;$('#deck').addEventListener('touchstart',e=>{x=e.changedTouches[0].clientX;y=e.changedTouches[0].clientY;},{passive:true});$('#deck').addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>70&&Math.abs(dy)<55)navigate(dx<0?1:-1);},{passive:true});setSlide(Number.isFinite(initial)?initial:0,false);}
setInterval(updateClock,500);
