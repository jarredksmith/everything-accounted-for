"use strict";
/* ======================================================================
   VOICES, RINGER AND MICROPHONE
   VO.say(who, lines)  recorded clip if there is one (voicebank.js), else a
                       spoken voice of the right kind, else silence.
   SFX                 the phone's own sounds, at full volume.
   MIC                 turns what the player says into text.
   ====================================================================== */
const VOWHO={ // how each person should sound when a line was not recorded
 theo:{g:'m',p:1,r:1.020},grant:{g:'m',p:.72,r:.86},walter:{g:'m',p:.82,r:.88},marcy:{g:'f',p:1.120,r:1.080},priya:{g:'f',p:1.050,r:1.080},lorna:{g:'f',p:.86,r:.92},dara:{g:'f',p:.96,r:.9},client:{g:'f',p:.8,r:.76}};
const VOX=(()=>{const mk=()=>{const a=new Audio();a.preload='auto';a.setAttribute('playsinline','');return a},ch={ring:mk(),voice:mk(),alert:mk()};
 const HUSH='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';let open=false;
 const vol=()=>S&&S.vol!=null?Math.min(1,.25+S.vol/80)*(S.vol?1:0):1;
 const mode=m=>{try{if(navigator.audioSession)navigator.audioSession.type=m}catch{}};
 /* phones only let sound start on its own if these players were first used during a tap */
 const unlock=()=>{if(open)return;open=true;mode('playback');for(const k in ch){const a=ch[k];if(!a.src){a.src=HUSH;a.play().catch(()=>{open=false})}}};
 const play=(a,src,{loop=false,v=1}={})=>{a.loop=loop;a.volume=Math.min(1,vol()*v);a.src=src;a.currentTime=0;return a.play()};
 return{ch,unlock,mode,play,vol}})();
addEventListener('pointerup',()=>VOX.unlock(),{capture:true,passive:true});addEventListener('keydown',()=>VOX.unlock(),{capture:true});
const SFX={ringing:false,
 ring(on){if(on===this.ringing)return;this.ringing=on;const a=VOX.ch.ring;if(on)VOX.play(a,'snd/ring.mp3',{loop:true}).catch(()=>{});else{a.pause();a.loop=false}},
 loop(n){VOX.play(VOX.ch.ring,`snd/${n}.mp3`,{loop:true,v:.7}).catch(()=>{})},still(){if(!this.ringing)VOX.ch.ring.pause()},
 alert(n){VOX.play(VOX.ch.alert,`snd/${n}.mp3`).catch(()=>{})},
 tap(n,v=1){const a=new Audio(`snd/${n}.mp3`);a.volume=Math.min(1,VOX.vol()*v);a.play().catch(()=>{})},
 dtmf(k){const i='123456789*0#'.indexOf(k);if(i<0)return;const g=.5/((S?.vol??60)/60||1);tone([697,770,852,941][i/3|0],0,.16,g*.5);tone([1209,1336,1477][i%3],0,.16,g*.4)}};
const VO=(()=>{let run=0;const norm=s=>String(s).toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const clip=(who,t)=>{const k=norm(t),b=VOB[who]?.[k];return b};
 const done=(a,id)=>new Promise(r=>{const end=()=>{a.onended=a.onerror=a.onpause=null;r()};a.onended=end;a.onerror=end;const iv=setInterval(()=>{if(id!==run||a.ended){clearInterval(iv);end()}},120)});
 const file=async(src,id)=>{const a=VOX.ch.voice;try{await VOX.play(a,src)}catch{return false}await done(a,id);return true};
 let picked={};const pick=g=>{const L=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));if(!L.length)return null;const M=/\b(aaron|alex|arthur|daniel|evan|nathan|tom|fred|rishi|gordon|guy|davis|andrew|brian|christopher|eric|roger|steffan|david|mark|ryan|male)\b/i,F=/female|samantha|ava|allison|susan|zoe|joelle|nicky|karen|moira|tessa|serena|aria|jenny|michelle|zira|emma|ana|google us english/i,us=v=>/en[-_]US/i.test(v.lang)?0:1,q=v=>/premium|enhanced|natural|neural/i.test(v.name)?0:1;return L.filter(v=>g==='m'?M.test(v.name)&&!/female/i.test(v.name):F.test(v.name)).sort((a,b)=>us(a)-us(b)||q(a)-q(b))[0]||null};
 const synth=(who,t,id)=>new Promise(r=>{if(!window.speechSynthesis)return r(false);const w=VOWHO[who]||VOWHO.client,u=new SpeechSynthesisUtterance(t),v=picked[w.g]??=pick(w.g);if(v)u.voice=v;u.lang='en-US';u.pitch=v?w.p:w.g==='m'?.55:1.150;u.rate=w.r;u.volume=VOX.vol();let ok=false;const iv=setInterval(()=>{if(id!==run){speechSynthesis.cancel();end()}},150),to=setTimeout(()=>end(),2500+t.length*110),end=()=>{clearInterval(iv);clearTimeout(to);r(ok)};u.onend=()=>{ok=true;end()};u.onerror=end;speechSynthesis.speak(u)});
 const say=async(who,lines,{gap=260}={})=>{const id=++run;VOX.mode('playback');for(const t of[].concat(lines)){if(id!==run)return false;if(!/[a-z0-9]/i.test(t))continue;const c=clip(who,t);let ok=false;if(c)ok=await file(`voice/${c}.mp3`,id);else if(window.HOST?.voice){const src=await HOST.voice(who,t).catch(()=>null);if(id!==run)return false;if(src)ok=await file(src,id)}if(!ok&&!c&&id===run)ok=await synth(who,t,id);if(id===run)await new Promise(r=>setTimeout(r,ok?gap:Math.min(5200,700+t.length*55)))}return id===run};
 return{say,stop(){run++;VOX.ch.voice.pause();try{speechSynthesis?.cancel()}catch{}},has:clip}})();
