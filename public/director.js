"use strict";
/* ======================================================================
   THE DIRECTOR
   1. RUNS: what is shuffled each playthrough, and what carries over.
   2. MOVES: the only things Claude may change in the story. The game
      checks every one. Claude decides what happens, never the rules.
   3. CONVERSE: one call writes a character's reply and picks moves.
   4. OVERNIGHT: Claude plans a few surprises for the next morning.
   5. THE ESCAPE: getting Theo out of the building.
   ====================================================================== */

/* ---------- 1. runs ---------- */
const KEYM='op-meta';
const META=(()=>{try{return{runs:0,ends:[],closed:{},saved:{},...JSON.parse(store.get(KEYM)||'{}')}}catch{return{runs:0,ends:[],closed:{},saved:{}}}})();
const saveMeta=()=>store.set(KEYM,JSON.stringify(META));
/* One word per day. The second must have five letters: it is spelled by the minutes of five meetings. */
const PHRASES=['COUNT EVERY ONE TWICE','CHECK UNDER THE FLOOR','WRITE THEIR NAMES DOWN','NEVER CLOSE THE DOOR','THEY NEVER WENT HOME'];
const RECS=['417','253','609','831','746','528'],ORDERS=[['walter','lorna','priya'],['lorna','walter','priya'],['walter','priya','lorna'],['priya','walter','lorna'],['lorna','priya','walter']];
function newRun(){const n=META.runs||0,r=n?Math.random:()=>0,p=a=>a[Math.floor(r()*a.length)],alt=(a,i)=>n?a[(n+Math.floor(Math.random()*(a.length-1)))%a.length]:a[0];META.runs=n+1;saveMeta();return{n:n+1,seed:Math.floor(Math.random()*1e9),pass:alt(PHRASES),rec:alt(RECS),order:n?ORDERS[1+Math.floor(Math.random()*4)]:ORDERS[0],kit:n%2,mole:['marcy','lorna','priya'][Math.floor(Math.random()*3)]}}
const RUN=()=>S?.run||{n:1,seed:1,pass:PHRASES[0],rec:'417',order:ORDERS[0],kit:0,mole:'marcy'};
const WD=i=>RUN().pass.split(' ')[i],REC=()=>RUN().rec;
const keyFor=d=>d<4?RUN().order[d-1]:d===4?'theo':'you';
const logit=t=>{(S.log??=[]).push(`${DAYS[S.day].slice(0,3)}: ${t}`);if(S.log.length>40)S.log.shift();save()};
/* what Dara remembers about last time */
function lastTime(){const l=META.last;if(!l)return'';if(l.end===5)return'last time you and theo made it out the front door. i watched you go. i was happy for you. mostly';if(l.end===4)return'last time you got everybody home. then somebody pressed start again';if(l.own)return`last time you closed your own name. you looked at it for ${l.own} seconds`;if(l.end===2)return'last time you closed me properly. i’m not angry. i’d like you to know that i know';if(l.end===3)return'last time you ended up in here with me. you moved a letter in marcy’s email. it was a good one';return'we’ve done this before'}

/* ---------- where people are ---------- */
const listed=id=>{const n=staffRow(id);return String(cellVal('master','B'+n)).trim()!==''&&String(cellVal('master','D'+n)).trim()!==''};
const theoAt=()=>!S?'desk':isGone('theo')||['out','free'].includes(S.esc?.st)?'gone':S.esc?.st==='run'?S.esc.at||'desk':'desk';
function grantAt(){if(!S||F('won'))return'office';const e=S.esc||{};if(e.lured>Date.now())return'desk';if(e.st==='run')return e.guard||'office';if(S.day<2)return'office';if(e.st==='planned'&&e.heard)return'stairs';return['office','hall','office','lobby','stairs'][Math.floor(Date.now()/21000)%5]}

