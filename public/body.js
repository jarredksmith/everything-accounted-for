"use strict";
/* ======================================================================
   ONE BODY EACH
   Every coworker has one pair of hands. They can type in Parley, or text
   the private phone, or write an email, or talk on a call. Never two at
   once. They read before they answer, they type at their own speed, they
   leave their desks, and they remember what you said to them elsewhere.
   ====================================================================== */
let W=0;                                                   /* seconds of play, only used here */
const BD={},CV={},AW={},rnd=(a,b)=>a+Math.random()*(b-a);
const bd=w=>BD[w]??={ch:'',free:0,last:-999,me:-999,hold:'',back:null};
/* seconds to notice a message mid-conversation, seconds when it comes out of nowhere, seconds per letter, seconds to get to an email */
const PACE={theo:{warm:[1.4,4.2],cold:[4,12],char:.05,mail:[45,95]},priya:{warm:[1.2,3.4],cold:[5,15],char:.04,mail:[50,110]},marcy:{warm:[1.4,3.6],cold:[4,11],char:.048,mail:[35,75]},lorna:{warm:[2.6,6],cold:[7,18],char:.078,mail:[60,130]},walter:{warm:[3.5,8],cold:[9,22],char:.1,mail:[80,160]},grant:{warm:[3,8],cold:[6,17],char:.062,mail:[45,100]},dara:{warm:[1.8,5],cold:[3,9],char:.066,mail:[60,90]}};
const pace=w=>PACE[w]||{warm:[.6,1.6],cold:[.6,1.6],char:.03,mail:[20,50]};
const compose1=(w,t)=>Math.min(w==='walter'?11:8.5,.7+String(t||'').length*pace(w).char*rnd(.82,1.22));

/* ---------- where somebody is ---------- */
const onCall=w=>{const c=S?.ph?.call;return!!c&&c.st==='on'&&(!c.out||c.up)&&(c.who===w||vmGet(CALLS[c.k]?.who)===w)};
const away=w=>AW[w]&&AW[w].until>W?AW[w]:null;
const cant=(w,ch)=>w==='theo'&&ch!=='phone'&&['run','out','free'].includes(S.esc?.st);   /* he isn't at his desk */
const pend=(w,ch)=>ch==='chat'?S.queue.some(q=>q.who===w&&!q.offer):ch==='phone'&&S.pq.some(q=>q.who===w);
/* can this person start (or go on) doing something here, right now? */
function handsFull(w,ch){const b=bd(w);if(!WHO[w])return false;if(onCall(w)||cant(w,ch)||away(w))return true;if(b.hold&&b.hold!==ch)return true;
 if(b.ch&&b.ch!==ch){if(pend(w,b.ch)&&!cant(w,b.ch))return true;if(W<b.free)return true}return false}
const took=(w,ch)=>{const b=bd(w);b.ch=ch;b.last=W;b.free=W+rnd(4.5,9)};      /* putting one thing down and picking up another takes a moment */
const markRead=(w,ch)=>{const L=ch==='phone'?S.ph.th[w]:S.chat[w];let hit=false;for(let i=(L||[]).length-1;i>=0&&i>L.length-8;i--)if(L[i].me&&!L[i].rd){L[i].rd=1;hit=true}if(hit){save();emit(ch==='phone'?'phone':'chat')}};
const warm=w=>W-Math.max(bd(w).last,bd(w).prev??-999)<55;
const lag=w=>{const p=pace(w),r=warm(w)?p.warm:p.cold;return rnd(...r)};
const statusOf=w=>{if(!S||isGone(w))return['off',''];if(onCall(w))return['bz','On a call with you'];if(cant(w,'chat'))return['aw','Away'];const a=away(w);if(a)return[a.busy?'bz':'aw',a.why];if(w==='grant')return['aw','Away'];return['','Available']};

