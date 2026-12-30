"use strict";
/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const h=html=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild};
const wait=ms=>new Promise(r=>setTimeout(r,ms*(window.FAST||1)));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------- save state ---------- */
const KEY='op-save-v1',KEYF='op-friday-v1';
let S=null,fridayMem=null,saveT;
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}},del(k){try{localStorage.removeItem(k)}catch{}}};
const fresh=name=>({v:1,name,day:1,clock:536,tasks:{},flags:{},fired:{},mail:[],chat:{},unread:{},choice:{},queue:[],sheets:{},closed:{},saved:{},rqs:{},errs:0,times:[],notes:{'notes.txt':'Desk 3-014\nHelp desk ext. 200\n\n'},vol:60,bright:100,hum:true,pos:{},vm:[],art:[],near:0,run:newRun(),ph:{on:0,th:{},un:{},ch:{},calls:[],call:null},pq:[],trust:{},sus:0,log:[],facts:[],dawn:[],news:{},esc:{st:'none'},out:{}});
const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>S&&store.set(KEY,JSON.stringify(S)),250)};
const fmt=m=>{const H=Math.floor(m/60)%24;if(S?.h24)return `${String(H).padStart(2,'0')}:${String(Math.floor(m%60)).padStart(2,'0')}`;return `${H%12||12}:${String(Math.floor(m%60)).padStart(2,'0')} ${H<12?'AM':'PM'}`};
const DAYS=['','Monday','Tuesday','Wednesday','Thursday','Friday'];
const dateNo=d=>4+d; // Monday is October 5
let clockLie=null;
const nowText=()=>clockLie||fmt(S.clock);

/* ---------- events ---------- */
const subs={};
const on=(e,f)=>((subs[e]??=new Set).add(f),()=>subs[e].delete(f));
const emit=(e,x)=>subs[e]&&[...subs[e]].forEach(f=>{try{f(x)}catch(err){console.error(err)}});

/* ---------- sound ---------- */
let AC,master,hum;
function audio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.connect(AC.destination);setVol()}catch{}}
function setVol(){if(master)master.gain.value=((S?.vol??60)/100)**2*.8}
function tone(f,t=0,d=.18,v=.18,type='sine'){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+t;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.012);g.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(g).connect(master);o.start(n);o.stop(n+d+.05)}
const snd={mail(){tone(659,0,.3,.13);tone(880,.09,.45,.11)},chat(){tone(523,0,.12,.13);tone(784,.07,.22,.12)},err(){tone(196,0,.28,.2,'triangle');tone(147,.05,.32,.16,'triangle')},ok(){tone(784,0,.1,.08);tone(1046,.06,.16,.07)},send(){tone(440,0,.08,.07);tone(587,.05,.12,.07)},boot(){[262,392,523,659].forEach((f,i)=>tone(f,i*.13,1.5,.09));},low(){tone(82,0,2.4,.22);tone(87,.1,2.6,.16)},click(){tone(1400,0,.03,.03,'square')}};
/* Room tone. It gets heavier as the week goes on. */
function setHum(){if(!AC)return;if(hum){hum.forEach(n=>{try{n.stop()}catch{}});hum=null}if(!S?.hum)return;const d=F('won')?0:S.day-1,b=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate),x=b.getChannelData(0);let l=0;for(let i=0;i<x.length;i++){l+=(Math.random()*2-1-l)*.02;x[i]=l*2}
 const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.loop=true;g.gain.value=.2+d*.04;s.connect(g).connect(master);s.start();hum=[s];
 if(d>0)[[49,1],[49.6,1],[73.7,.4],[36.8,.7*(d>2)]].forEach(([f,v])=>{if(!v)return;const o=AC.createOscillator(),q=AC.createGain(),t=AC.createOscillator(),tg=AC.createGain();o.frequency.value=f;q.gain.value=.018*d*v;t.frequency.value=.05+Math.random()*.06;tg.gain.value=.011*d*v;t.connect(tg).connect(q.gain);o.connect(q).connect(master);o.start();t.start();hum.push(o,t)})}