/* ---------- 2. moves ---------- */
const SECRET=/\b(dara|escape|sneak|recount|passphrase|vanish\w*|disappear\w*|erase\w*|4:?14|get (you|him|us|her|everyone) out|break out|run away|off the list)\b/i;
const ESC=/\b(escape|sneak|sneaking|get (you|him|us|theo) out|run away|break out|leave (the|this) (building|place)|stairs|stairwell|smuggle|make a run|get out of here|out of (the|this) (building|place|office))\b/i;
const GO=/\b(go now|go|now|run|leave now|it.?s time|move it|clear)\b/i;
const LURE=/\b(come|desk|problem|help|issue|error|wrong|question|need you|variance|see me|see this|look at|broken|stuck|confess|tell you something)\b/i;
function suspect(n,why){const a=S.sus||0;S.sus=Math.min(6,a+n);logit('Grant grew more suspicious'+(why?' ('+why+')':''));if(a<2&&S.sus>=2)talk('grant','You’ve been talkative today.');if(a<4&&S.sus>=4){talk('grant','I read everything written in this building. I always have.');if(S.ph.on)ptext('dara','he’s watching you now. be boring for an hour')}}
const MAXM={mail:3,text:7,voicemail:2,note:2,camera:9};
const okText=(t,n)=>{t=String(t||'').replace(/[<>]/g,'').trim().slice(0,n);if(!t||new RegExp(RUN().pass.replace(/ /g,'\\W+'),'i').test(t)||t.includes(REC()))return'';return t};
const PERSON=s=>{s=String(s||'').toLowerCase();return['theo','marcy','grant','priya','lorna','walter','dara'].find(k=>s.includes(k))};
const PLACE={desk:'desk',floor:'floor',kitchen:'kitchen',elevator:'hall',hall:'hall',hallway:'hall',stairs:'stairs',stairwell:'stairs',lobby:'lobby'};
function moves(list,who,ch){if(!Array.isArray(list)||!S)return;if(S.mv?.day!==S.day)S.mv={day:S.day};const cap=k=>(S.mv[k]=(S.mv[k]||0)+1)<=MAXM[k];
 for(const m of list.slice(0,3)){if(!m||typeof m!=='object')continue;const f=PERSON(m.from),there=f&&f!=='dara'&&!isGone(f);switch(m.do){
  case'trust':{const w=who==='dara'?'dara':who;S.trust[w]=clamp((S.trust[w]||0)+(Number(m.n)<0?-1:1),-3,5);break}
  case'suspect':suspect(1);break;
  case'remember':{const t=okText(m.fact,160);if(t){S.facts.push(t);if(S.facts.length>24)S.facts.shift()}break}
  case'text':{const t=okText(m.text,220);if(t&&S.ph.on&&(f==='dara'?S.fired.dphone:there&&['theo','priya','marcy'].includes(f))&&cap('text'))setTimeout(()=>S&&ptext(f,t),6000*(window.FAST||1));break}
  case'mail':{const t=okText(m.text,900),s=okText(m.subject,70);if(t&&s&&there&&cap('mail'))setTimeout(()=>playing&&!isGone(f)&&postGen(f,s,t),9000*(window.FAST||1));break}
  case'voicemail':{const t=okText(m.text,420);if(t&&(there||f==='dara')&&cap('voicemail'))setTimeout(()=>playing&&ringText(f,t),9000*(window.FAST||1));break}
  case'camera':{const p=PLACE[String(m.place||'').toLowerCase()],s=['stranger','theo','grant','empty'].includes(m.see)?m.see:'stranger';if(p&&S.day>1&&cap('camera')&&!(s==='theo'&&theoAt()!=='desk'))S.sight={place:p,see:s,until:Date.now()+75000};break}
  case'note':{const t=okText(m.text,600);let n=okText(m.title,34).replace(/[^\w .-]/g,'')||'untitled';if(t&&cap('note')){n=n.replace(/\.txt$/i,'')+'.txt';if(S.notes[n]==null){S.notes[n]=t+'\n';emit('files')}}break}
  case'plan_escape':planEscape(ch);break;
  case'go':if(who==='theo')startRun();break;
  case'lure_grant':if(who==='grant')lure();break}}save()}