/* ---------- one line at a time ---------- */
/* q is the next thing this person means to send. Returns true when it is sent. */
function typeOut(w,ch,q,dt,show){
 if(handsFull(w,ch)){show(0);return false}
 const b=bd(w),human=!!WHO[w];
 if(human&&q.ld==null){q.ld=b.ch===ch&&W-b.last<4?rnd(.3,1.3):q.gen?0:lag(w)*(W-b.me<25?1:.45)}
 if(q.ld>0){q.ld-=dt;show(0);if(q.ld>0)return false;if(human)markRead(w,ch)}
 if(human)b.ch=ch;
 if(q.ms==null){q.ms=(human?compose1(w,q.text)+(q.pic?2.4:0):q.pic?2.6:.9+String(q.text||'').length*.03);q.all=q.ms;if(human&&q.ms>2.8&&Math.random()<.34)q.pz=rnd(1.1,2.8)}
 /* sometimes they stop, think, and start again */
 if(q.pz>0&&q.ms<q.all*.55){q.pz-=dt;show(0);return false}
 q.ms-=dt;show(1);if(q.ms>0)return false;show(0);if(human){took(w,ch);markRead(w,ch)}return true}

/* ---------- answering ---------- */
const put1=(w,ch,lines)=>{lines.forEach((text,i)=>(ch==='phone'?S.pq:S.queue).push({who:w,text,gen:1,...(i?{}:{ld:0})}));if(ch==='phone'&&!S.ph.on)phoneOn();save()};
/* you spoke again before they had finished: they drop what they hadn't sent yet */
const dropGen=(w,ch)=>{const k=ch==='phone'?'pq':'queue';let kept=false;S[k]=S[k].filter(q=>{if(q.who!==w||!q.gen)return true;if(!kept&&q.ms!=null&&q.ms<q.all*.6){kept=true;return true}return false})};
function converse(who,text,ch){const b=bd(who),key=who+'|'+ch;b.prev=b.me;const an=anchor(who,text);if(an){dropGen(who,ch);delete CV[key];b.me=W;return put1(who,ch,an)}const did=instinct(who,text,ch);dropGen(who,ch);b.me=W;const c=CV[key];
 if(c){c.n++;c.did.push(...did);c.text=text;if(!c.busy)c.at=Math.max(c.at,W+rnd(1.2,2.8));return}
 CV[key]={who,ch,n:1,re:0,did,text,day:S.day,at:W+lag(who),busy:false}}
function cvTick(){for(const key in CV){const c=CV[key];if(c.day!==S.day||(c.who!=='dara'&&isGone(c.who)&&!(c.who==='theo'&&S.esc.st==='free'&&c.ch==='phone'))){if(!c.busy)delete CV[key];continue}
  if(c.busy||W<c.at||handsFull(c.who,c.ch))continue;c.busy=true;reply1(c,key)}}
