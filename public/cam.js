"use strict";
/* ======================================================================
   SIGHTLINE: realistic security footage.
   Stills and clips live in cam/. Which one shows depends on the game:
   who is still at their desk, where Grant is, and what Theo is doing.
   Grain, timestamps and signal dropouts are added live.
   ====================================================================== */
const CAM=(()=>{
const W=1280,H=720,noise=[],pics={},mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const img=n=>{if(!pics[n]){const i=new Image();i.src='cam/'+n+'.webp';pics[n]=i}return pics[n]};
function grain(){if(noise.length)return;for(let n=0;n<4;n++){const c=mk(480,270),x=c.getContext('2d'),d=x.createImageData(480,270);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0);noise.push(c)}}
/* where each person sits in the third floor picture, as fractions of its width and height */
const SEAT={'3-004':[.21,.314,.335,.434],'3-005':[.33,.314,.425,.434],'3-007':[.46,.314,.56,.434],'3-008':[.58,.314,.68,.434],'3-009':[.685,.314,.775,.434],'3-010':[.045,.54,.17,.775],'3-011':[.215,.54,.36,.775],'3-012':[.42,.54,.585,.775],'3-014':[.63,.54,.815,.775],'3-015':[.82,.54,.97,.775]};
function draw(x,o){grain();const c=x.canvas,S0=c.width/W;x.save();x.setTransform(S0,0,0,S0,0,0);x.globalAlpha=1;x.fillStyle='#050706';x.fillRect(0,0,W,H);let ok=false;const jx=(Math.random()-.5)*1.6,jy=(Math.random()-.5)*1.2;x.filter=o.dark?`brightness(${o.dark})`:o.bright?`brightness(${o.bright})`:'none';
 if(o.video){if(o.video.readyState>1){x.drawImage(o.video,0,0,W,H);ok=true}}
 else if(o.src){const i=img(o.src);if(i.complete&&i.naturalWidth){ok=true;x.drawImage(i,-4+jx,-3+jy,W+8,H+6);
  if(o.man){const m=img('fm');if(m.complete&&m.naturalWidth)x.drawImage(m,-4+jx,-3+jy,W+8,H+6)}
  if(o.seats){const p=img('fp');if(p.complete&&p.naturalWidth)for(const d in SEAT)if(o.seats[d]){const[a,b,e,f]=SEAT[d],w=p.naturalWidth,h=p.naturalHeight;x.drawImage(p,a*w,b*h,(e-a)*w,(f-b)*h,-4+jx+a*(W+8),-3+jy+b*(H+6),(e-a)*(W+8),(f-b)*(H+6))}}}}
 x.filter='none';const nn=noise[Math.random()*4|0];
 if(!ok||o.dead){x.globalAlpha=.4;x.drawImage(nn,0,0,W,H);x.globalAlpha=1;x.fillStyle='#c9d3cd';x.font='26px "Cascadia Mono",Consolas,monospace';x.textAlign='center';x.fillText(o.dead||'CONNECTING',W/2,H/2)}
 else{x.globalCompositeOperation='overlay';x.globalAlpha=o.dark||o.night?.2:.09;x.drawImage(nn,-Math.random()*90,-Math.random()*60,W+160,H+90);x.globalCompositeOperation='source-over';x.globalAlpha=.014;x.drawImage(nn,0,0,W,H)}
 x.globalAlpha=.06;x.fillStyle='#000';for(let y=0;y<H;y+=4)x.fillRect(0,y,W,1.4);x.globalAlpha=1;
 if(ok&&(o.tear||Math.random()<.012)){for(let k=0;k<(o.tear?3:1);k++){const y=Math.random()*(H-60),h=8+Math.random()*44;x.drawImage(c,0,y*S0,c.width,h*S0,(Math.random()-.5)*70,y,W,h)}}
 const v=x.createRadialGradient(W/2,H/2,H*.5,W/2,H/2,H*1.08);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.5)');x.fillStyle=v;x.fillRect(0,0,W,H);
 x.font='22px "Cascadia Mono",Consolas,monospace';x.fillStyle='#f1f4f1';x.shadowColor='#000';x.shadowBlur=5;x.textAlign='left';x.fillText(o.label||'',26,42);x.textAlign='right';x.fillText(o.stamp||'',W-26,42);x.shadowBlur=0;x.restore()}
const clip=n=>{const v=document.createElement('video');v.src='cam/'+n+'.mp4';v.muted=true;v.playsInline=true;v.preload='auto';v.setAttribute('playsinline','');return v};
return{draw,img,clip}})();