/* Clear intentions work even with live replies turned off */
function instinct(who,t,ch){const did=[];
 if(who==='theo'&&S.esc.st==='planned'&&GO.test(t)&&!/\b(don.?t|not|wait)\b/i.test(t)){if(startRun())did.push('Theo has just stood up and left his desk because the player said go.')}
 else if(who==='theo'&&['none','caught'].includes(S.esc.st)&&S.day>1&&ESC.test(t)){planEscape(ch);did.push('The player just proposed getting Theo out of the building. He is scared and in. He wants to know when to go, and will move only when the player tells him to go.')}
 else if(who==='theo'&&S.day===1&&S.esc.st==='none'&&ESC.test(t)){logit('on the very first day the player told Theo they should both escape');did.push('The player just suggested escaping. It is only Monday. You laugh it off, but it stays with you. Tell them to ask you again tomorrow.')}
 if(who==='grant'&&['planned','run'].includes(S.esc.st)&&t.length>6&&LURE.test(t)){lure();did.push('Grant has decided to walk over to the player’s desk right now.')}
 if(ch!=='phone'&&who!=='dara'&&SECRET.test(t)){S.sl=(S.sl||0)+1;if(S.sl%2===1)suspect(1,'office chat')}
 if(ch==='phone'&&who===RUN().mole&&SECRET.test(t))suspect(1,'someone told him');
 return did}
const lure=()=>{S.esc.lured=Date.now()+150000*(window.FAST||1);logit('the player lured Grant to their desk');save()};

/* ---------- 3. converse ---------- */
const MOVEDOC=`Moves you may choose from (use the exact keys):
{"do":"trust","n":1} or {"do":"trust","n":-1}  the player earned or lost your trust
{"do":"remember","fact":"..."}  a small new truth to keep for the rest of the game, such as a promise, a plan or a detail you just revealed
{"do":"text","from":"theo|priya|marcy|dara","text":"..."}  a text to the player’s private phone, moments later
{"do":"mail","from":"theo|marcy|grant|priya|lorna|walter","subject":"...","text":"..."}  an email, moments later
{"do":"voicemail","from":"...","text":"..."}
{"do":"camera","place":"desk|floor|kitchen|elevator|stairs|lobby","see":"stranger|theo|grant|empty"}  what a security camera shows for the next minute
{"do":"note","title":"...","text":"..."}  a text file appears on the player’s desktop
{"do":"suspect"}  Grant becomes more suspicious
{"do":"plan_escape"}  only when the player and Theo have just agreed to sneak him out of the building
{"do":"go"}  only as Theo, when a plan exists and the player just told you to go
{"do":"lure_grant"}  only as Grant, when the player gives a believable reason for you to come to their desk`;
const state=()=>`STORY SO FAR\n${(S.log||[]).slice(-16).join('\n')||'Nothing unusual yet.'}\nTHINGS ESTABLISHED IN THIS PLAYTHROUGH (stay consistent with them)\n${(S.facts||[]).slice(-14).map(f=>'- '+f).join('\n')||'- none yet'}\nESCAPE PLAN: ${{none:'none',planned:'Theo has agreed to be snuck out down the stairs. He is waiting for the word.',run:'Theo is on the move right now ('+(S.esc.at||'')+').',out:'Theo walked out of the front door today.',free:'Theo is outside for good.',back:'Theo got out yesterday but woke up at his desk with no memory of it.',caught:'Grant stopped Theo. Theo has forgotten everything about it.'}[S.esc.st]}\nGrant’s suspicion, 0 to 6: ${S.sus||0}`;
async function converse(who,text,ch){const day=S.day,phone=ch==='phone',out=phone?(...a)=>ptext(who,...a):(...a)=>talk(who,...a),did=instinct(who,text,ch),P0=phone?S.ph.th[who]:S.chat[who];
 if(!live())return out(...(did.length&&INST(who)||scripted(who,text)));
 const ty=v=>{if(phone){S.ph.ty=v?who:0;phoneSync()}else{typing[who]=v;emit('chat')}};ty(1);let L=null;
 try{const r=await ask.json(`${brief(who)}
${phone?'THIS IS THE PLAYER’S PRIVATE CELL PHONE, by text message. Nobody at the company can read it. You can speak more freely than in the office chat.':'THIS IS THE OFFICE CHAT. Grant can read it. Sensible people are careful here'+(S.ph.on?', and may suggest texting instead':'')+'.'}
${state()}
${did.length?'JUST NOW: '+did.join(' ')+' Your reply must fit this.':''}

THE CONVERSATION
${(P0||[]).slice(-14).map(m=>`${m.me?S.name:who==='dara'?'Dara':P[who].n}: ${m.text||'(sent a photo)'}`).join('\n')}

YOU ARE ALSO THE DIRECTOR OF THIS GAME. After writing the lines, decide whether what the player just did should change the story. Most messages change nothing, so usually return no moves. Choose one or two when the player tries something bold, makes or changes a plan, shares a secret, lies, begs, is unusually kind, or asks for something specific to happen. Make it a consequence of THEIR idea, so this playthrough could not have happened to anyone else. Small and eerie beats big and loud.
${MOVEDOC}
RULES THE STORY CAN’T BREAK: closing a record erases that person at 4:14 AM. Anyone still listed in the directory is back at their desk by morning, wherever they went. Nobody is ever physically hurt. Never hand over a puzzle’s answer, a password or a record number. Never invent a new way to win. Never write as the player.

Reply with only JSON: {"say":["first message","second message"],"moves":[]}`,{cache:false,effort:'low'});
  L=(Array.isArray(r?.say)?r.say:[r?.say]).filter(x=>typeof x==='string').flatMap(x=>who==='dara'?[x.trim()]:tidy(x,who)).filter(Boolean).slice(0,3).map(x=>x.slice(0,280));if(S&&S.day===day)moves(r?.moves,who,ch)}catch(e){askFail(e)}
 if(!S||S.day!==day)return;ty(0);if(who!=='dara'&&isGone(who)&&!(who==='theo'&&S.esc.st==='free'&&phone))return;out(...(L?.length?L:did.length&&INST(who)||scripted(who,text)))}