const typeSign=(w,ch,v)=>{if(v){if(ch==='phone'){if(typing[w]){typing[w]=0;emit('chat')}}else if(S.ph.ty===w){S.ph.ty=0;phoneSync();emit('phone')}}if(ch==='phone'){const n=v?w:S.ph.ty===w?0:S.ph.ty;if(n!==S.ph.ty){S.ph.ty=n;phoneSync();emit('phone')}}else if(!!typing[w]!==!!v){typing[w]=v?1:0;emit('chat')}};
const slow=p=>Promise.race([p,new Promise((_,n)=>setTimeout(()=>n({code:'slow'}),45000))]);
const REACT={up:'👍',heart:'❤️',ha:'😂',eyes:'👀'};
async function reply1(c,key){const{who,ch}=c,b=bd(who);markRead(who,ch);const wasAway=b.back&&W-b.back.at<90?b.back:null;b.back=null;
 if(!live()){delete CV[key];return put1(who,ch,[...(wasAway&&BACK[who]&&Math.random()<.7?[pick(BACK[who],'bk'+who)]:[]),...(c.did.length&&INST(who)||scripted(who,c.text))].flat())}
 b.hold=ch;const t0=W,n0=c.n;setTimeout(()=>{if(CV[key]===c&&c.busy&&!onCall(who))typeSign(who,ch,1)},rnd(500,1500)*(window.FAST||1));let r=null,bad=false;
 try{const pr=talkPrompt(who,ch,c.did,wasAway);r=await slow(ask.json(pr,TALK()));const L0=(Array.isArray(r?.say)?r.say:[r?.say]).filter(x=>typeof x==='string'),keep=L0.filter(x=>!saidIt(who,ch,x));if(L0.length&&!keep.length)r=await slow(ask.json(pr+'\nYou were about to repeat something you already said: “'+L0[0].slice(0,160)+'”. Say something new that moves the conversation on.',TALK()));else if(r&&keep.length<L0.length)r.say=keep}catch(e){bad=true;askFail(e)}
 b.hold='';if(!S)return;const off=()=>typeSign(who,ch,0);if(handsFull(who,ch))off();if(S.day!==c.day||!playing){delete CV[key];return off()}
 if(c.n!==n0&&c.re<2){off();c.re++;c.busy=false;c.at=W+rnd(.7,1.9);b.ch=ch;return}          /* you added something: they delete it and start over */
 delete CV[key];if(who!=='dara'&&isGone(who)&&!(who==='theo'&&S.esc.st==='free'&&ch==='phone'))return off();
 const L=(Array.isArray(r?.say)?r.say:[r?.say]).filter(x=>typeof x==='string').flatMap(x=>who==='dara'?[x.trim()]:tidy(x,who)).filter(Boolean).slice(0,4).map(x=>x.slice(0,280));if(r){if(who==='grant')landed(r.landed);moves(r.moves,who,ch)}
 const rx=REACT[r?.react];if(rx&&!(who==='dara'&&!F('won'))){const T1=ch==='phone'?S.ph.th[who]:S.chat[who],m=T1?.findLast(x=>x.me);if(m){m.rx=rx;b.last=W;save();emit(ch==='phone'?'phone':'chat')}}
 if(!L.length&&(rx||(!bad&&who==='grant'))){off();return took(who,ch)}
 const out=L.length?L:c.did.length&&INST(who)||scripted(who,c.text);put1(who,ch,out);const q=(ch==='phone'?S.pq:S.queue).find(x=>x.who===who&&x.gen&&x.ms==null);if(q){q.all=compose1(who,q.text);q.ms=Math.max(.5,q.all-(W-t0));q.pz=0}}

/* ---------- what they know ---------- */
const hhmm=t=>fmt(t);
function elsewhere(who,ch){const o=[],me=S.name,nm=who==='dara'?'Dara':P[who]?.n||who,line=m=>`${m.me?me:nm}: ${m.text||'(a photo)'}`;
 if(ch!=='chat'){const L=(S.chat[who]||[]).filter(m=>m.day===S.day).slice(-7);if(L.length)o.push('In the office chat today:\n'+L.map(line).join('\n'))}
 if(ch!=='phone'){const L=(S.ph.th[who]||[]).filter(m=>m.day===S.day&&!m.sys).slice(-7);if(L.length)o.push('By private text message today:\n'+L.map(line).join('\n'))}
 if(ch!=='call'){const c=S.cl?.[who];if(c&&c.day===S.day)o.push(`On a phone call at ${hhmm(c.t)}:\n`+c.lines.map(x=>x.startsWith('> ')?me+': '+x.slice(2):nm+': '+x).join('\n'))}
 if(ch!=='mail'){const L=S.mail.filter(m=>m.day===S.day&&(m.me&&P[who]&&m.to===P[who].n||m.g?.from===who)).slice(-3);if(L.length)o.push('By email today:\n'+L.map(m=>m.me?`${me} wrote: ${m.text.slice(0,240)}`:`${nm} wrote: ${m.g.text.slice(0,240)}`).join('\n'))}
 return o.length?`YOU ARE ONE PERSON WITH ONE MEMORY. Earlier today you and ${me} also talked in other places. Stay consistent with it and pick threads back up if it’s natural${ch==='chat'&&S.ph.on?', but never repeat anything from the private texts here, because Grant can read this':''}.\n${o.join('\n')}`:''}