/* ---------- live feed ---------- */
let lastTouch=Date.now();['pointermove','keydown','pointerdown'].forEach(e=>addEventListener(e,()=>lastTouch=Date.now(),{passive:true}));
const FEEDS=[['desk','Desk 3-014'],['floor','Third floor'],['kitchen','Kitchen 3F'],['hall','Elevator 3F'],['stairs','Stairwell'],['lobby','Lobby'],['b2','Level B2']];
const processed=()=>Object.values(S.rqs).flat().filter(r=>r.st==='closed').length;
const seats=()=>{const o=Object.fromEntries(floor3().map(r=>[r[3],1]));if(['hall','door','stairs','lobby','gone'].includes(theoAt())||F('won'))delete o['3-015'];if(F('won'))return{'3-014':1};return o};
/* k changes about every five seconds: that is the only time anyone moves */
function feedState(id,k,watch){const d=S.day,r=rng(k*31+d*977+id.length*13),won=F('won'),G=won?null:grantAt(),T0=theoAt(),see=S.sight&&S.sight.place===id&&S.sight.until>Date.now()?S.sight.see:null;
 if(id==='desk'){if(G==='desk'||see==='grant')return{src:'d6',m:1};if(won)return{src:'d1'};if(see==='empty')return{src:'d0'};if(d>=3||see==='stranger'){const st=Math.min(d>3?4:3,1+Math.floor(watch/3)+(see==='stranger'?1:0));if(watch>0||r()<.5)return{src:['d1','d2','d2','d3','d4'][st],m:1,idle:st<3}}return{src:'d1',idle:d>1}}
 if(id==='floor'){const m=!won&&(see==='stranger'||(d>=2&&r()<.18+d*.07));return{src:'f0',seats:seats(),man:m,m}}
 if(id==='kitchen'){if(won)return{src:'k4',n:12};if(see==='stranger'||(d>=2&&r()<.16+(d>3?.16:0)))return{src:d>=4||r()<.3?'k2':'k1',m:1};return{src:d===5?'k3':'k0'}}
 if(id==='hall'){if(T0==='hall'||T0==='door'||see==='theo')return{src:'h4',theo:1};if(G==='hall'||see==='grant')return{src:'h5',m:1};if(!won&&(see==='stranger'||(d>=3&&r()<.15)))return{src:'h3',m:1};return{src:!won&&d>=2&&r()<.16?'h1':'h0'}}
 if(id==='stairs'){if(T0==='stairs'||see==='theo')return{src:'s1',theo:1};if(G==='stairs'||see==='grant')return{src:'s2',m:1};return{src:'s0'}}
 if(id==='lobby'){if(S.fired.x_door&&d===5&&!won)return{src:'l5',m:1};if(see==='pizza')return{src:'l4',m:1};if(S.esc?.opened&&Date.now()-S.esc.opened<9500*(window.FAST||1)+2500)return{clip:'v5',theo:1};if(T0==='lobby'||see==='theo')return{src:'l1',theo:1};if(G==='lobby'||see==='grant')return{src:'l2',m:1};return{src:'l0'}}
 if(won)return{src:'b0',n:0};if(d<4)return{dead:d<3?'NO SIGNAL':'THIS LEVEL DOES NOT EXIST'};const n=processed();return watch>1&&n>12?{clip:'v4',n}:{src:n>12?'b2':'b1',n}}