const INST=who=>who==='grant'?['I’ll come to you.']:who==='theo'?(S.esc.st==='run'?['ok','ok going']:S.esc.st==='none'?['ha. it’s monday','ask me again tomorrow']:['wait are you serious','…ok. ok i’m in. you say go and i’ll go','i’ll act like i’m going to the vending machine']):null;

/* ---------- 4. overnight ---------- */
async function dream(d){if(!live())return;try{const r=await ask.json(`You are the director of a slow-burn office mystery game that plays out on a fake work computer. The player, ${S.name}, is a new hire at Ostrander Pell, where closing a record erases a person overnight and nobody remembers them or remembers going home. It is the night before ${DAYS[d+1]}, day ${d+1} of 5.
Still at work tomorrow: ${STAFF.filter(s=>s[4].startsWith('3-')&&s[0]!=='you'&&S.closed[s[0]]==null&&!isGone(s[0])).map(s=>s[2]).join(', ')}.
Erased so far (nobody alive remembers them): ${Object.keys(S.closed).filter(k=>k!=='you').map(k=>P[k].n).join(', ')||'nobody'}.
${state()}
WHAT THE PLAYER SAID TODAY
${['theo','marcy','grant','priya','lorna','walter'].flatMap(k=>(S.chat[k]||[]).filter(m=>m.me&&m.day===d).slice(-5).map(m=>`to ${P[k].n}: ${m.text}`)).concat(['theo','dara','priya'].flatMap(k=>(S.ph.th[k]||[]).filter(m=>m.me&&m.day===d).slice(-5).map(m=>`by private text to ${k}: ${m.text}`))).slice(-18).join('\n')||'(very little)'}

Plan tomorrow so it feels like the building was listening. Choose 1 to 3 moves that pay off something the player actually said or did, and one short item for the company intranet that is mundane on its face and quietly wrong.
${MOVEDOC}
Use only text, mail, voicemail, camera, note and remember. Only people still at work can send things, plus "dara", who texts the private phone and is on the player’s side. Marcy is relentlessly cheerful, Grant is terse, Theo and Priya type in lowercase. No one is physically hurt. No puzzle answers, passwords or record numbers. No emoji.
Reply with only JSON: {"news":{"title":"...","text":"one or two sentences"},"moves":[{"after":40,"do":"..."}]}  where "after" is 30 to 240 seconds into the day.`,{cache:false,effort:'low'});
  if(!S||S.day<d||S.day>d+1)return;const t=okText(r?.news?.title,70),x=okText(r?.news?.text,320);if(t&&x)(S.news??={})[d+1]=[t,x];S.dawn=(Array.isArray(r?.moves)?r.moves:[]).slice(0,3).filter(m=>m&&['text','mail','voicemail','camera','note','remember'].includes(m.do)).map(m=>({day:d+1,sec:clamp(Number(m.after)||60,25,260),m}));save()}catch(e){askFail(e)}}