try{speechSynthesis?.getVoices()}catch{}
/* ---------- listening ---------- */
const MIC=(()=>{let cur=null;const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let dead=false;
 const viaBrowser=h=>{const r=new SR();let fin='',seen=false;r.lang='en-US';r.interimResults=true;r.continuous=false;r.onresult=e=>{let t='';for(const x of e.results)t+=x[0].transcript;seen=true;h.part?.(t);if(e.results[e.results.length-1].isFinal)fin=t};r.onerror=e=>{if(['not-allowed','service-not-allowed','audio-capture'].includes(e.error)){dead=true;cur=null;h.fail?.(e.error)}};r.onend=()=>{const mine=cur?.r===r;if(mine)cur=null;if(dead)return;h.end?.(fin.trim(),seen)};r.start();return{r,stop(){try{r.stop()}catch{}},drop(){r.onend=r.onresult=r.onerror=null;try{r.abort()}catch{}}}};
 /* on the hosted site: record until the player stops talking, then have it written down */
 const viaHost=h=>{let st=null,rec=null,iv=null,gone=false,ac=null;const parts=[],stopAll=()=>{clearInterval(iv);st?.getTracks().forEach(t=>t.stop());ac?.close().catch(()=>{});VOX.mode('playback')};const o={stop(){if(rec?.state==='recording')rec.stop();else{gone=true;stopAll()}},drop(){gone=true;try{rec?.stop()}catch{}stopAll()}};
  (async()=>{try{VOX.mode('play-and-record');st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){dead=true;cur=null;VOX.mode('playback');return h.fail?.(e.name)}if(gone)return stopAll();
   const ty=['audio/webm;codecs=opus','audio/mp4','audio/ogg'].find(t=>MediaRecorder.isTypeSupported?.(t));rec=new MediaRecorder(st,ty?{mimeType:ty}:{});rec.ondataavailable=e=>e.data.size&&parts.push(e.data);
   ac=new(window.AudioContext||window.webkitAudioContext)();const an=ac.createAnalyser();an.fftSize=1024;ac.createMediaStreamSource(st).connect(an);const b=new Float32Array(1024);let floor=.012,talk=0,last=Date.now(),t0=Date.now();
   rec.onstop=async()=>{stopAll();if(cur===o)cur=null;if(gone)return;if(!talk)return h.end?.('',false);h.part?.('…');const t=await HOST.hear(new Blob(parts,{type:rec.mimeType})).catch(()=>'');if(!gone)h.end?.(t.trim(),true)};
   rec.start(250);h.live?.();iv=setInterval(()=>{an.getFloatTimeDomainData(b);let s=0;for(const x of b)s+=x*x;s=Math.sqrt(s/1024);const n=Date.now();if(n-t0<350)floor=Math.max(.006,Math.min(.03,s*1.5));h.level?.(s);if(s>floor*2){talk++;last=n}if(talk>2&&n-last>1100||n-t0>15000||!talk&&n-t0>8000)rec.state==='recording'&&rec.stop()},60)})();return o};
 return{ok:()=>!dead&&!!(window.HOST?.hear?navigator.mediaDevices?.getUserMedia&&window.MediaRecorder:SR),on:()=>!!cur,start(h){this.drop();VO.stop();try{cur=window.HOST?.hear?viaHost(h):viaBrowser(h);if(!window.HOST?.hear)h.live?.()}catch(e){cur=null;h.fail?.(e.message)}},stop(){cur?.stop()},drop(){cur?.drop();cur=null}}})();