APPS.cam={name:'Sightline',icon:'cam',w:900,h:650,kw:'cameras cctv security building',cond:()=>S&&(has('cams')||S.day>2),open(w,a){
 w.id0=a.id||'floor';w.watch=0;w.body.innerHTML='<div class="cv"><nav></nav><div class="cvw"><canvas width="1280" height="720" aria-label="Camera feed"></canvas></div><div class="stat"></div></div>';const cx=$('canvas',w.body).getContext('2d'),vids={};
 const nav=()=>$('nav',w.body).innerHTML=FEEDS.map(f=>`<button data-c="${f[0]}" class="${w.id0===f[0]?'on':''}">${f[1]}</button>`).join('');nav();let k=0,st=null,sid='',key='';
 const tick=()=>{if(!S||w.el.classList.contains('min'))return;const nk=Math.floor(Date.now()/5200),place=theoAt()+grantAt();if(nk!==k||sid!==w.id0||place!==key){if(sid!==w.id0)w.watch=0;else if(nk!==k)w.watch++;const was=st&&(st.src||st.clip);key=place;k=nk;sid=w.id0;st=feedState(w.id0,k,w.watch);if(was!==(st.src||st.clip)||st.m)w.tear=3;
   if(st.clip){const v=vids[st.clip]??=CAM.clip(st.clip);if(v.paused&&!v.ended){v.currentTime=st.clip==='v5'?clamp((Date.now()-S.esc.opened)/1000,0,7.9):0;v.play().catch(()=>{})}st.video=v}
   if(!F('won')&&S.day>=3&&w.id0==='desk'&&w.watch>=4&&!S.fired.camg){S.fired.camg=1;talk('grant','The cameras are for Facilities.','Your batch is not on the cameras.')}
   if(w.id0==='b2'&&!st.dead)flag('sawB2');$('.stat',w.body).innerHTML=`<span>${st.dead?'Offline':'Live'}</span><span>${st.dead||w.id0==='b2'?'Motion: none':st.theo?'Badge: T. BANNING':st.m?'1 unregistered':'Motion: none'}</span>${st.n!=null?`<span>People: ${st.n}</span>`:''}`}
  const o={...st};if(st.idle&&Date.now()-lastTouch>11000)o.src='d5';const sec=String(Math.floor(Date.now()/1000)%60).padStart(2,'0');
  CAM.draw(cx,{...o,tear:w.tear-->0,night:w.id0==='b2',label:'OP / '+FEEDS.find(f=>f[0]===w.id0)[1].toUpperCase(),stamp:`10/${String(dateNo(S.day)).padStart(2,'0')}/2026 ${clockLie||fmt(S.clock).replace(' ',':'+sec+' ')}`})};
 w.body.onclick=e=>{const b=e.target.closest('[data-c]');if(b){w.id0=b.dataset.c;nav();tick()}};w.look=id=>{w.id0=id;nav();tick()};tick();const iv=setInterval(tick,120);w.off.push(()=>{clearInterval(iv);Object.values(vids).forEach(v=>v.pause())})},again(w,a){if(a.id)w.look(a.id)}};

/* ---------- 4:14 AM: what happens between days ---------- */
async function night(d){
 const gone=Object.keys(S.closed).find(k=>S.closed[k]===d&&k!=='you'),used=S.nights??=[];
 let pick2=d===3?'v3':d===4?'v4':gone==='walter'?'v1':gone&&!used.includes('v2')?'v2':'';if(pick2)used.push(pick2);
 const LAB={v1:'OP / ELEVATOR 3F',v2:'OP / THIRD FLOOR',v3:'OP / DESK 3-014',v4:'OP / LEVEL B2'};
 const CAP={v1:[6.4,'Level B2.'],v2:[6.6,'One desk fewer.'],v3:[5.2,'You don’t remember staying late.'],v4:[4.6,`${processed()} records.`]};
 const e=show('<div class="ngt"><canvas width="1280" height="720"></canvas><p></p><button class="skip">Skip</button></div>'),c=$('canvas',e).getContext('2d'),cap=$('p',e);let skip=false;$('.skip',e).onclick=()=>skip=true;
 const sp=1/(window.FAST||1),v=pick2?CAM.clip(pick2):null;if(v){v.playbackRate=Math.min(8,sp);v.play().catch(()=>{});await Promise.race([new Promise(r=>v.addEventListener('playing',r,{once:true})),wait(3500)])}
 const t0=performance.now(),T=()=>(performance.now()-t0)/1000*sp;snd.low();let hit=0;
 await new Promise(done=>{const iv=setInterval(()=>{const t=T();if(skip||t>9.4){clearInterval(iv);v?.pause();done();return}
  const o=v?{video:v,night:1,bright:pick2==='v4'?1:1.35}:t<4?{src:'h0',dark:.3}:t<6.6?{src:'h1',dark:.42}:{src:'h3',dark:.42};if(!v&&Math.floor(t/2.6)!==hit){hit=Math.floor(t/2.6);snd.low()}
  CAM.draw(c,{...o,tear:!v&&(t<.2||(t>4&&t<4.3)||(t>6.6&&t<6.9)),label:v?LAB[pick2]:'OP / ELEVATOR 3F',stamp:`10/${String(dateNo(d+1)).padStart(2,'0')}/2026  4:14:${String(Math.min(59,2+Math.floor(t))).padStart(2,'0')} AM`});
  const q=v?CAP[pick2]:[6.8,'The elevator came up by itself.'];if(t>=q[0])cap.textContent=q[1]},70)});
 if(S.esc?.st==='out'&&(!listed('theo')||S.closed.theo===d)&&typeof nightCall==='function')await nightCall();
 cover.innerHTML='<div></div>';await wait(500)}