function dawnTick(dt){if(!S.dawn?.length)return;S.dawn.forEach(q=>{if(q.day===S.day)q.sec-=dt});const due=S.dawn.filter(q=>q.day===S.day&&q.sec<=0);if(due.length){S.dawn=S.dawn.filter(q=>!due.includes(q));due.forEach(q=>moves([q.m],'','night'))}}

/* ---------- 5. the escape ---------- */
function planEscape(ch){const e=S.esc;if(!['none','caught'].includes(e.st)||S.day<2||isGone('theo')||F('won'))return;Object.assign(e,{st:'planned',at:'',door:0,lured:0,guard:'',waits:0,opened:0,heard:ch==='chat'?1:0,tries:(e.tries||0)+1});logit(`the player and Theo agreed to sneak him out of the building${ch==='chat'?', in the office chat where Grant can read it':''}`);if(ch==='chat')suspect(1,'he read the plan');phoneOn();emit('task');
 ptext('dara',e.tries>1?'again. ok. good':'so you’re getting theo out','the stairs. the door on three locks. open it from the badge page, opnet, security. the code’s on this phone and it changes every minute');if(e.heard)ptext('dara','one problem. you said it in the office chat. he reads the office chat. he’ll be standing in the stairwell','get him to come to your desk first. he can’t resist a problem');else ptext('dara','watch grant on the cameras. he does laps. when it’s clear, tell theo to go')}
function startRun(){const e=S.esc;if(e.st!=='planned'||theoAt()!=='desk')return false;Object.assign(e,{st:'run',at:'hall',step:'walk',t:8,waits:0,guard:e.heard&&!(e.lured>Date.now())?'stairs':grantAt()==='hall'?'hall':''});logit('Theo left his desk to escape');ptext('theo','ok walking','like a normal person who walks');emit('cam');emit('task');save();return true}
function escTick(dt){const e=S.esc;if(e?.st!=='run')return;if(e.hold)return;e.t-=dt;const calm=e.lured>Date.now();
 if(e.step==='door'&&e.door){e.t=0}
 if(e.t>0)return;switch(e.step){
  case'walk':if(e.guard==='hall'&&!calm)return caught('hall');e.step='door';e.at='door';e.t=e.door?0:70;if(!e.door)ptext('theo','door’s locked','it wants a code. i don’t have a code');break;
  case'door':if(!e.door)return retreat('nobody opened it. i’m back at my desk. i told marcy i was stretching');if(e.guard==='stairs'&&!calm){e.at='stairs';return caught('stairs')}e.step='steps';e.at='stairs';e.t=5;e.guard=calm?'':Math.random()<.65?'lobby':'';ptext('theo','it’s open. i’m in the stairs','it smells like a pool in here');break;
  case'steps':ptext('theo',e.waits?'ok it’s quiet. i think. now?':'i can hear somebody below me. do i keep going? you’ve got the cameras',{choice:'e_steps'});e.hold=1;break;
  case'wait':e.waits++;if(e.waits>=4){e.guard='stairs';return caught('stairs')}e.guard=e.guard==='lobby'?'':e.waits>=2?'lobby':'';e.step='steps';e.t=1;break;
  case'lobby':ptext('theo','i’m at the front doors','the glass is just black. there’s nothing out there. there’s no street',{choice:'e_door'});e.hold=1;break;
  case'open':e.st='out';e.at='gone';logit('Theo walked out of the front door');ptext('theo','oh','it’s raining');ptext('dara','he’s out. he did it','he’s still on the list though. anybody on the list at 4:14 is at their desk in the morning. that’s the part i never got around','take him off the list before you go home. and when they call tonight, and they’ll call, say his whole name');emit('task');save();break}
 emit('cam');save()}