/* ---------- icons (all drawn for this game) ---------- */
/* Colors are locked onto each shape, so a dark-mode add-on or a style laid over the page can't repaint them */
const ink=h=>{const up=[{}];return h.replace(/<(\/?)([\w-]+)([^>]*?)(\/?)>/g,(m,shut,t,a,self)=>{if(shut){if(up.length>1)up.pop();return m}const c={};a=a.replace(/\s(fill|stroke|stop-color)=(["'])(.*?)\2/g,(_,k,q,v)=>(c[k]=v,''));const k={...up.at(-1),...c};delete k['stop-color'];if(!self)up.push(k);const own=/^(path|rect|circle|ellipse|text|polygon|line)$/.test(t)?{...k,...c}:c,st=Object.entries(own).map(([p,v])=>`${p}:${v}!important`).join(';');return`<${t}${a}${st?` style="${st}"`:''}${self}>`})};
const svg=(b,v=32)=>ink(`<svg viewBox="0 0 ${v} ${v}" aria-hidden="true">${b}</svg>`);
const page=(c,mark)=>svg(`<path d="M7 3h12l6 6v20H7z" fill="#fff" stroke="#9aa3ad"/><path d="M19 3v6h6" fill="#e6eaef" stroke="#9aa3ad"/>${mark||`<path d="M10 14h12M10 18h12M10 22h8" stroke="${c}" stroke-width="1.6"/>`}`);
const IC={
 logo:svg('<path d="M4 28V15a12 12 0 0 1 24 0v13z" fill="#2b62b5"/><path d="M7 25v-9h8v9zM17 25v-9h8v9z" fill="#cfe1fb"/><path d="M7.3 13.5A9 9 0 0 1 15 6.1v7.4zM24.700 13.500A9 9 0 0 0 17 6.100v7.400z" fill="#fff"/>'),
 mail:svg('<rect x="3" y="7" width="26" height="19" rx="3" fill="#2a6fc4"/><path d="M3 10l13 9 13-9v-0a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3z" fill="#7fb4f0"/>'),
 chat:svg('<path d="M4 7a3 3 0 0 1 3-3h13a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-8l-5 4v-4a3 3 0 0 1-3-3z" fill="#6a4fb3"/><path d="M13 13h13a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3v4l-5-4h-8a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z" fill="#b7a5ea"/><path d="M14 18h10M14 21.500h6" stroke="#4b3590" stroke-width="1.700"/>'),
 folder:svg('<path d="M3 8a2 2 0 0 1 2-2h7l3 3h12a2 2 0 0 1 2 2v3H3z" fill="#d79a2b"/><path d="M3 12h26v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="#f3c65c"/>'),
 web:svg('<circle cx="16" cy="16" r="13" fill="#0f7f86"/><path d="M21.500 9.500l-3.700 8.300-7.300 4.700 3.700-8.300z" fill="#fff"/><path d="M21.500 9.500l-7.300 4.700 3.600 3.600z" fill="#e8694a"/>'),
 grid:svg('<rect x="4" y="4" width="24" height="24" rx="3" fill="#1b7a4b"/><path d="M8 9h16v14H8z" fill="#e6f4ec"/><path d="M8 13.500h16M8 18.300h16M13.300 9v14M18.700 9v14" stroke="#1b7a4b" stroke-width="1.300"/>'),
 rqs:svg('<rect x="4" y="5" width="24" height="22" fill="#123f5e"/><path d="M7 9h7v14H7zM18 9h7v14h-7z" fill="#d8d9d4"/><path d="M8.500 12h4M8.500 15h4M8.500 18h4M19.500 12h4M19.500 15h4M19.500 18h4" stroke="#123f5e"/><path d="M14 16h4" stroke="#ffd35c" stroke-width="2"/>'),
 day:svg('<circle cx="16" cy="16" r="12.500" fill="#3f63c9"/><path d="M10.500 16.500l4 4 7.500-8.500" fill="none" stroke="#fff" stroke-width="3"/>'),
 cal:svg('<rect x="4" y="5" width="24" height="23" rx="3" fill="#fff" stroke="#8fa0b5"/><path d="M4 8a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v3H4z" fill="#c1452f"/><path d="M9 15h4v4H9zM15 15h4v4h-4zM21 15h3v4h-3zM9 21h4v3H9z" fill="#9db2ca"/>'),
 note:svg('<rect x="6" y="4" width="20" height="25" rx="2" fill="#9fd0e6"/><path d="M6 9h20v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="#fff" stroke="#7fb2c9"/><path d="M10 14h12M10 18h12M10 22h7" stroke="#6b8797" stroke-width="1.500"/>'),
 term:svg('<rect x="3" y="5" width="26" height="22" rx="3" fill="#1c2024"/><path d="M8 12l4 4-4 4" fill="none" stroke="#fff" stroke-width="2"/><path d="M15 21h8" stroke="#fff" stroke-width="2"/>'),
 game:svg('<rect x="4" y="4" width="24" height="24" rx="3" fill="#97a6bd"/><path d="M8 8h7v7H8zM17 17h7v7h-7z" fill="#dfe6f0"/><path d="M18 14V8l6 2.500z" fill="#c1352b"/><circle cx="11.500" cy="20.500" r="3.500" fill="#26303d"/>'),
 set:svg('<circle cx="16" cy="16" r="9" fill="none" stroke="#5a6673" stroke-width="5"/><path d="M16 2v5M16 25v5M2 16h5M25 16h5M6 6l3.600 3.600M22.400 22.400L26 26M26 6l-3.600 3.600M9.600 22.400L6 26" stroke="#5a6673" stroke-width="4"/>'),
 calc:svg('<rect x="6" y="3" width="20" height="26" rx="3" fill="#46525f"/><rect x="9" y="6" width="14" height="6" fill="#cfe3d2"/><path d="M9 15h4v4H9zM14 15h4v4h-4zM19 15h4v9h-4zM9 20h4v4H9zM14 20h4v4h-4z" fill="#dbe1e7"/>'),
 pic:svg('<rect x="3" y="6" width="26" height="20" rx="2" fill="#fff" stroke="#8d98a5"/><path d="M5 23l7-8 5 5 4-4 6 7z" fill="#4e8f7a"/><circle cx="21" cy="12" r="2.500" fill="#e5b23c"/>'),
 bin:svg('<path d="M8 10h16l-1.800 18H9.800z" fill="#dfe7ee" stroke="#7d8b99"/><path d="M6 7h20v3H6zM13 4h6v3h-6z" fill="#9fb0c0"/><path d="M13 14l.5 10M19 14l-.5 10" stroke="#7d8b99" stroke-width="1.400"/>'),
 binf:svg('<path d="M10 9l4-6 5 2 4-1 1 6z" fill="#fff" stroke="#8d98a5"/><path d="M8 10h16l-1.800 18H9.800z" fill="#dfe7ee" stroke="#7d8b99"/><path d="M6 8.500h20V11H6z" fill="#9fb0c0"/><path d="M13 14l.5 10M19 14l-.5 10" stroke="#7d8b99" stroke-width="1.400"/>'),
 txt:page('#8d98a5'),doc:page('#2a6fc4'),arc:page('',"<path d='M13 3h3v3h-3zM16 6h3v3h-3zM13 9h3v3h-3zM16 12h3v3h-3z' fill='#b98a2b'/><rect x='12' y='17' width='8' height='7' rx='1' fill='#d79a2b'/><path d='M14 17v-2a2 2 0 0 1 4 0v2' fill='none' stroke='#8a6313' stroke-width='1.500'/>"),
 xls:page('',"<rect x='10' y='13' width='12' height='11' fill='#e6f4ec' stroke='#1b7a4b'/><path d='M10 16.700h12M10 20.300h12M16 13v11' stroke='#1b7a4b'/>")
};
const ln=d=>ink(`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`);
const LI={wifi:ln('M1.500 6a9.500 9.500 0 0 1 13 0M4 8.700a6 6 0 0 1 8 0M6.300 11.200a2.600 2.600 0 0 1 3.400 0M8 13.300v.1'),vol:ln('M2 6v4h2.500L8 13V3L4.500 6zM10.500 6a3 3 0 0 1 0 4M12.500 4a6 6 0 0 1 0 8'),bat:ln('M1.500 5h11v6h-11zM14 7v2M3.500 7v2M6 7v2M8.500 7v2'),sun:ln('M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M8 1.500V3M8 13v1.500M1.500 8H3M13 8h1.500M3.400 3.400l1 1M11.600 11.600l1 1M12.600 3.400l-1 1M4.400 11.600l-1 1'),power:ln('M8 1.500v6M4.500 4a5.500 5.500 0 1 0 7 0'),inbox:ln('M2 9l2-6h8l2 6v4H2zM2 9h3.500l1 2h3l1-2H14'),sent:ln('M14 2L2 7l5 2 2 5zM7 9l3-3'),draft:ln('M3 13l1-3 7-7 2 2-7 7zM9.500 4.500l2 2'),del:ln('M3 4.500h10M6 4.500V3h4v1.500M4.500 4.500l.5 9h6l.5-9'),junk:ln('M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2M4 4l8 8'),reply:ln('M6 4L2.500 7.500 6 11M2.500 7.500H9a4 4 0 0 1 4 4V13'),flag:ln('M4 14V2.500h8L10 6l2 3.500H4'),plus:ln('M8 3v10M3 8h10'),back:ln('M9.500 3l-5 5 5 5'),fwd:ln('M6.500 3l5 5-5 5'),up:ln('M8 13V3M4 7l4-4 4 4'),home:ln('M2.500 7.500L8 3l5.500 4.500M4 7v6h8V7'),ref:ln('M13 8a5 5 0 1 1-1.500-3.600M13 2v3h-3'),save:ln('M3 3h8l2 2v8H3zM5.500 3v3h4V3M5 13V9h6v4'),desk:ln('M2 3h12v8H2zM6 14h4M8 11v3'),down:ln('M8 2v8M4.500 7L8 10.500 11.500 7M3 13.500h10'),drive:ln('M2 9l2-5h8l2 5v4H2zM2 9h12M11 11h.5'),docs:ln('M4 2h5l3 3v9H4zM9 2v3h3'),user:ln('M8 2.500a2.700 2.700 0 1 0 0 5.400 2.700 2.700 0 0 0 0-5.400M3 13.500a5 5 0 0 1 10 0'),lock:ln('M4 7h8v6H4zM5.500 7V5a2.500 2.500 0 0 1 5 0v2'),bell:ln('M4 11V7a4 4 0 0 1 8 0v4l1 1.500H3zM7 14h2'),full:ln('M2.500 6V2.500H6M10 2.500h3.500V6M13.500 10v3.500H10M6 13.500H2.500V10'),fan:ln('M8 8c0-4 4-6 4-3s-2 3-4 3c4 0 6 4 3 4s-3-2-3-4c0 4-4 6-4 3s2-3 4-3C4 8 2 4 5 4s3 2 3 4')};

/* ---------- wallpaper: one more figure each time, and a little closer each day ---------- */
function ridge(x,l){return l.y+Math.sin(x/l.a+l.p)*l.h+Math.sin(x/l.a*2.7+l.p*3)*l.h*.32+Math.sin(x/l.a*6.1)*l.h*.07}
const LY=[{y:470,h:58,a:210,p:.4},{y:540,h:44,a:260,p:2.2},{y:610,h:34,a:300,p:4.1},{y:712,h:30,a:340,p:1.1},{y:800,h:26,a:300,p:3.4}];
const SKIN={ridge:{n:'Ridge',sky:['#5f8fb0','#c4dae2','#ecebdf'],c:['#8fadc0','#6f93aa','#4f778f','#325a70','#1b3a4b'],m:'#e8f1f2',f:'#16303e',s:'#fff6df'},
 dusk:{n:'Dusk',sky:['#2b3550','#8a6f86','#e0a98c'],c:['#8b6a80','#6b5470','#4d415d','#342f49','#1f2034'],m:'#f0c6ab',f:'#12131f',s:'#ffd9a8'},
 night:{n:'Night',sky:['#0a1120','#16243a','#2a3d55'],c:['#22354a','#1b2b3e','#152233','#0f1a28','#0a121d'],m:'#5b7a99',f:'#04070c',s:'#dfe8f2'},
 snow:{n:'Snow',sky:['#b9c4cf','#dde4ea','#f3f5f6'],c:['#dfe6ec','#cfd9e2','#bccad6','#a7b8c7','#8ea3b5'],m:'#ffffff',f:'#2b3a47',s:'#ffffff'}};
const DAWN={sky:['#6f86ad','#f3c9a0','#fbe3bd'],c:['#c98a6b','#a8675c','#7c4a52','#523544','#2c2233'],m:'#ffe5c4',f:'#2a1d28',s:'#fff6df'};
const BODY='M-9 0L-8-44C-14-50-15-62-14-74C-13-81-6-82-3-84L3-84C6-82 13-81 14-74C15-62 14-50 8-44L9 0L2 0L0-38L-2 0z';
/* how close they have come: 0 on Monday, 4 on Friday, a little more when you aren't looking */
const level=()=>!S||F('won')?0:[0,0,.8,1.8,2.7,3.6][S.day]+(S.near||0)*.2;
let wn=0;
function wallpaper(n=1,dawn=false,L=0){
 const k=dawn?DAWN:SKIN[S?.bg]||SKIN.ridge,c=k.c,u='w'+(++wn);
 const path=l=>{let d='M0 900';for(let x=0;x<=1600;x+=16)d+=`L${x} ${ridge(x,l).toFixed(1)}`;return d+'L1600 900z'};
 const far=[1012,1060,948,1106,900,1150,858],mid=[1120,1010,1230,900,1330,820,1410],A=[],B=[];
 for(let i=0;i<Math.min(n,7);i++){const v=clamp(L-i*.55,0,4);let x,y,h;
  if(v<1.5){x=far[i]+v*16;y=ridge(x,LY[3])+2;h=27+v*13+(i*37%5-2)}
  else if(v<2.5){x=mid[i];y=ridge(x,LY[4])+4;h=70+(v-1.5)*70}
  else if(v<3.4){x=[1190,1040,1330,900,1440,760,1500][i];y=930;h=250+(v-2.5)*180}
  else{x=1385;y=1240+(v-3.4)*180;h=640+(v-3.4)*330}
  (v<1.5?A:B).push([h,`<g transform="translate(${x} ${y.toFixed(1)}) scale(${(h/100).toFixed(3)})"><path d="${BODY}"/><ellipse cy="-91" rx="5.6" ry="7.4"/></g>`])}
 const G=q=>`<g fill="${k.f}">${q.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('')}</g>`;
 return ink(`<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.sky[0]}"/><stop offset=".5" stop-color="${k.sky[1]}"/><stop offset=".65" stop-color="${k.sky[2]}"/></linearGradient><linearGradient id="${u}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.m}" stop-opacity="0"/><stop offset="1" stop-color="${k.m}" stop-opacity=".62"/></linearGradient></defs><rect width="1600" height="900" fill="url(#${u}s)"/><circle cx="1130" cy="${dawn?330:400}" r="${dawn?64:44}" fill="${k.s}" opacity="${dawn?1:.7}"/>`+
 LY.map((l,i)=>`${i===4?G(A):''}<path d="${path(l)}" fill="${c[i]}"/>${i<4?`<rect y="${l.y+10}" width="1600" height="${i===3?80:120}" fill="url(#${u}m)" opacity="${.75-i*.17}"/>`:''}`).join('')+G(B)+'</svg>')}
function drawWall(){$('#wall').innerHTML=wallpaper(figures(),!!S?.flags.won,level())}
/* they only move when the desktop is covered */
function unseen(){if(S&&playing&&S.day>1&&!F('won')&&(S.near||0)<3&&Math.random()<.6){S.near=(S.near||0)+1;drawWall();save()}}

/* ---------- window manager ---------- */
const APPS={},WM={list:[],z:10,cur:null};
const PIN=['files','web','mail','chat','vm','phone','rqs','grid','day'];
const area=()=>({w:innerWidth,h:innerHeight-48});
function openApp(id,args={}){
 closeFly();const A=APPS[id];if(!A)return;const key=args.key||id;let w=WM.list.find(w=>w.app===id&&w.key===key);
 if(w){w.args=args;w.el.classList.remove('min');focusWin(w);A.again?.(w,args);return w}
 const a=area(),small=a.w<760,n=WM.list.length%6;
 w={app:id,key,args,off:[],A};w.el=h(`<section class="win" role="dialog" aria-label="${esc(A.name)}"><div class="tb">${IC[A.icon]}<b></b><button class="mn" aria-label="Minimize"><i></i></button><button class="mx" aria-label="Maximize"><i></i></button><button class="x" aria-label="Close"><i></i></button></div><div class="wb"></div><div class="rz e"></div><div class="rz w"></div><div class="rz s"></div><div class="rz se"></div></section>`);
 w.body=$('.wb',w.el);const W=Math.min(A.w||800,a.w-20),H=Math.min(A.h||540,a.h-16);
 Object.assign(w.el.style,{width:W+'px',height:H+'px',left:clamp((a.w-W)/2+(n-2)*26,4,Math.max(4,a.w-W-4))+'px',top:clamp((a.h-H)/2+(n-2)*22,4,Math.max(4,a.h-H-4))+'px'});
 w.title=t=>$('.tb b',w.el).textContent=t;w.title(A.name);w.on=(e,f)=>w.off.push(on(e,f));
 $('#wins').append(w.el);WM.list.push(w);if(small)maxWin(w,true);
 w.el.addEventListener('pointerdown',()=>focusWin(w),true);
 const T=$('.tb',w.el);T.addEventListener('dblclick',e=>e.target.closest('button')||maxWin(w));T.addEventListener('pointerdown',e=>drag(w,e));
 $('.mn',T).onclick=()=>minWin(w);$('.mx',T).onclick=()=>maxWin(w);$('.x',T).onclick=()=>closeWin(w);
 $$('.rz',w.el).forEach(r=>r.addEventListener('pointerdown',e=>resize(w,e,r.classList[1])));
 A.open(w,args);focusWin(w);return w}
function focusWin(w){const ae=document.activeElement;if(ae&&ae!==document.body&&ae.closest('.win')&&!w.el.contains(ae))ae.blur();if(WM.cur===w&&!w.el.classList.contains('min'))return;WM.cur=w;w.el.style.zIndex=++WM.z;WM.list.forEach(v=>v.el.classList.toggle('on',v===w));drawBar()}
function topWin(){const v=WM.list.filter(w=>!w.el.classList.contains('min')).sort((a,b)=>b.el.style.zIndex-a.el.style.zIndex)[0];WM.cur=null;v?focusWin(v):drawBar()}
function minWin(w){w.el.classList.add('min');topWin()}
function closeWin(w,force){if(!force&&w.guard&&!w.guard())return;w.off.forEach(f=>f());w.el.remove();WM.list=WM.list.filter(v=>v!==w);topWin()}
function maxWin(w,to){const e=w.el,m=to??!e.classList.contains('max');if(m&&!w.prev)w.prev=['left','top','width','height'].map(k=>e.style[k]);e.classList.toggle('max',m);if(m)unseen();if(m)Object.assign(e.style,{left:0,top:0,width:'100%',height:'calc(100% - 48px)'});else if(w.prev){['left','top','width','height'].forEach((k,i)=>e.style[k]=w.prev[i]);w.prev=null}}
function drag(w,e){if(e.button||e.target.closest('button'))return;const el=w.el;let sx=e.clientX,sy=e.clientY,r=el.getBoundingClientRect(),moved=0,zone=null;const T=$('.tb',el);T.setPointerCapture(e.pointerId);
 const mv=v=>{if(!moved&&Math.hypot(v.clientX-sx,v.clientY-sy)<5)return;if(!moved&&el.classList.contains('max')){const f=v.clientX/innerWidth;maxWin(w,false);const nw=el.offsetWidth;r={left:v.clientX-nw*f,top:0};sx=v.clientX;sy=v.clientY}moved=1;el.style.left=r.left+v.clientX-sx+'px';el.style.top=clamp(r.top+v.clientY-sy,0,innerHeight-80)+'px';
  const a=area();zone=v.clientY<4?'t':v.clientX<4?'l':v.clientX>a.w-5?'r':null;const s=$('#snap');s.hidden=!zone;if(zone)Object.assign(s.style,{left:zone==='r'?'50%':'4px',top:'4px',width:zone==='t'?'calc(100% - 8px)':'calc(50% - 6px)',height:a.h-8+'px'})};
 const up=()=>{T.removeEventListener('pointermove',mv);T.removeEventListener('pointerup',up);T.removeEventListener('pointercancel',up);$('#snap').hidden=true;if(zone==='t')maxWin(w,true);else if(zone){const a=area();Object.assign(el.style,{left:zone==='l'?0:a.w/2+'px',top:0,width:a.w/2+'px',height:a.h+'px'})}};
 T.addEventListener('pointermove',mv);T.addEventListener('pointerup',up);T.addEventListener('pointercancel',up)}
function resize(w,e,d){e.preventDefault();const el=w.el,r=el.getBoundingClientRect(),sx=e.clientX,sy=e.clientY,t=e.target;t.setPointerCapture(e.pointerId);
 const mv=v=>{const dx=v.clientX-sx,dy=v.clientY-sy;if(d==='w'){const nw=Math.max(320,r.width-dx);el.style.width=nw+'px';el.style.left=r.right-nw+'px'}else{if(d!=='s')el.style.width=Math.max(320,r.width+dx)+'px';if(d!=='e')el.style.height=Math.max(180,r.height+dy)+'px'}};
 const up=()=>{t.removeEventListener('pointermove',mv);t.removeEventListener('pointerup',up)};t.addEventListener('pointermove',mv);t.addEventListener('pointerup',up)}

/* ---------- taskbar, start, flyouts ---------- */
function drawBar(){const run=[...new Set(WM.list.map(w=>w.app))],ids=[...PIN.filter(i=>!APPS[i].cond||APPS[i].cond()),...run.filter(i=>!PIN.includes(i))];
 const nb={mail:S?S.mail.filter(m=>m.f==='inbox'&&!m.read).length:0,chat:S?Object.values(S.unread).reduce((a,b)=>a+b,0):0,vm:S?(S.vm||[]).filter(v=>!v.read).length:0,phone:S?.ph?Object.values(S.ph.un).reduce((a,b)=>a+b,0)+(S.ph.missed||0):0};
 $('#bar-mid').innerHTML=`<button class="tk" data-start aria-label="Start">${IC.logo}</button>`+ids.map(i=>`<button class="tk ${run.includes(i)?'run':''} ${WM.cur?.app===i?'on':''}" data-app="${i}" aria-label="${APPS[i].name}">${IC[APPS[i].icon]}${nb[i]?`<span class="n">${nb[i]}</span>`:''}<span class="tip">${APPS[i].name}</span></button>`).join('')}
function drawClock(){const t=$('#bar-end .ck');if(t&&S)t.innerHTML=`${nowText()}<br>10/${dateNo(S.day)}/2026`}
function drawEnd(){$('#bar-end').innerHTML=`<button class="tq" data-qs aria-label="Network, sound and battery">${LI.wifi}${LI.vol}${LI.bat}</button><button data-ntf aria-label="Clock and notifications"><span class="ck"></span></button>`;drawClock()}
const NTF=[];
let flyOpen=null;
function closeFly(){$('#fly').innerHTML='';flyOpen=null}
function toggleFly(id,html,wire){if(flyOpen===id)return closeFly();closeFly();const f=h(html);$('#fly').append(f);flyOpen=id;wire(f)}
function startMenu(){toggleFly('start',`<div class="fly" id="start"><input id="ssearch" placeholder="Search for apps, files and settings" aria-label="Search" autocomplete="off"><div id="sres"></div><div class="sfoot"><button data-u><span class="av" style="background:#4a6b8a">${esc(ini(S.name))}</span>${esc(S.name)}</button><button data-out>${LI.power}Clock out</button></div></div>`,f=>{
 const res=$('#sres',f),q=$('#ssearch',f);const all=Object.keys(APPS).filter(k=>!APPS[k].cond||APPS[k].cond());
 const draw=()=>{const s=q.value.trim().toLowerCase();if(!s){res.innerHTML=`<h3>Pinned</h3><div class="sgrid">${all.map(k=>`<button data-app="${k}">${IC[APPS[k].icon]}${APPS[k].name}</button>`).join('')}</div>`;return}
  const a=all.filter(k=>APPS[k].name.toLowerCase().includes(s)||(APPS[k].kw||'').includes(s)),fl=allFiles().filter(x=>x.name.toLowerCase().includes(s)&&x.dir!=='bin');
  res.innerHTML='<h3>Best match</h3>'+(a.map(k=>`<button class="srow" data-app="${k}">${IC[APPS[k].icon]}<span>${APPS[k].name}<small>App</small></span></button>`).join('')+fl.map(x=>`<button class="srow" data-file="${x.id}">${IC[x.ic]}<span>${esc(x.name)}<small>${DIRS[x.dir].n}</small></span></button>`).join('')||`<p style="padding:8px 12px;color:var(--mut)">No results for “${esc(q.value)}”</p>`)};
 draw();q.oninput=draw;q.onkeydown=e=>{if(e.key==='Enter')$('[data-app],[data-file]',res)?.click()};q.focus();
 f.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.app)openApp(b.dataset.app);else if(b.dataset.file){closeFly();openFile(b.dataset.file)}else if('out'in b.dataset){closeFly();clockOut()}else openApp('set',{tab:'acct'})}})}
function quick(){toggleFly('qs',`<div class="fly fr"><div class="qs"><div><button class="on" aria-label="Wi-Fi">${LI.wifi}</button><span>OP-Corp</span></div><div><button data-hum aria-label="Office sounds">${LI.fan}</button><span>Room tone</span></div><div><button data-full aria-label="Full screen">${LI.full}</button><span>Full screen</span></div><div><button data-dnd aria-label="Do not disturb">${LI.bell}</button><span>Do not disturb</span></div><div><button data-app="cam" ${APPS.cam.cond()?'':'disabled'} aria-label="Cameras">${LI.desk}</button><span>Cameras</span></div><div><button data-app="set" aria-label="Settings">${LI.sun}</button><span>Settings</span></div></div><label class="sl">${LI.sun}<input id="qb" type="range" min="40" max="100" value="${S.bright}" aria-label="Brightness"></label><label class="sl">${LI.vol}<input id="qv" type="range" min="0" max="100" value="${S.vol}" aria-label="Volume"></label><div class="shr"><claude-comment></claude-comment><claude-share></claude-share></div></div>`,f=>{
 const u=$('[data-hum]',f);u.classList.toggle('on',S.hum);u.onclick=()=>{S.hum=!S.hum;audio();setHum();u.classList.toggle('on',S.hum);save()};$('[data-full]',f).onclick=fullScreen;const dn=$('[data-dnd]',f);dn.classList.toggle('on',!!S.dnd);dn.onclick=()=>{S.dnd=!S.dnd;dn.classList.toggle('on',S.dnd);save()};$$('[data-app]',f).forEach(b=>b.onclick=()=>openApp(b.dataset.app));
 $('#qb',f).oninput=e=>{S.bright=+e.target.value;bright();save()};$('#qv',f).oninput=e=>{S.vol=+e.target.value;setVol();save()};$('#qv',f).onchange=()=>snd.ok()})}
const bright=()=>$('#dim').style.opacity=(100-S.bright)/130;
function fullScreen(){try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()?.catch(()=>{})}catch{}}
function monthGrid(){let o='';'Su Mo Tu We Th Fr Sa'.split(' ').forEach(d=>o+=`<span>${d}</span>`);[27,28,29,30].forEach(d=>o+=`<span class="o">${d}</span>`);for(let d=1;d<=31;d++)o+=`<span class="${d===dateNo(S.day)?'t':''}">${d}</span>`;return o}
function notifFly(){toggleFly('ntf',`<div class="fly fr"><h3 style="font-size:14px;margin-bottom:10px">Notifications</h3><div style="max-height:220px;overflow:auto">${NTF.slice(-8).reverse().map((n,i)=>`<button class="nt" data-i="${NTF.length-1-i}"><b>${esc(n.t)}</b>${esc(n.p)}</button>`).join('')||'<p style="color:var(--mut)">No new notifications</p>'}</div><h3 style="font-size:14px;margin:16px 0 8px">October 2026</h3><div class="cal">${monthGrid()}</div></div>`,f=>{f.onclick=e=>{const b=e.target.closest('.nt');if(b){closeFly();NTF[b.dataset.i].go?.()}}})}
function toast(app,t,p,go,ms=5200){NTF.push({t,p,go});if(S?.dnd)return;const A=APPS[app]||{name:'System',icon:'logo'};const el=h(`<div class="toast" role="status">${IC[A.icon]}<small>${A.name}</small><button aria-label="Dismiss" data-x>×</button><b>${esc(t)}</b><p>${esc(p)}</p></div>`);
 const kill=()=>{el.classList.add('bye');setTimeout(()=>el.remove(),220)};el.onclick=e=>{kill();if(!e.target.closest('[data-x]'))go?.()};const T=$('#toasts');T.append(el);while(T.children.length>2)T.firstChild.remove();setTimeout(kill,ms)}

/* ---------- dialogs ---------- */
function dlg(t,p,btns=['OK'],input){return new Promise(res=>{const m=h(`<div class="mdl"><div class="dlg" role="alertdialog" aria-label="${esc(t)}"><div><h2>${esc(t)}</h2><p>${esc(p)}</p>${input?`<input class="in" id="dlgin" placeholder="${esc(input)}" aria-label="${esc(input)}" autocomplete="off" spellcheck="false">`:''}</div><footer>${btns.map((b,i)=>`<button class="btn ${i?'':'p'}" data-i="${i}">${esc(b)}</button>`).join('')}</footer></div></div>`);$('#desk').append(m);const i=$('#dlgin',m);
 const done=k=>{const v=i?.value;m.remove();res(input?(k?null:v):k)};m.onclick=e=>{const b=e.target.closest('[data-i]');if(b)done(+b.dataset.i)};m.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&i){e.preventDefault();done(0)}if(e.key==='Escape')done(btns.length-1)};(i||$('.btn',m)).focus()})}

/* ---------- desktop ---------- */
const ini=n=>n.split(/\s+/).map(x=>x[0]||'').join('').slice(0,2).toUpperCase();
const cellAt=()=>{const b=$('#icons'),w=90,h=96;return{w,h,C:Math.max(1,Math.floor(b.clientWidth/w)),R:Math.max(1,Math.floor(b.clientHeight/h))}};
function deskItems(){return[['app','bin',S.flags.binOpen||!binHas()?'bin':'binf','Recycle Bin'],...['mail','chat','web','rqs'].map(a=>['app',a,APPS[a].icon,APPS[a].name]),...allFiles().filter(f=>f.dir==='desk').map(f=>['file',f.id,f.ic,f.name]),['app','game','game','Clearfield'],['app','paint','paint','Sketch'],['app','board','board','Corkboard'],...(has('cams')?[['app','cam','cam','Sightline']]:[]),...(S.ph.on?[['app','phone','phone','Phone']]:[])]}
function drawIcons(){if(!S)return;const g=cellAt(),used=new Set,it=deskItems(),P0=S.pos||{};const spot={};it.forEach(i=>{const p=P0[i[1]];if(p&&p[0]<g.C&&p[1]<g.R&&!used.has(p+'')){used.add(p+'');spot[i[1]]=p}});let n=0;it.forEach(i=>{if(spot[i[1]])return;while(used.has([Math.floor(n/g.R),n%g.R]+''))n++;spot[i[1]]=[Math.floor(n/g.R),n%g.R];used.add(spot[i[1]]+'')});
 $('#icons').innerHTML=it.map(([k,id,ic,n])=>`<button class="dicon" data-${k}="${esc(id)}" style="left:${spot[id][0]*g.w}px;top:${spot[id][1]*g.h}px">${IC[ic]}<span>${esc(n)}</span></button>`).join('')}
let dragged=0;
function iconDrag(e){const b=e.target.closest('.dicon');if(!b||e.button)return;const x=e.clientX,y=e.clientY,l=b.offsetLeft,t=b.offsetTop;let mv=false;const m=v=>{if(!mv&&Math.hypot(v.clientX-x,v.clientY-y)<7)return;mv=true;b.style.left=l+v.clientX-x+'px';b.style.top=t+v.clientY-y+'px';b.style.opacity=.75;b.style.zIndex=9},u=()=>{removeEventListener('pointermove',m);removeEventListener('pointerup',u);if(!mv)return;dragged=Date.now();const g=cellAt(),c=[clamp(Math.round(b.offsetLeft/g.w),0,g.C-1),clamp(Math.round(b.offsetTop/g.h),0,g.R-1)],all=$$('.dicon').filter(z=>z!==b);const pos=S.pos??={};all.forEach(z=>pos[z.dataset.app||z.dataset.file]=[Math.round(z.offsetLeft/g.w),Math.round(z.offsetTop/g.h)]);if(!Object.entries(pos).some(([k,p])=>k!==(b.dataset.app||b.dataset.file)&&p+''===c+''))pos[b.dataset.app||b.dataset.file]=c;save();drawIcons()};addEventListener('pointermove',m);addEventListener('pointerup',u)}
function props(id,app){if(app)return dlg(app==='bin'?'Recycle Bin':APPS[app].name,`Type: Shortcut\nCreated by: ${app==='cam'?'(random)':'servicedesk'}\nModified: 10/02/2026 3:40 PM`);const f=allFiles().find(f=>f.id===id);if(f)dlg(f.name,`Type: ${f.type||{txt:'Text document',xls:'Gridwork sheet',pic:'Image',arc:'Locked archive'}[f.ic]}\nSize: ${f.size}\nCreated by: ${f.dv||f.id==='minutes'?'d.voss':id.startsWith('n:')?S.name:'servicedesk'}\nModified: ${f.dv||f.id==='minutes'||(id==='n:notes.txt'&&S.day>2)?`10/${dateNo(S.day)}/2026 4:14 AM`:'10/02/2026 3:40 PM'}\nLast opened by: ${S.day>2&&(f.dv||id.startsWith('n:'))?S.name+', 4:14 AM':S.name}`)}
function fileMenu(x,y,id,app){const own=id?.startsWith('n:')&&id.slice(2);ctxMenu(x,y,[['Open',()=>app?openApp(app==='bin'?'files':app,app==='bin'?{dir:'bin'}:{}):openFile(id)],...(own?[null,['Rename',async()=>{let v=await dlg('Rename '+own,'Type a new name.',['Rename','Cancel'],own);v=v?.trim();if(!v||v===own)return;if(!/\.txt$/i.test(v))v+='.txt';if(S.notes[v]!=null)return dlg('That name is taken','Choose a different name.');S.notes[v]=S.notes[own];delete S.notes[own];save();emit('files')}],['Delete',()=>dlg('Delete '+own+'?','It will be deleted for good.',['Delete','Cancel']).then(r=>{if(!r){WM.list.filter(w=>w.key==='n:'+own).forEach(w=>closeWin(w,true));delete S.notes[own];save();emit('files')}})]]:id?[null,['Delete',()=>{snd.err();dlg('You can’t delete this file',allFiles().find(f=>f.id===id)?.dv?'It is open on another computer.\n\nOpen by: '+S.name:'It is managed by IT.')}]]:[]),null,['Properties',()=>props(id,app)]])}
function ctxMenu(x,y,items){const c=$('#ctx');c.innerHTML=items.map((i,k)=>i?`<button data-k="${k}">${esc(i[0])}</button>`:'<hr>').join('');c.hidden=false;c.style.left=Math.min(x,innerWidth-c.offsetWidth-6)+'px';c.style.top=Math.min(y,innerHeight-c.offsetHeight-54)+'px';c.onclick=e=>{const b=e.target.closest('button');if(b){c.hidden=true;items[b.dataset.k][1]()}}}
function wireDesk(){
 $('#bar').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('start'in d)return startMenu();if('qs'in d)return quick();if('ntf'in d)return notifFly();
  const w=WM.list.filter(w=>w.app===d.app).sort((a,b)=>b.el.style.zIndex-a.el.style.zIndex)[0];closeFly();if(!w)openApp(d.app);else if(WM.cur===w)minWin(w);else{w.el.classList.remove('min');focusWin(w)}};
 const ic=$('#icons');let last=0,lid='';ic.addEventListener('click',e=>{const b=e.target.closest('.dicon');if(!b||Date.now()-dragged<250)return;$$('.sel1').forEach(x=>x.classList.remove('sel1'));b.classList.add('sel1');const id=b.dataset.app||b.dataset.file,n=Date.now();
  if((lid===id&&n-last<550)||e.detail===0||matchMedia('(pointer:coarse)').matches){b.dataset.app?openApp(b.dataset.app==='bin'?'files':b.dataset.app,b.dataset.app==='bin'?{dir:'bin'}:{}):openFile(b.dataset.file);last=0}else{last=n;lid=id}});
 ic.addEventListener('pointerdown',iconDrag);addEventListener('resize',()=>S&&playing&&drawIcons());const D=$('#desk');D.addEventListener('pointerdown',e=>{if(!e.target.closest('#fly,#bar'))closeFly();if(!e.target.closest('#ctx'))$('#ctx').hidden=true;
  if(e.target.closest('#wall,#desk>#icons')&&!e.target.closest('.dicon')){if(WM.cur){WM.cur=null;WM.list.forEach(v=>v.el.classList.remove('on'));drawBar()}$$('.sel1').forEach(x=>x.classList.remove('sel1'));if(e.button)return;const m=$('#marquee'),x=e.clientX,y=e.clientY;const mv=v=>{m.hidden=false;const L=Math.min(x,v.clientX),T=Math.min(y,v.clientY),W=Math.abs(v.clientX-x),H=Math.abs(v.clientY-y);Object.assign(m.style,{left:L+'px',top:T+'px',width:W+'px',height:H+'px'});$$('.dicon').forEach(i=>{const r=i.getBoundingClientRect();i.classList.toggle('sel1',r.left<L+W&&r.right>L&&r.top<T+H&&r.bottom>T)})};const up=()=>{m.hidden=true;removeEventListener('pointermove',mv);removeEventListener('pointerup',up)};addEventListener('pointermove',mv);addEventListener('pointerup',up)}});
 D.addEventListener('contextmenu',e=>{if(e.target.closest('input,textarea,.sel,.mbody'))return;e.preventDefault();const di=e.target.closest('.dicon'),fr=e.target.closest('.ft tr.f[data-id]');if(di)return fileMenu(e.clientX,e.clientY,di.dataset.file,di.dataset.app);if(fr)return fileMenu(e.clientX,e.clientY,fr.dataset.id);if(e.target.closest('.win,#bar,.fly'))return;ctxMenu(e.clientX,e.clientY,[['Refresh',()=>drawIcons()],['New text document',newDoc],null,['Full screen',fullScreen],['Personalize',()=>openApp('set',{tab:'look'})],['Open Command',()=>openApp('term')]])})}