/* What you have been doing at your desk, and who could tell */
const ACT={app:'',since:0,input:0,left:0,gap:null};
const mins=s=>{const m=Math.round(s*.12);return m<2?'a minute or so':m<50?`about ${m} minutes`:'most of an hour'};
function noticed(who){if(!S)return'';const u=S.use?.d===S.day?S.use:{},o=[],n=APPS[ACT.app]?.name,rec=(S.rqs[S.day]||[]).filter(r=>r.st!=='open').length,far=who!=='theo'&&who!=='grant'&&who!=='dara';
 if(ACT.gap&&W-ACT.gap.at<240)o.push(`They were away from their desk for ${ACT.gap.m} minutes and just came back.`);
 if(who==='theo'){o.push(W-ACT.input<8?'You can hear them typing through the wall.':W-ACT.input>70?'It has gone quiet on their side of the wall.':'You can hear them clicking around.');if((u.game||0)>100)o.push('You have heard a lot of game clicking from their side.')}
 if(who==='priya'&&n)o.push(`Their machine shows ${n} in front, open for ${mins(W-ACT.since)}.`);
 if(who==='grant'||who==='dara'){if(n)o.push(`They are looking at ${n} and have been for ${mins(W-ACT.since)}.`);if((u.cam||0)>40)o.push('They have been watching the security cameras.');if((u.game||0)>60)o.push('They have been playing Clearfield on company time.');if((u.phone||0)>60)o.push('They have been on the old cell phone a lot.')}
 if(rec&&(who==='marcy'||who==='grant'))o.push(`They have processed ${rec} records today.`);
 if((who==='priya'||who==='grant'||who==='dara')&&S.srch?.length)o.push('They have searched the web for: '+S.srch.slice(-4).join('; ')+'.');
 const b=bd(who);if(b.me>0&&W-b.me>240)o.push(`It has been ${mins(W-b.me)} since they last wrote to you.`);
 return o.length?`WHAT YOU COULD HAVE NOTICED (use at most one, and only if it comes up naturally${far?'':'; do not list these'}):\n- ${o.join('\n- ')}`:''}
const HUMAN=`SOUND LIKE A PERSON WITH A JOB, typing between other things. Vary the shape: one line, or a thought split across two messages. Don’t end every reply with a question. Don’t repeat their words back.`;
/* On the hosted site this asks for the careful setting. In Claude it is the ordinary one. */
const TALK=()=>window.HOST?{talk:1}:{cache:false};
/* nobody says the same thing twice */
const flat=t=>String(t).toLowerCase().replace(/[^a-z0-9 ]/g,'').split(/\s+/).filter(x=>x.length>2);
const saidIt=(who,ch,t)=>{const a=new Set(flat(t));if(a.size<4)return false;return[...(S.chat[who]||[]),...(S.ph.th[who]||[])].filter(m=>!m.me&&m.text).slice(-40).some(m=>{const b=new Set(flat(m.text));let n=0;a.forEach(x=>b.has(x)&&n++);return n/Math.max(a.size,b.size)>.62})};
const talkPrompt=(who,ch,did,back)=>`${brief(who)}
${ch==='phone'?'THIS IS THE PLAYER’S PRIVATE CELL PHONE, by text message. Nobody at the company can read it. You can speak more freely than in the office chat.':'THIS IS THE OFFICE CHAT. Grant can read it. Sensible people are careful here'+(S.ph.on?', and may suggest texting instead':'')+'.'}
${HUMAN}
${state()}
${elsewhere(who,ch)}
${noticed(who)}
${back?`You were just away (${back.why}) and only saw this now.`:''}
${did.length?'JUST NOW: '+did.join(' ')+' Your reply must fit this.':''}

THE CONVERSATION
${((ch==='phone'?S.ph.th[who]:S.chat[who])||[]).slice(-16).map(m=>`[${m.day===S.day?hhmm(m.t):DAYS[m.day]}] ${m.me?S.name:who==='dara'?'Dara':P[who].n}: ${m.text||'(sent a photo)'}`).join('\n')}

If they sent several messages in a row, answer them together, the way a person would.

YOU ARE ALSO THE DIRECTOR OF THIS GAME. After writing the lines, decide whether what the player just did should change the story. Most messages change nothing, so usually return no moves. Choose one or two when the player tries something bold, makes or changes a plan, shares a secret, lies, begs, is unusually kind, or asks for something specific to happen. Make it a consequence of THEIR idea, so this playthrough could not have happened to anyone else. Small and eerie beats big and loud.
${MOVEDOC}
RULES THE STORY CAN’T BREAK: closing a record erases that person at 4:14 AM. Anyone still listed in the directory is back at their desk by morning, wherever they went. Nobody is ever physically hurt. Never hand over a puzzle’s answer, a password or a record number. Never invent a new way to win. Never write as the player.

Reply with only JSON: {"think":"private, two short sentences: what they are really getting at, and the most interesting thing you, with your own opinions, would say back","say":["first message","second message"],"react":"",${who==='grant'?LANDQ:''}"moves":[]}
"react" is a quick reaction to their last message: "up", "heart", "ha" or "eyes". Usually leave it empty. When a reaction alone is what a person would do (they said thanks, ok, or made a small joke), set it and leave "say" empty.`;