function caught(at){const e=S.esc;Object.assign(e,{st:'caught',at:'',hold:0,step:'',guard:''});S.sight={place:at,see:'grant',until:Date.now()+25000};delete S.ph.ch.theo;S.trust.theo=0;S.forgot=S.day;snd.low();logit(`Grant caught Theo in the ${at==='hall'?'corridor':at==='stairs'?'stairwell':'lobby'} and sent him back`);suspect(1,'he caught Theo');S.facts.push('Theo remembers nothing from before Grant walked him back to his desk. He thinks he has just met the player.');talk('grant','Mr. Banning is back at his desk.');setTimeout(()=>{if(S&&!isGone('theo')){talk('theo','hey, new neighbor. 3-015, other side of the wall. i’m theo','did you find parking ok');ptext('theo','who is this')}},14000*(window.FAST||1));ptext('dara','he won’t remember any of it. you can try again. you’ll have to be a stranger first');emit('task');save()}
function retreat(t){Object.assign(S.esc,{st:'planned',at:'',hold:0,step:'',guard:''});ptext('theo',t);emit('task');save()}
const PCH={
 e_steps:{opts:()=>[['Keep going','keep going'],['Wait','wait. don’t move']],on(i){const e=S.esc;e.hold=0;if(i===0){if(e.guard==='lobby'&&!(e.lured>Date.now())){e.at='lobby';return caught('lobby')}e.step='lobby';e.at='lobby';e.t=6;ptext('theo','going')}else{e.step='wait';e.t=13;ptext('theo','ok. not breathing')}emit('cam')}},
 e_door:{opts:()=>[['Open it','open it'],['Come back','come back up']],on(i){const e=S.esc;e.hold=0;if(i===0){e.opened=Date.now();e.step='open';e.t=10;ptext('theo','ok');CAM.clip('v5');if(!WM.list.some(w=>w.app==='cam'))openApp('cam',{id:'lobby'})}else retreat('ok. ok i’m coming back up. i touched the glass. it was warm');emit('cam')}},
 out:{opts:()=>[['I’m coming down','i’m coming down'],['I can’t leave yet','i can’t leave yet']],on(i){if(i)return ptext('theo','ok. i’ll be here. i’ve got nowhere to be, it’s great',{choice:'out',later:1});if(listed('you')){ptext('theo','i’m looking at the doors. you’re still on the list. it won’t let me hear your name','take yourself off it first. same way you did me',{choice:'out',later:1});return}endOut()}},
 h1:{opts:()=>[['Who is this?','who is this?'],['Is this your phone?','is this your phone?']],on(i){ptext('dara',...(i?['it was. i had your desk. i had your chair too, before walter made it lean']:['i had your desk before you','my name’s dara. i’m not in the directory. don’t look, he gets a notification']),'i can see the backs of things from here. ask me anything. ask me what happens at 4:14');S.ph.known=1}}
};
/* The call that comes if Theo is off the list and out of the building */
CALLS_READY.push(()=>{CALLS.count={from:'No caller ID',voice:'glassy',rate:.76,start(c){callSay(c,['This is the count.','There is a space at desk 3-015.','Who sits there?'],{ask:'Say who'})},on(c,t){const v=t.toLowerCase();if(c.n===1){if(/\b(theo|theodore|leo|thio)\W+(ban+[iy]n[gk]?s?|bannon|baning|manning)\b/.test(v)){c.n=2;callSay(c,['He is not in the directory.','Are you certain there is such a person?'],{opts:['Yes. He’s real.','I might be wrong.']})}else if(c.miss){callEnd(c,['Then the space is empty.','Thank you.']);c.lost=1}else{c.miss=1;callSay(c,['We did not catch that.','There is a space at 3-015. The whole name, please.'],{ask:'Say who'})}}else if(/\b(yes|yeah|yep|real|certain|sure|positive|absolutely|i am)\b/.test(v)&&!/\b(no|not|wrong|unsure)\b/.test(v)){c.free=1;callEnd(c,['Then he is somewhere else.','We do not count somewhere else.'])}else{c.lost=1;callEnd(c,['We thought so.'])}},end(c){nightDone?.(!!c.free)}}});
let nightDone=null;
async function nightCall(){const cl=clockLie;clockLie='4:14 AM';const e=show(`<div class="ngt nc"><div class="ncl"><p class="nct">4:14 AM. The phone in your drawer is ringing.</p><div class="dev"></div></div></div>`);const ui=mountPhone($('.dev',e),localPhone);startCall('count',true);const free=await new Promise(r=>nightDone=r);nightDone=null;clockLie=cl;ui.stop();
 const d=S.day;delete S.closed.theo;if(free){S.esc.st='free';S.out.theo=d;logit('the player spoke for Theo at 4:14. Theo is free, outside');S.facts.push('Theo Banning is free. He is outside the building and remembers everything. Nobody in the office remembers him.')}else{S.closed.theo=d;S.esc.st='none';logit('nobody spoke for Theo at 4:14. He is gone')}save();await wait(1200)}