/* ---------- email takes as long as email takes ---------- */
const mailBack=(who,subj,text)=>{const did=instinct(who,text,'mail');bd(who).me=W;(S.mq??=[]).push({who,subj,text,did,day:S.day,sec:rnd(...pace(who).mail)});save()};
const mailSoon=(who,subj,text,a=22,b=60)=>{(S.mq??=[]).push({who,ready:text,subj,day:S.day,sec:rnd(a,b)});save()};
const reOf=s=>/^RE:/i.test(s)?s:'RE: '+s;
function mqTick(dt){if(!S.mq?.length)return;for(const q of S.mq){if(q.busy)continue;if(isGone(q.who)){q.x=1;continue}q.sec-=dt;if(q.sec>0||WHO[q.who]&&handsFull(q.who,'mail'))continue;q.busy=1;writeMail(q)}if(S.mq.some(q=>q.x))S.mq=S.mq.filter(q=>!q.x)}
async function writeMail(q){const who=q.who,b=bd(who),human=!!WHO[who];let t=q.ready,subj=q.ready?q.subj:reOf(q.subj);if(human){b.hold='mail';b.ch='mail'}const t0=W;
 if(!t&&(q.pr||q.fb==null)&&live()){try{const r=await slow(ask(q.pr||`${brief(who)}\n\nThis time the player sent you an EMAIL, not a chat. Ignore the chat length rule: write the body of a short reply email, under 70 words, plain text, no subject line, no signature. People answer email in between other things, so it can be brief, and it can answer only part of what was asked.\n${state()}\n${elsewhere(who,'mail')}\n${noticed(who)}\n${(q.did||[]).join(' ')}\n\nSubject: ${q.subj}\n${q.text}`,{cache:false,effort:'low'}));t=okText(r.text,900)}catch(e){askFail(e)}}
 if(!t&&q.fb)t=q.fb;if(!t)t=q.did?.length&&INST(who)?INST(who).join('\n'):pick(MAILOUT[who]||['Received.'],'m'+who);
 const need=human?Math.min(16,2+t.length*pace(who).char*.45):0;while(S&&playing&&W-t0<need)await new Promise(r=>setTimeout(r,250));
 if(human)b.hold='';if(!S)return;q.x=1;if(playing&&!isGone(who)){if(human)took(who,'mail');postGen(who,subj,t)}else q.x=0,q.busy=0}

/* ---------- people leave their desks ---------- */
const OUTS={theo:[['Getting coffee'],['Away'],['At the vending machine']],marcy:[['In a meeting',1],['On a call',1],['In a meeting',1]],priya:[['Fixing something on 4',1],['Away'],['In the server room',1]],lorna:[['At the printer'],['In a meeting',1],['Away']],walter:[['On his rounds'],['On the loading dock'],['Up a ladder'],['On his rounds']]};
const BACK={theo:'sorry, vending machine. it took my dollar and hummed at me|back. there was a line for the coffee. there was nobody in it but there was a line',marcy:'Just out of a meeting! It could have been an email!|So sorry, back to back today!',priya:'back. somebody on 4 unplugged a server to charge a phone|sorry, was in the server room. no signal in there',lorna:'Sorry dear, I was fighting with the printer.|There you are. I was in a meeting that had no end to it.',walter:'Sorry. Was up a ladder.|Just got back to the desk.'};
const MISSED={theo:'saw you called. was getting coffee. what’s up',marcy:'So sorry I missed your call! Did you need something?',priya:'missed your call, was elbow deep in a server',lorna:'I see I missed you, dear. What was it?',walter:'Phone says you called. I was up a ladder.'};
let awT=80;
function awayTick(dt){for(const w in AW)if(AW[w].until<=W){bd(w).back={why:AW[w].why.toLowerCase(),at:W};const m=AW[w].rang;delete AW[w];emit('chat');if(m&&!isGone(w))(w==='lorna'||w==='walter'||!S.ph.on?talk:ptext)(w,MISSED[w])}
 if(window.NOAWAY||F('won')||(awT-=dt)>0)return;awT=rnd(26,60);if(Object.keys(AW).length>1)return;
 const ok=Object.keys(OUTS).filter(w=>!isGone(w)&&!AW[w]&&!S.choice[w]&&!S.ph.ch[w]&&!pend(w,'chat')&&!pend(w,'phone')&&!CV[w+'|chat']&&!CV[w+'|phone']&&!bd(w).hold&&S.ph.call?.who!==w&&W-bd(w).last>60&&W-bd(w).me>75&&!(w==='theo'&&S.esc.st!=='none'&&S.esc.st!=='caught'));
 if(!ok.length||Math.random()<.35)return;const w=ok[Math.floor(Math.random()*ok.length)],o=OUTS[w][Math.floor(Math.random()*OUTS[w].length)];AW[w]={why:o[0],busy:o[1],until:W+rnd(34,w==='walter'?100:80)};emit('chat')}