/* morning after */
function escMorning(){const e=S.esc;if(!e)return;if(e.st==='out'){e.st='back';S.forgot=S.day;S.trust.theo=1;logit('Theo was still on the list, so he woke up at his desk and remembers nothing');S.facts.push('Theo got outside yesterday but remembers none of it. He has a photo of a green front door on his phone and doesn’t know why.')}else if(e.st==='run'||e.st==='planned')Object.assign(e,{st:'planned',at:'',hold:0,step:'',guard:'',door:0,lured:0})}
async function endOut(){leave();store.set(KEYM,JSON.stringify(META));const v=CAM.clip('v5'),e=show('<div class="ngt"><canvas width="1280" height="720"></canvas><p></p></div>'),c=$('canvas',e).getContext('2d'),t0=performance.now(),sp=1/(window.FAST||1);v.playbackRate=Math.min(8,sp);v.play().catch(()=>{});[262,330,392,523,659].forEach((f,i)=>tone(f,2+i*.4,3,.07));
 await new Promise(r=>{const iv=setInterval(()=>{const t=(performance.now()-t0)/1000*sp;CAM.draw(c,{video:v,label:'OP / LOBBY',stamp:`10/09/2026 ${fmt(S.clock)}`});if(t>5)$('p',e).textContent='He says your name. All of it.';if(t>10){clearInterval(iv);r()}},70)});
 endCard(5,'Two exits',['Theo is standing by a gray sedan with its lights on, in the rain, saying your full name out loud like somebody calling a dog in. You hear it through the glass. The door is only a door.','His front door is green. He was right about that. He makes coffee, and neither of you can stop looking out of the window.','On Monday the third floor will have two empty desks, and nobody will be able to say why. Everyone else is still in there.'],[['Exits on the badge log, ever','2'],['People still on level B2',processed()],['Variance',vtext()]])}