/* ---------- somebody thinks of you ---------- */
const STRAY={theo:['do you ever get up to do something and then you’re just standing there','i’ve been looking at the same spreadsheet cell for ten minutes. it’s a nice cell','somebody’s phone is ringing on two. it’s been ringing since i sat down'],marcy:['Just checking in! No reason! You’re doing great!','Does it feel warm in here to you? It’s probably me!'],priya:['did you just plug something in. no? ok','if your clock looks wrong for a second, it isn’t you'],lorna:['There’s a draft by my desk today and there isn’t a window.','I put a lemon bar aside for you, dear. Don’t tell the others.'],walter:['If your lights flicker, that’s me.','Found a door in the basement I don’t have a key for. Thirty years.']};
const LEFTON={theo:'or don’t answer. that’s also an answer',dara:'you don’t have to say anything. just keep reading',marcy:'No rush at all! Just circling back!'};
let imT=170;
function impulse(dt){if((imT-=dt)>0)return;imT=rnd(120,230);if(F('won')||F('accepted')||S.ph.call||['run','out'].includes(S.esc.st)||document.hidden||W-ACT.input>90||window.NOSTRAY)return;if(S.im?.d!==S.day)S.im={d:S.day,n:0};
 const quiet=w=>!isGone(w)&&!away(w)&&!S.choice[w]&&!S.ph.ch[w]&&!pend(w,'chat')&&!pend(w,'phone')&&!CV[w+'|chat']&&!CV[w+'|phone']&&!bd(w).hold;
 /* first, whoever you left hanging */
 for(const w of['theo','dara','marcy']){if(S.im[w])continue;const ph=w==='dara'||(S.ph.last===w&&w==='theo'),L=ph?S.ph.th[w]:S.chat[w],m=L?.at(-1),seen=ph?!S.ph.un[w]:!S.unread[w];if(!m||m.me||m.day!==S.day||!seen||!/\?|\b(right|you think|do you|did you|what|who)\b/i.test(m.text||'')||W-bd(w).last<95||(w==='dara'?S.ph.ch.dara||bd(w).hold:!quiet(w)))continue;S.im[w]=1;return put1(w,ph?'phone':'chat',[LEFTON[w]])}
 if(S.im.n>=(live()?5:2))return;const C=['theo','theo','priya','marcy','lorna','walter',...(live()&&S.day>1?['grant']:[])].filter(quiet);if(!C.length)return;const w=C[Math.floor(Math.random()*C.length)];S.im.n++;
 if(!live()){const t=STRAY[w];if(!t)return;const k=(S.st1??={})[w]||0;if(k>=t.length)return;S.st1[w]=k+1;return put1(w,'chat',[t[k]])}
 const ch=S.ph.on&&['theo','priya'].includes(w)&&Math.random()<.4?'phone':'chat',b=bd(w),day=S.day;b.hold=ch;
 slow(ask.json(`${brief(w)}
${ch==='phone'?'THIS IS THE PLAYER’S PRIVATE CELL PHONE, by text message.':'THIS IS THE OFFICE CHAT. Grant can read it.'}
${HUMAN}
${state()}
${elsewhere(w,ch)}
${noticed(w)}
THE CONVERSATION SO FAR
${((ch==='phone'?S.ph.th[w]:S.chat[w])||[]).slice(-10).map(m=>`${m.me?S.name:P[w].n}: ${m.text||'(sent a photo)'}`).join('\n')||'(nothing yet)'}

Nobody has asked you anything. You are about to message ${S.name} first, because something small crossed your mind: something that just happened near your desk, a loose end from an earlier conversation, or something you noticed. Not a greeting, not a check-in, nothing that repeats what you said before. It should feel like it could only have come from you, today. Don’t give puzzle help.
Reply with only JSON: {"say":["one short message"]}  Use a second message only if the thought really breaks in two. If nothing would come to mind, reply {"say":[]}.`,{cache:false,effort:'low'})).then(r=>{const L=(Array.isArray(r?.say)?r.say:[]).filter(x=>typeof x==='string').flatMap(x=>tidy(x,w)).map(x=>okText(x,240)).filter(Boolean).slice(0,2);if(S&&S.day===day&&playing&&L.length&&!isGone(w)&&!CV[w+'|'+ch])put1(w,ch,L)}).catch(askFail).finally(()=>b.hold='')}

/* ---------- noticing you ---------- */
for(const t of['keydown','pointerdown','pointermove'])addEventListener(t,()=>{ACT.input=W;if(!ACT.real||Date.now()-ACT.real>1000)ACT.real=Date.now()},{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){ACT.left=Date.now();return}const m=ACT.left?Math.round((Date.now()-ACT.left)/60000):0;ACT.left=0;if(m>=4&&S&&playing)cameBack(m)});
function cameBack(m){ACT.gap={m,at:W};logit(`the player left their desk for ${m} minutes`);if(S.lf1===S.day||F('won'))return;S.lf1=S.day;save();const d=S.day;setTimeout(()=>{if(!S||S.day!==d||!playing)return;if(d>1&&d%2===0)talk('grant',`You were away from your desk for ${m} minutes.`);else if(!isGone('theo')&&S.esc.st==='none')talk('theo',d===1?'oh good you’re back. it got quiet over there':`you were gone ${m} minutes. i didn’t count. it just told me`)},rnd(7000,15000)*(window.FAST||1))}
function useTick(dt){const a=WM.cur?.app||'';if(a!==ACT.app){ACT.app=a;ACT.since=W}if(S.use?.d!==S.day)S.use={d:S.day};if(a&&W-ACT.input<60)S.use[a]=(S.use[a]||0)+dt}

/* ---------- what comes through the wall ---------- */
/* Theo sits on your left. When he is typing to you in Parley, you can hear his keyboard. When he texts, you can't. */
let nb=null;const noise=()=>{if(nb)return nb;nb=AC.createBuffer(1,AC.sampleRate*.4,AC.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return nb};
function thud(t,f,q,d,v,pan){const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain(),p=AC.createStereoPanner?.(),n=AC.currentTime+t;s.buffer=noise();b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0001,n+d);s.connect(b).connect(g);if(p){p.pan.value=pan;g.connect(p).connect(master)}else g.connect(master);s.start(n,Math.random()*.2,d+.03)}
function far(freqs,t,d,v,pan){freqs.forEach(f=>{const o=AC.createOscillator(),l=AC.createBiquadFilter(),g=AC.createGain(),p=AC.createStereoPanner?.(),n=AC.currentTime+t;o.frequency.value=f;l.type='lowpass';l.frequency.value=620;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.02);g.gain.setValueAtTime(v,n+d-.05);g.gain.linearRampToValueAtTime(0,n+d);o.connect(l).connect(g);if(p){p.pan.value=pan;g.connect(p).connect(master)}else g.connect(master);o.start(n);o.stop(n+d+.05)})}
const wallRing=()=>{if(AC&&S?.hum)[0,3].forEach(t=>far([440,480],t,1.3,.035,-.65))};
let keyT=0,ofT=40;
const quietFloor=()=>AC&&AC.state==='running'&&S?.hum&&!document.hidden&&!S.ph.call;
/* the floor around you: fewer sounds each time somebody stops existing */
const FLOOR=[['lorna',()=>[0,2.6].forEach(t=>far([440,480],t,1,.018,.7))],['lorna',()=>{for(let i=0;i<14;i++)thud(i*.16,900,3,.09,.02,.75)}],['walter',()=>{for(let i=0;i<7;i++)thud(i*.56,150,1.2,.12,.09,-.8+i*.2)}],['walter',()=>[0,.5,1.3].forEach(t=>thud(t,420,9,.18,.07,.4))],['priya',()=>{for(let i=0;i<11;i++)thud(i*rnd(.09,.14),2100,1.4,.025,.012,.5)}],['',()=>{far([784],0,.5,.016,.2);far([622],.45,.7,.016,.2)}],['',()=>thud(0,110,.8,.5,.07,.1)]];
setInterval(()=>{if(!S||!playing||!quietFloor())return;if(typing.theo&&!isGone('theo')){if((keyT-=1)<=0){thud(0,rnd(1500,2300),1.2,.022,rnd(.018,.034),-.65);keyT=Math.random()<.1?rnd(5,10):rnd(1,2.4)}}},85);
function floorTick(dt){if((ofT-=dt)>0)return;ofT=rnd(35,95)*(1+Object.keys(S.closed).length*.35);if(!quietFloor()||F('won')&&Math.random()<.2)return;const f=FLOOR[Math.floor(Math.random()*FLOOR.length)];if(!f[0]||!isGone(f[0])&&!away(f[0]))f[1]()}

/* ---------- the clock behind all of it ---------- */
/* pick up the phone and your hands leave the keyboard */
const handsOff=()=>{const c=S?.ph?.call,w=c&&Object.keys(WHO).find(onCall);if(w){typeSign(w,'chat',0);typeSign(w,'phone',0)}};
function bodyTick(dt){W+=dt;worldTick(dt);endsTick(dt);handsOff();useTick(dt);awayTick(dt);cvTick();mqTick(dt);impulse(dt);floorTick(dt)}
/* a new day, or a different save */
const bodyReset=()=>{for(const o of[BD,CV,AW])for(const k in o)delete o[k];W+=1000;awT=rnd(70,120);imT=rnd(130,200);ACT.since=ACT.input=W;ACT.gap=null;if(S){S.ph.ty=0;S.mq=(S.mq||[]).filter(q=>!q.x).map(q=>({...q,busy:0,sec:q.day<S.day?Math.min(q.sec,rnd(12,40)):q.sec}));[...S.queue,...S.pq].forEach(q=>{delete q.ms;delete q.ld;delete q.pz})}};
