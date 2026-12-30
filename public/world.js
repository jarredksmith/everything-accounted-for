"use strict";
/* ======================================================================
   THE WORLD ANSWERS
   Search the web, ring any number, write to anyone, ask the archive for
   paper, type things into Command. Hand-written answers come first. The
   AI fills in around them, inside the facts in canon.js. If the AI is off
   or has had enough for the day, the hand-written ones still work.
   ====================================================================== */
const DIR='You are the director of a slow-burn office mystery game that plays out on a fake work computer.';
const AICAP={search:14,page:14,out:70,mail:12,paper:3,react:12,theory:8,see:8,rumor:6};
let aiMem={};
const affords=k=>{if(!live())return false;const b=S?(S.ai?.d===S.day?S.ai:(S.ai={d:S.day})):aiMem;if((b[k]||0)>=AICAP[k])return false;b[k]=(b[k]||0)+1;return true};
/* the strangest things you tried, kept for the ending */
const odd=(t,w=1)=>{if(!S)return;const L=S.odd??=[];if(L.some(x=>x.t===t))return;L.push({t,w,d:S.day});if(L.length>30)L.splice(L.findIndex(x=>x.w===Math.min(...L.map(y=>y.w))),1);save()};
const clip1=(s,n=60)=>{s=String(s).replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n).replace(/\s\S*$/,'')+'…':s};
const soon=(ms,f)=>{const d=S.day;setTimeout(()=>{if(S&&playing&&S.day===d)f()},ms*(window.FAST||1))};
const bagTick=(L,dt)=>{const due=[];if(!L?.length)return due;for(const q of L)if((q.day||0)<=S.day&&(q.sec-=dt)<=0)due.push(q);due.forEach(q=>L.splice(L.indexOf(q),1));return due};

/* ================= the web ================= */
const NET=(()=>{
 let mem={q:{},p:{},n:{}};const box=()=>S?(S.web??={q:{},p:{},n:{}}):mem;
 const trim=(o,n)=>{const k=Object.keys(o);while(k.length>n)delete o[k.shift()]};
 const STOP=new Set('the and for what who how why does did was were are you your with from about that this into can have has not where when which there'.split(' '));
 const toks=q=>q.toLowerCase().replace(/[’']/g,'').split(/[^a-z0-9:]+/).filter(x=>x.length>1&&!STOP.has(x));
 const score=(p,q)=>{const w=toks(q);if(!w.length)return 0;const hay=(' '+p.k+' '+p.t+' ').toLowerCase().replace(/[’']/g,'');let n=0;w.forEach(x=>{if(hay.includes(' '+x))n+=x.length>3?1:.6});return n/Math.sqrt(w.length)};
 const ctx=(old,o={})=>({old,day:S?.day||o.day||1,name:S?S.name:o.name||'you',staff:S?floor3().map(r=>r[1]):[],head:S?dirRows().length:17,n:0});
 const nameHit=(q,c)=>c.name.toLowerCase().split(' ').some(x=>x.length>2&&toks(q).includes(x));
 const known=(q,c)=>{const L=PAGES.map(p=>[score(p,q),p]).filter(x=>x[0]>=.7).sort((a,b)=>b[0]-a[0]).slice(0,5).map(([,p])=>({u:p.u,t:c.old&&p.ot||p.t,s:c.old&&p.so||p.s}));if(nameHit(q,c))L.unshift({u:'who.compass.example/you',t:c.name+(c.old?' | no results':' | 1 result'),s:c.old?'Nobody by that name yet.':'First seen Monday, October 5, 2026, 4:14 AM. Nothing before that.'});return L};
 const rulesNow=c=>c.old?'THIS PHONE LAST SAW THE INTERNET ON MARCH 13, 2026, so every page is a saved copy from that week or earlier. On these pages Dara Voss still exists, and nobody has been hired at desk 3-014 since.':`IT IS OCTOBER ${dateNo(c.day)}, 2026. Dara Voss has never existed${S&&goneNames().length?', and neither have '+goneNames().join(', '):''}: pages about them have holes where they were. ${c.name} has worked at Ostrander Pell since Monday and has no history online before that.`;
 const HOUSE=`HOW THE WEB WORKS HERE. This is a small invented web, in and around the town of Coulter. Every site and address ends in .example. Everyday searches (weather, recipes, a song, a sport, how to fix something) get ordinary, believable, slightly dull small-town results, and one of them is off by one quiet detail. Never write about real living people, real companies or real news. If a search is about anything illegal, sexual, violent, about hurting oneself, or a real private person, return no results. Funny is good. Loud is bad. Never give a password, a passphrase or a record number. Never say anyone was hurt.`;
 async function search(q,c,done){const B=box(),key=(c.old?'o|':'n|')+q.toLowerCase();if(B.q[key])return;const base=known(q,c);B.q[key]={r:base,w:1};trim(B.q,16);let extra=[];
  if(affords('search'))try{const r=await slow(ask.json(`${DIR} The player just used a search engine called Compass. Write the results.
${CANON}
${HOUSE}
${rulesNow(c)}

The search: ${JSON.stringify(q.slice(0,120))}
Results that already exist and will be shown first, don’t repeat them: ${base.map(x=>x.t).join(' / ')||'none'}

Write ${base.length>2?2:4} more results that this exact search would really turn up. At most one may hint at the facts above, sideways. Reply with only JSON: {"r":[{"u":"site.example/path","t":"page title | site name","s":"one-line snippet"}]}`,{cache:false,effort:'low'}));
   extra=(Array.isArray(r?.r)?r.r:[]).filter(x=>x&&typeof x.u==='string'&&/^[\w.-]+\.example(\/[\w\-./]*)?$/i.test(x.u)&&!PAGE(x.u)).slice(0,5).map(x=>({u:x.u.toLowerCase().slice(0,90),t:okWeb(x.t,90),s:okWeb(x.s,180)})).filter(x=>x.t&&x.s)}catch(e){askFail(e)}
  B.q[key]={r:[...base,...extra]};extra.forEach(x=>{B.p[x.u+(c.old?'|o':'')]??={t:x.t,s:x.s,q}});trim(B.p,40);if(S)save();done()}
 const okWeb=(t,n)=>S?okText(t,n):String(t||'').replace(/[<>]/g,'').slice(0,n);
 async function build(u,m,c,done){if(m.w)return;m.w=1;const site=u.split('/')[0];let L=null;
  if(affords('page'))try{const r=await slow(ask.json(`${DIR} The player opened a web page. Write it.
${CANON}
${HOUSE}
${rulesNow(c)}

They searched for ${JSON.stringify(m.q||'')} and opened: ${u}
Title: ${m.t}
Snippet: ${m.s}

Write the page the way a real site of this kind would read, 90 to 170 words in all, with specific, believable detail. Real people wrote it. One thing on it is quietly wrong. Give 4 to 9 blocks:
["h","heading"] ["p","paragraph"] ["row","label","value"] ["say","username","comment"] ["small","fine print"]
"later" is one sentence, in the page’s own voice, that has quietly taken the place of the last block when the page is reloaded, as if it had always said that. Don’t mention that anything changed.
Reply with only JSON: {"b":[["h","..."],["p","..."]],"later":"..."}`,{cache:false,effort:'low'}));
   L=(Array.isArray(r?.b)?r.b:[]).filter(x=>Array.isArray(x)&&['h','p','row','say','small'].includes(x[0])).slice(0,10).map(x=>[x[0],...x.slice(1,3).map(y=>okWeb(y,700))]);if(L.length)m.l=okWeb(r.later,240)}catch(e){askFail(e)}
  m.w=0;m.b=L?.length?L:[['h',m.t.split('|')[0].trim()],['p',m.s],['small','The rest of this page is still loading. It has been loading since 1998.']];if(S)save();done()}
 const blocks=L=>{let o='',tb='';const shut=()=>{if(tb){o+=`<table>${tb}</table>`;tb=''}};for(const b of L){const x=b.slice(1).map(esc);if(b[0]==='row'){tb+=`<tr><th>${x[0]}<td>${x[1]||''}`;continue}shut();o+=b[0]==='h'?`<h${o?2:1}>${x[0]}</h${o?2:1}>`:b[0]==='say'?`<div class="wvw"><p>${x[1]||''}</p><small>${x[0]}</small></div>`:`<p${b[0]==='small'?' class="wc"':''}>${x[0]}</p>`}shut();return o};
 const wait1='<p class="wld"><i></i><i></i><i></i></p>';
 /* sites people will try, and what this building thinks of them */
 const CAT=[[/google|bing|duckduckgo|yahoo|ask\.com/,'Another search engine','You have Compass. It already knows what you are going to look for.'],[/youtube|netflix|tiktok|instagram|facebook|snapchat|twitch|hulu|spotify|roblox|x\.com|twitter/,'Enjoyment','Clearfield is provided.'],[/reddit|discord|quora|4chan/,'Other people','There are ten people on your floor.'],[/claude|chatgpt|openai|gemini|copilot|anthropic/,'Someone else to talk to','You have coworkers.'],[/linkedin|indeed|monster|ziprecruiter|glassdoor|jobs?\b/,'Leaving','Grant has been told.'],[/gmail|outlook|hotmail|mail\./,'Mail','You have mail.'],[/wikipedia|britannica|snopes/,'Things that are known','Please ask your lead.'],[/amazon|ebay|walmart|target|etsy/,'Wanting things','Add it to the supply sheet.'],[/maps|zillow|realtor|airbnb/,'Elsewhere','There isn’t one.'],[/news|cnn|bbc|nytimes|weather/,'Outside','It is fine out there. We assume.'],[/porn|sex|xxx/,'No','No.']];
 const blocked=(u,c)=>{const k=CAT.find(x=>x[0].test(u.toLowerCase()))||[0,'Not on the list','The approved list has two items on it.'];return`<div class="deny"><h1>This site is blocked</h1><p>“${esc(u.slice(0,80))}”</p><p style="margin-top:10px">Category: <b>${k[1]}</b></p><p>${k[2]}</p><p style="margin-top:14px">${WA('compass.example','Search with Compass')}</p></div>`};
 const results=(q,c,B)=>{const r=B.q[(c.old?'o|':'n|')+q.toLowerCase()];const L=r?.r||[];return`<div class="wse">${top(q,c)}${L.map(x=>`<a class="wr" data-w="${esc(x.u)}"><small>${esc(x.u)}</small><b>${esc(x.t)}</b><span>${esc(x.s)}</span></a>`).join('')}${r?.w||!r?wait1:L.length?'':`<p class="wl">Nothing matches “${esc(q)}”.</p><p>Did you mean: <a data-w="compass.example/?q=${esc(encodeURIComponent(c.name))}">${esc(c.name)}</a></p>`}${r&&!r.w?`<p class="wc">${c.old?'Showing saved results. This phone last reached the internet on March 13.':'Searches from this computer are read by g.sewell.'}</p>`:''}</div>`};
 const top=(q,c)=>`<form class="wq"><b>Compass</b><input name="q" value="${esc(q)}" placeholder="Search" aria-label="Search the web" autocomplete="off" enterkeyhint="search"></form>`;
 const home=c=>`<div class="wse wh">${top('',c)}<p class="wc">People also ask</p>${['is it normal to not remember driving home','who owns 414 coulter street','lemon bar recipe','what time is it'].map(x=>`<a class="wa1" data-w="compass.example/?q=${encodeURIComponent(x)}">${x}</a>`).join('')}</div>`;
 const you=c=>`<h1>${esc(c.name)}</h1><p class="wl">1 result</p><table><tr><th>First seen<td>Monday, October 5, 2026, 4:14 AM<tr><th>Before that<td>Nothing<tr><th>Lives at<td>${S&&S.day>2?'Desk 3-014':'Loading'}<tr><th>Photos<td>${S&&S.day>2?'1, from above':'None'}<tr><th>People also searched for<td>Dara Voss</table>${c.n?'<p>You looked at this twice.</p>':''}`;
 /* what to draw for an address. Calls done() again when something arrives. */
 function view(u,old,done,o){const c=ctx(old,o),B=box(),x=u.replace(/^https?:\/\//i,'').replace(/^www\./i,''),qm=x.match(/^compass\.example\/?\?q=(.*)$/i);
  if(qm){let q=qm[1];try{q=decodeURIComponent(q.replace(/\+/g,' '))}catch{}q=q.trim();if(!q)return['Compass',home(c)];if(!B.q[(old?'o|':'n|')+q.toLowerCase()])search(q,c,done);return[q+' | Compass',results(q,c,B)]}
  if(/^compass\.example\/?$/i.test(x))return['Compass',home(c)];
  c.n=Math.max(0,(B.n[x+old]||0)-1);if(/^who\.compass\.example/i.test(x))return[c.name,you(c)];
  const p=PAGE(x);if(p)return[c.old&&p.ot||p.t,p.h(c)];
  const m=B.p[x.toLowerCase()+(old?'|o':'')];if(m){if(!m.b){build(x,m,c,done);return[m.t,`<h1>${esc(m.t.split('|')[0])}</h1>${wait1}`]}const L=c.n&&m.l?[...m.b.slice(0,-1),['p',m.l]]:m.b;return[m.t,blocks(L)]}
  if(/\.example(\/|$)/i.test(x))return['Not found','<h1>404</h1><p>This page has never existed. You are the first person to ask for it.</p>'];
  return old?['Offline',`<div class="deny"><h1>No saved copy</h1><p>This phone last reached the internet on March 13. It never went to “${esc(x.slice(0,60))}”.</p></div>`]:['Blocked',blocked(x,c)]}
 const seen=(u,old)=>{const B=box(),k=u.replace(/^https?:\/\//i,'').replace(/^www\./i,'')+old;B.n[k]=(B.n[k]||0)+1;trim(B.n,60)};
 const addr=t=>/\s|^[^.]+$/.test(t.trim())&&!/^opnet\b/i.test(t.trim())?'compass.example/?q='+encodeURIComponent(t.trim().slice(0,120)):t.trim();
 return{view,seen,addr}})();
/* the work computer's searches have a reader */
const HOTQ=/dara|voss|1998|night count|b2|tabulating|414|client|winifred|pell quits|alder court|disappear|4:14|sewell|escape|erase/i;
function webWatch(u){const m=u.match(/\?q=(.*)$/);let t=u;if(m){try{t=decodeURIComponent(m[1])}catch{}(S.srch??=[]).push(clip1(t,70));if(S.srch.length>8)S.srch.shift()}else if(/linkedin|indeed|monster|glassdoor/i.test(u)&&!S.fired.jobs){S.fired.jobs=1;odd('looked for another job on the company computer',2);soon(25000,()=>talk('grant','You were looking at jobs.','You have one.'))}
 if(HOTQ.test(t)){S.hot=(S.hot||0)+1;logit('the player looked up “'+clip1(t,60)+'” on the work computer');if(S.hot===2)soon(9000,()=>talk('grant','You read a lot for someone with a batch open.'));if(S.hot%4===0)suspect(1,'what they read')}save()}

/* ================= people outside ================= */
const briefOut=k=>`You are writing one character’s lines in a slow-burn office mystery game that plays out on a fake work computer. Stay in character as: ${OUT[k].who}
SETTING. The town of Coulter, October ${dateNo(S.day)}, 2026. The person contacting you is ${S.name}, a new hire at Ostrander Pell, 414 Coulter Street. ${OUT[k].staff?`You work in the same building and can’t remember the last time you left it, though you’d rather not think about that. ${goneNames().length?'You have never heard of '+goneNames().join(', ')+'.':''}`:'You are outside, in the ordinary world. To you the building is an empty lot or a place you forget as you look at it. You have never heard of anyone being erased, and you would think it was a joke.'}
${S.link?.[k]?`Since ${DAYS[S.link[k].day]} you have remembered: ${S.link[k].what}. It has stayed with you.`:'You feel a gap where a person should be, and you have never said that out loud.'}
${S.om?.[k]?.length?`YOU HAVE TALKED BEFORE:\n${S.om[k].slice(-10).map(x=>x.startsWith('> ')?S.name+': '+x.slice(2):'You: '+x).join('\n')}`:''}
RULES. Answer what they actually said, however odd, the way this person really would. You know only what is described above. If you don’t know, say so. Never invent a bigger secret, never solve the mystery, never mention AI or a game. Eerie through ordinariness, no gore, nothing unsuitable for a thirteen-year-old. If the caller sounds like they are truly in distress or danger in real life, drop the character, say so kindly, and encourage them to reach someone they trust or local emergency help.`;
/* Say the right name to the right person, and the gap closes */
const LINK={
 ren:{re:/\bdara\b/i,who:'dara',what:'she has a sister called Dara, and Ledger is Dara’s cat',say:['Dara.','Say it again. … He just got up. The cat. He just got up and looked at the phone.','I have a sister. I had her number. I’ve got her key. Where is she?']},
 june:{re:/\bwalter\b/i,who:'walter',what:'her husband is called Walter',say:['Walter.','Well. Of course it is. Look at the size of those boots.','Is he eating? You tell him the light’s on. You tell him I never turned it off.']},
 bakery:{re:/\blorna\b/i,who:'lorna',what:'L is his aunt Lorna',say:['L. … Lorna. More zest than you think, dear.','She used to let me stand on a chair. Oh, man.','Is she there? Does she know I’ve got the shop?']},
 row:{re:/\bpriya\b/i,who:'priya',what:'seat three is Priya Raman',say:['Priya! Raman, Priya! Three!','I’ve been yelling “three” at an empty seat for four years.','You tell her that boat’s been waiting. And tell her she owes dues.']},
 mar:{re:/\bmarcy\b/i,who:'marcy',what:'the Circle Back belongs to Marcy Dunleavy, who laughs at her own jokes',say:['Marcy. Yeah. Laughed at her own jokes. Brought a cake down for the whole dock.','Twenty two years. Is she all right?','Tell her I’ll look at that bilge pump. No charge.']},
 pell:{re:null,who:'grant',what:'the temp who did the count in 1998 left himself out of it',say:['He left himself out.','Well, of course he did. Everybody does. That’s why there are two of you.','Then it was only ever one short, and that poor boy has been taking people away to make it fit. You count them again. Out loud. And you make sure you’re in it.']}};
const AFTER={ren:'He’s asleep on my feet. The cat. I’ve told him about you. Is she coming?',june:'I’ve got the second plate out. Tell him there’s no hurry.',bakery:'I wrote her name in the front of the recipe box. Tell her more zest. She’ll know.',row:'Seat’s still open. I taped her name to it.',mar:'Bilge pump’s in. Runs like a watch.',pell:'Have you counted them yet? What are you writing to me for?'};
const linkUp=(k,t)=>{const L=LINK[k];if(!L||S.link?.[k])return null;if(!(L.re?L.re.test(t):ANCH.grant.re.test(t)||/\b(he|sewell|the temp|grant)\b[^.!?]{0,40}\b(himself|out|one short)\b/i.test(t)))return null;(S.link??={})[k]={day:S.day,what:L.what};S.facts.push(`${OUT[k].n==='Alder House'?'Winifred Pell':OUT[k].who.split(',')[0]}, outside, now remembers that ${L.what}, because the player said so.`);logit(`the player rang ${OUT[k].n} and said the right thing. Now they remember that ${L.what}`);odd({ren:'told Renata Voss she has a sister',june:'told June Imes who the porch light is for',bakery:'told Peter Keats what the L stands for',row:'gave Riverside Rowing back its seat three',mar:'told the marina who the Circle Back belongs to',pell:'told Winifred Pell what went wrong in 1998'}[k],6);emit('board');save();return L.say};
const bookIt=k=>{const b=S.ph.book??=[];if(!b.includes(k)){b.push(k);save()}};
const rec1=(k,lines)=>{(S.om??={})[k]=[...(S.om[k]||[]),...lines].slice(-24)};
const numKey=d=>{d=d.replace(/\D/g,'');if(d.length===11&&d[0]==='1')d=d.slice(1);if(d.length===10&&d.startsWith('405'))d=d.slice(3);return d};
const byNum=d=>{d=numKey(d);if(/^555\d{4}$/.test(d))d=d.slice(3);else if(d.length===4&&!/^01/.test(d))return'';return Object.keys(OUT).find(k=>OUT[k].num===d||OUT[k].ext===d)||''};
/* returns true if this call is to somebody in this file */
function dialOut(w0){const typed=w0.startsWith('n:'),d=typed?numKey(w0.slice(2)):'',k=OUT[w0]?w0:typed?byNum(d):'';
 const open=(who,name,ms,f)=>{S.ph.call={k:'talk',who,name,st:'on',out:1,lines:['Calling…'],turns:0,n:1,v:1,id:Date.now()};save();emit('phone');const id=S.ph.call.id;setTimeout(()=>{if(S?.ph.call?.id===id)f(S.ph.call)},ms*(window.FAST||1));return true};
 if(['911','112','999'].includes(d))return open('client','This is a game',1200,c=>{c.up=1;callEnd(c,['This is a pretend phone in a game. It can’t reach emergency services.','If something is really wrong, please call your local emergency number on a real phone.'])});
 if(d==='988')return open('client','This is a game',1200,c=>{c.up=1;callEnd(c,['This is a pretend phone in a game. It can’t connect you.','If you need to talk to someone, in the US you can call or text 988 on a real phone, any time. You deserve a real person.'])});
 if(d==='411')return open('client','Directory Assistance',2600,c=>{c.up=1;c.k='info';callSay(c,['Directory. What name, please?'],{ask:'Say a name'})});
 if(d==='5550143')return open('client','(405) 555-0143',2200,c=>{c.up=1;callEnd(c,['The number you have dialed is this one.','Somebody is already on the line.'])});
 if(d==='200'){dialNow(isGone('priya')?'n:000':'n:305');return true}
 if(!k)return false;const o=OUT[k];bookIt(k);
 if(o.staff&&!dirRows().some(r=>String(r[4])===o.ext))return open('client','ext. '+o.ext,3200,c=>{c.up=1;callEnd(c,['The number you have dialed is not a person.'])});
 logit('the player phoned '+o.n+(o.staff?'':', outside the building'));odd(o.staff?'rang extension '+o.ext+' to see who would answer':'made a phone call to the outside world',o.staff?1:2);
 const vm=o.vm&&!(S.om?.[k]?.length&&S.cbd?.[k]);
 return open(k,o.n,vm?6500:3400,c=>{c.up=1;if(vm){c.k='mach';return callSay(c,[o.mach],{ask:'Leave a message'})}callSay(c,[o.hello],FREE)})}
CALLS.info={on(c,t){c.n++;const s=t.toLowerCase();if(/^(connect|yes|put me)/.test(s)&&c.hit){const k=c.hit;callEnd(c,['One moment.']);const go=setInterval(()=>{if(!S?.ph.call){clearInterval(go);if(playing)dial(k)}},400);return}if(/thank|no\b|bye|that.?s all/.test(s)&&c.n>2)return callEnd(c,['Thank you for calling Directory.']);
 if(S.name.toLowerCase().split(' ').some(x=>x.length>2&&s.includes(x)))return callSay(c,['I have one listing for that name. It is this telephone.','Was there anybody else?'],{ask:'Say a name'});
 const k=Object.keys(LISTED).find(k=>LISTED[k].test(s))||Object.keys(MINOR).find(k=>OUT[k].n.toLowerCase().split(' ').some(x=>s.includes(x)));
 if(k){c.hit=k;bookIt(k);const o=OUT[k],say=[...(o.num||o.ext)].map(x=>['zero','one','two','three','four','five','six','seven','eight','nine'][x]).join(' ');return callSay(c,[`I have ${k==='june'?'an Imes on Siding Road':k==='ren'?'one Voss, Renata':o.n}.`,o.num?`That number is five five five, ${say}.`:`That is an extension, ${say}.`],{opts:['Connect me','Thank you']})}
 odd('asked Directory Assistance for somebody who isn’t listed',2);c.miss=(c.miss||0)+1;if(c.miss>3)return callEnd(c,['I show no listing.','I am going to let you go now.']);callSay(c,[/walter|lorna|priya|marcy|theo|grant|dara/.test(s)?'I show no residential listing for that person. I show no residential listing for anyone at that company.':['I show no listing. Would you spell it?','I show no listing. I do have a number for a bakery, if that helps.','I show no listing. I’m sorry. I hope they’re all right.'][(c.miss-1)%3]],{ask:'Say a name'})}};
CALLS.mach={on(c,t){const k=c.who;rec1(k,['> (voicemail) '+t]);(S.cb??=[]).push({k,text:t,day:S.day<5?S.day+1:5,sec:S.day<5?rnd(45,150):rnd(70,120)});odd('left a voicemail for '+OUT[k].n,2);callEnd(c,['(beep)'])}};
for(const k in OUT)CALLS['cb_'+k]={who:k,from:OUT[k].n,start(c){c.k='talk';c.who=k;c.turns=1;bookIt(k);(S.cbd??={})[k]=1;callSay(c,live()?[OUT[k].hello]:[OUT[k].hello,OUT[k].chat[0]],FREE)}};
async function outTalk(c,t){const k=c.who,o=OUT[k],id=c.id,ok=()=>S?.ph.call?.id===id&&S.ph.call===c;c.turns=(c.turns||0)+1;const bye=/\b(bye|goodbye|gotta go|got to go|talk later|thanks,? that)\b/i.test(t),L=linkUp(k,t);if(L)return callSay(c,L,FREE);
 let say='',end=bye||c.turns>14,order='';if(k==='pizza')c.addr=c.addr||/414|four.?fourteen|coulter|ostrander|office|work/i.test(t);
 if(affords('out')){c.think=1;c.v++;emit('phone');try{const r=await ask.json(`${briefOut(k)}
THIS IS A PHONE CALL. Your words will be spoken by a voice actor. One to three short natural sentences, under 45 words. No stage directions, no symbols, spell out numbers.

THE CALL SO FAR
${c.lines.filter(x=>x!=='Calling…').slice(-14).map(x=>x.startsWith('> ')?S.name+': '+x.slice(2):'You: '+x).join('\n')}
${end?'\nThis is the end of the call. Say goodbye in your own way.':''}
Reply with only JSON: {"say":"what you say out loud","hangup":false${k==='pizza'?',"order":"only the food, such as a large mushroom pizza, once you have both the food and an address, otherwise empty"':''}}`,{cache:false,effort:'low'});say=okText(String(r?.say||'').replace(/[*_#\[\]]/g,''),420);order=okText(r?.order,60).split(/,|\bdeliver|\bto \d/i)[0].trim().replace(/^[A-Z](?=[a-z])/,m=>m.toLowerCase());if(r?.hangup===true&&c.turns>2)end=true}catch(e){askFail(e)}if(!ok())return;c.think=0}
 if(!say){const i=c.i=(c.i??-1)+1;if(k==='pizza'&&c.turns>1)order=order||clip1(c.food||'one large pizza',50);if(k==='pizza'&&c.turns===1)c.food=t;say=end?o.bye:S.link?.[k]&&AFTER[k]?AFTER[k]:o.chat[i%o.chat.length];if(i>=o.chat.length+1)end=true}
 if(k==='pizza'&&order&&(c.addr||c.turns>1)&&!S.pz){S.pz={what:order,sec:rnd(75,110),day:S.day};odd(`ordered ${/^(a|an|one|two|the|\d)/i.test(order)?order:'a '+order} to a building that isn’t there`,5);logit('the player ordered a pizza ('+order+') to the office')}
 if(end)callEnd(c,say===o.bye||live()?[say]:[say,o.bye]);else callSay(c,say.split(/(?<=[.!?…])\s+(?=[A-Z“])/).reduce((a,x)=>{if(a.length&&(a.at(-1)+x).length<150)a[a.length-1]+=' '+x;else a.push(x);return a},[]),FREE)}
/* Benji gets there */
CALLS.pizzaman={who:'pizza',from:'Corner Slice Pizza',start(c){callSay(c,['Hey, it’s Benji, with the food? I’m at four fourteen Coulter.','There’s a glass door, and it’s super dark in there. Can you see me?'],{opts:['Yes. Look up, at the camera.','Leave it by the door.','Try the door.']})},on(c,t){if(/try/i.test(t)){S.pzd='door';return callEnd(c,['It’s warm. Why’s the glass warm?','I’m just going to leave it here. I don’t, uh. What was I doing?'])}if(/leave/i.test(t)){S.pzd='left';return callEnd(c,['Cool. Okay. It’s down.','Huh. It’s gone. Did you just take it?'])}S.pzd='wave';callEnd(c,['Oh hey! There’s a little light. Hi!','There’s an old guy in a suit in there. He’s shaking his head at me. I’m going to go.'])},end(c,miss){if(miss)S.pzd='left'}};
function pizzaTick(dt){const z=S.pz;if(!z||z.done||z.day!==S.day||(z.sec-=dt)>0||S.ph.call)return;z.done=1;S.sight={place:'lobby',see:'pizza',until:Date.now()+110000};S.esc.lured=Date.now()+100000*(window.FAST||1);S.facts.push(`A pizza delivery driver came to the front door today with ${z.what}. Grant went down to the lobby to look at him.`);startCall('pizzaman');soon(40000,()=>{if(!isGone('theo')&&S.esc.st!=='run')talk('theo','ok why does it smell like pizza','did YOU do this','grant just walked past with his hands behind his back. he’s going DOWN there')});save()}

/* ================= email to anyone ================= */
const DESKS={arch:['The Records Archive on level B2, written by many people taking turns, gentle, formal, a little crowded',['Thank you for writing. It is nice to be asked for things.','There are a lot of hands down here and not much to hold.']],hr:['The People Team at Ostrander Pell, an automated-sounding mailbox that is relentlessly supportive and never answers the question',['Thank you for contacting the People Team! Your concern is important to someone.','We have added you to a wellness webinar. It has already happened.','There is no form for that. You are the first person to need one.']],it:['The IT Service Desk mailbox, which replies with ticket numbers and dry, slightly unsettling status notes',['Your ticket has been opened, read and closed.','Have you tried turning yourself off and on again? You do it every night at 4:14.']],fac:['The Facilities mailbox, terse notices about the building',['Received. Nobody is assigned to this.','That door does not open. That is not a fault.']],acct:['The Accounts mailbox, dry replies about money that nobody has ever spent',['Your pay went out on Friday. As usual, none of it has been spent.','Please attach a receipt.']],mfp:['3F-MFP, the third floor printer and scanner, which has begun to answer email in clipped machine sentences',['PC LOAD LETTER. Load a letter. Any letter. She only needs one.','I scan at 4:14. Do not stand on the glass.']],parcel:['An obviously fake parcel scam that starts to lose its nerve and becomes oddly sincere',['Dear Customer, we are not realy a parcel. We are sory. It is lonely being a test.']]};
const NOTME=/\b(all|everyone|everybody|all staff|third floor|the (floor|team|office)|staff|coworkers)\b/;
function findTo(t){t=String(t).toLowerCase().trim();if(!t)return'';const me=S.name.toLowerCase(),w=t.split(/[\s.@,<>()]+/).filter(x=>x.length>1);
 if(/^(me|myself|self|you)$/.test(t)||t===me||me.split(' ').length>1&&me.split(' ').every(x=>w.includes(x)))return'self';if(NOTME.test(t))return'all';if(/archiv|records request/.test(t))return'arch';
 const raw=Object.keys(P).find(k=>(P[k].raw&&t.includes(P[k].raw.toLowerCase()))||(P[k].mail&&t===P[k].mail+'@ostranderpell.example'));if(raw)return raw;
 let best='',top=0;for(const k in P){if(['void','post','self'].includes(k))continue;const n=P[k].n.toLowerCase().split(/[\s,-]+/).filter(x=>x.length>2&&!['the','team','company'].includes(x)).filter(x=>w.includes(x)).length;const v=n+(n&&WHO[k]?.01:0);if(v>top+.02){top=v;best=k}}if(best)return best;
 if(/\b(hr|human resources|people team|payroll question)\b/.test(t))return'hr';if(/\b(it|tech support|help ?desk|service ?desk)\b/.test(t))return'it';if(/\b(boss|manager|supervisor|my lead)\b/.test(t))return'marcy';if(/printer|scanner/.test(t))return'mfp';if(/client/.test(t))return'client';
 return Object.keys(LISTED).find(k=>LISTED[k].test(t))||''}
const reSubj=s=>'RE: '+s.replace(/^(RE:\s*)+/i,'');
const mailAs=(who,c,pr,fb,a=35,b=95)=>{(S.mq??=[]).push({who,subj:c.subj,text:c.text,pr:affords('mail')?pr:'',fb,day:S.day,sec:rnd(a,b)});save()};
const MAILRULE=c=>`This time ${S.name} sent an EMAIL. Write the body of a short reply email, under 80 words, plain text, no subject line, no signature.\n\nSubject: ${c.subj}\n${c.text.slice(0,1200)}`;
const px=(name,raw)=>{const id='x_'+name.toLowerCase().replace(/\W+/g,'').slice(0,18);P[id]??={n:name,t:'',c:'#6b7078',raw};(S.px??={})[id]=P[id];return id};
/* everything mailSent doesn't already handle */
function mailWorld(c){const who=c.who;
 if(who==='self'){odd('sent an email to themselves, and got an answer',3);const w=c.text.split(' ');mailAs('self',c,`${DIR} The player sent an email to their own address. At 4:14 AM last night, they answered it. Write that answer: the same person, calmer, who has been here much longer. First person, unsettling only because it is so reasonable. ${MAILRULE(c)}\n${state()}`,`${w.length>4?'“'+clip1(c.text,70)+'”\n':''}You asked me this last week. You were happier with the answer then.\nKeep your pace up.`,14,30);return true}
 if(who==='all'){everyone(c);return true}
 if(who==='arch'&&!c.k){askArchive(c.subj+' '+c.text);return true}
 if(OUT[who]){const L=linkUp(who,c.subj+' '+c.text);if(L)mailSoon(who,reSubj(c.subj),L.join('\n').replace(/ … /g,'\n'),30,70);else mailAs(who,c,briefOut(who)+'\n'+MAILRULE(c),S.link?.[who]?AFTER[who]||'Thank you for telling me. It’s still true today.':OUT[who].chat[(S.om?.[who]?.length||0)%OUT[who].chat.length],45,110);rec1(who,['> (email) '+clip1(c.text,200)]);odd(OUT[who].staff?'wrote to '+OUT[who].n+' out of nowhere':'wrote to '+OUT[who].n+', outside',2);
  if(who==='cops'&&!S.fired.cops){S.fired.cops=1;soon(130000,()=>{talk('grant','Someone wrote to the police.','They were very polite about it. They couldn’t find us.');suspect(1,'the police')})}return true}
 if(DESKS[who]){mailAs(who,c,`You are writing one character’s lines in a slow-burn office mystery game that plays out on a fake work computer. Stay in character as: ${DESKS[who][0]}. Dry, funny, faintly wrong. Never explain the mystery, never mention AI.\n${MAILRULE(c)}`,pick(DESKS[who][1],'dk'+who),20,55);return true}
 if(!who){odd('wrote to “'+clip1(c.to,40)+'”',2);const d=S.day;setTimeout(async()=>{let r=null;if(S&&affords('mail'))try{r=await slow(ask.json(`${DIR} The player wrote an email to somebody the game has no character for. Decide who answers.
${CANON}
${state()}
To: ${JSON.stringify(c.to.slice(0,80))}
Subject: ${JSON.stringify(c.subj.slice(0,100))}
${c.text.slice(0,1000)}

If the address is a real living person, a real company or a real government office, or is nonsense, it can’t be delivered: reply {"bounce":true}. Otherwise invent the ordinary, small person or office at that address who would really answer, outside in the town of Coulter, and write their reply: under 80 words, specific, human, a little puzzled by the return address. They have never heard of people being erased. No secrets beyond the facts above, no puzzle answers.
Reply with only JSON: {"name":"who it is from","address":"something@place.example","text":"the reply"}`,{cache:false,effort:'low'}))}catch(e){askFail(e)}if(!S||S.day!==d||!playing)return;const t=okText(r?.text,900),n=okText(r?.name,40),a=String(r?.address||'');if(!t||!n||r?.bounce||!/^[\w.+-]+@[\w.-]+\.example$/i.test(a))return post('bounce',null,{to:c.to});postGen(px(n,a.toLowerCase()),reSubj(c.subj),t)},rnd(live()?40000:4000,live()?90000:5000)*(window.FAST||1));return true}
 return false}
/* Reply all */
async function everyone(c){logit('the player emailed the whole company: “'+clip1(c.text,120)+'”');odd('emailed the entire company',4);S.facts.push('The player emailed everyone at the company: '+clip1(c.text,140));if(SECRET.test(c.text))suspect(2,'the whole company read it');const up=['theo','marcy','priya','lorna','walter','grant'].filter(k=>!isGone(k)),say=(k,t,i)=>mailSoon(k,reSubj(c.subj),t,18+i*22,34+i*30);let L=null;
 if(affords('mail'))try{const r=await slow(ask.json(`${DIR} The player just emailed the whole company. Write the reply-all storm.
${state()}
People who can answer: ${up.map(k=>`${k} (${WHO[k].split('.')[0]})`).join('; ')}; jo (Janelle Oduya, wants to be taken off every thread); sp (Stuart Pike, over-helpful); of (Omar Fitch, literal and anxious). Theo and Priya type in lowercase, Marcy uses exclamation points, Grant is terse and answers last, if at all.
${goneNames().length?'Nobody has ever heard of '+goneNames().join(', ')+'.':''}
Subject: ${c.subj}
${c.text.slice(0,900)}

Write 3 or 4 short reply-alls that react to what this email actually says, and to each other. Real office comedy, one of them quietly unsettling. No puzzle answers. Reply with only JSON: {"r":[{"from":"theo","text":"..."}]}`,{cache:false,effort:'low'}));L=(Array.isArray(r?.r)?r.r:[]).filter(x=>x&&(up.includes(x.from)||['jo','sp','of'].includes(x.from))).slice(0,4).map(x=>[x.from,okText(x.text,400)]).filter(x=>x[1])}catch(e){askFail(e)}if(!S||!playing)return;
 if(!L?.length)L=[['jo','To: Everyone\nPlease take me off this thread.'],['sp','To: Everyone\nI don’t think this was meant for everyone. I have forwarded it to everyone.'],...(up.includes('marcy')?[['marcy','Love the energy! Let’s maybe not reply all! Hi everybody!']]:[]),['grant','Do not reply to this.']];L.forEach(([k,t],i)=>say(k,t,i))}

/* ================= the archive ================= */
SITE.records=['Records requests',()=>`<h1>Records requests</h1><p class="sub">Ask the archive for a copy of anything on paper. Requests are filled overnight.${S.day===5?' Today only: same day.':''}</p>${(S.req||[]).map(r=>`<div class="news"><b>${esc(clip1(r.q,70))}</b><small>${r.done?'Delivered to your Documents folder':r.day>S.day?'Tomorrow morning':'On its way up'}</small></div>`).join('')}${(S.req||[]).filter(r=>r.on===S.day).length>=3?'<p>That is all we can carry up in one night.</p>':'<form id="rreq" style="margin-top:14px"><label class="fld">What are you looking for?<input class="in" id="rq1" maxlength="120" autocomplete="off" placeholder="Name it as best you can"></label><label class="fld">Reason for request<input class="in" id="rq2" maxlength="120" autocomplete="off"></label><button class="btn p">Send to the archive</button></form>'}<h2>Often requested</h2><p>Badge logs, payroll by year, floor plans, desk histories, personnel files (by name), contracts, old handbooks.</p>`];
function askArchive(q){S.req??=[];if(S.req.filter(r=>r.on===S.day).length>=3)return soon(6000,()=>postGen('arch','Your request','That is all we can carry up in one night.'));const r={q:clip1(q.replace(/\(no subject\)/,''),160),on:S.day,day:S.day<5?S.day+1:5,sec:S.day<5?rnd(16,60):rnd(45,80)};S.req.push(r);odd('asked the archive for “'+clip1(r.q,40)+'”',2);logit('the player asked the Records Archive for: '+r.q);save();emit('board');soon(5000,()=>postGen('arch','Request received: '+clip1(r.q,50),S.day<5?'Your request has been received by the archive on level B2.\nThere are a lot of hands down here. It will be on your computer in the morning.':'Your request has been received by the archive on level B2.\nWe’ll bring it up now.'));if(/dara|voss|1998|contract|client/i.test(q))suspect(1,'the archive told him')}
const docIn=(id,t,text,pic)=>{S.docs??=[];if(!S.docs.some(d=>d.id===id))S.docs.push({id,name:t.replace(/[^\w ,.\-]/g,'')+(pic?'.png':'.txt'),text,pic});emit('files');save()};
async function archTick(dt){for(const r of S.req||[]){if(r.done||r.busy||r.day>S.day||(r.sec-=dt)>0)continue;r.busy=1;const f=dossier(r.q)||PAPERS.find(p=>p.k.test(r.q));let D=null;const doc=f&&/file|personnel|record of|who is|about/i.test(r.q)?f:PAPERS.find(p=>p.k.test(r.q))||f;
  if(doc)D={id:'doc-'+doc.id,t:doc.t,x:doc.pic?'':doc.f(),pic:doc.pic?1:0};
  else if(affords('paper'))try{const a=await slow(ask.json(`${DIR} The player asked the company’s paper archive for a document that the game doesn’t have yet. Write it.
${CANON}
${state()}
The request: ${JSON.stringify(r.q)}

If a mid-size records office could plausibly hold such a paper, write it as plain text the way it would really be laid out (a log, a form, a memo, a receipt), 8 to 18 short lines, each under 62 characters. Ordinary, specific, dated, with one detail that is quietly wrong. It may brush against the facts above but may not add new secrets, passwords or record numbers. If it is something no office would hold, write the archive’s note about what they found on the shelf instead.
Reply with only JSON: {"title":"short file title","text":"line one\\nline two"}`,{cache:false,effort:'low'}));const x=okText(a?.text,1500),t=okText(a?.title,46);if(x&&t)D={id:'doc-'+Date.now(),t,x}}catch(e){askFail(e)}
  if(!S||!playing)return void(r.busy=0);r.done=1;if(D){docIn(D.id,D.t,D.x,D.pic);S.mail.push({k:Date.now()+Math.random(),g:{from:'arch',subj:'Your copy: '+D.t,text:pick(['Here is your copy. Please don’t bend it. Somebody down here filed it by hand.','Found it. It was at the bottom. Most things are.','We had to ask around for this one. Everybody down here says hello.'],'ar'),att:[D.id]},f:'inbox',day:S.day,t:S.clock,read:0});emit('mail');drawBar();snd.mail();toast('mail','Records Archive','Your copy: '+D.t,()=>openApp('mail',{k:S.mail.at(-1).k}))}
  else postGen('arch','No record: '+clip1(r.q,40),'We have no record of that.\nWe have opened one.');emit('board');save()}}

/* ================= order anything ================= */
const supBase=SHEETS.supplies.base();
const supSave=SHEETS.supplies.onSave;
SHEETS.supplies.onSave=function(){supSave.call(this);const ed=S.sheets.supplies||{};for(const a in ed){if(a[0]!=='A'||+a.slice(1)<4)continue;const v=String(ed[a]).trim();if(v.length<3||v===String(supBase[a]??'')||/^(total|=|q3)/i.test(v))continue;const n=+cellVal('supplies','B'+a.slice(1))||1,o=S.ord??=[];if(o.some(x=>x.v===v)||o.length>7)continue;o.push({v:clip1(v,50),n:clamp(Math.round(n),1,9999),day:S.day<5?S.day+1:5,sec:S.day<5?rnd(25,90):rnd(60,110)});odd(`put “${clip1(v,30)}” on the supply sheet`,4);logit('the player added “'+clip1(v,50)+'” to the office supply order')}save()};
const many=o=>{const v=o.v.toLowerCase();return o.n>1&&!/s$|\)$/.test(v)?v+'s':v};
function orderTick(dt){for(const o of bagTick(S.ord?.filter(x=>!x.in),dt)){o.in=1;S.facts.push(`${o.n} × ${o.v} arrived at the office because the player wrote it on the supply sheet. It is on the third floor.`);postGen('fac','Your order has arrived',`Item: ${o.v}\nQuantity: ${o.n}\nLeft at: ${pick(['the third floor kitchen','desk 3-009','the elevator, which has declined to move','outside Grant’s office'],'od')}\nIt was on the approved supply sheet, so it was approved.`);soon(rnd(25000,50000),()=>{const w=['theo','lorna','marcy'].find(k=>!isGone(k)&&!away(k));if(w)talk(w,w==='theo'?`why ${o.n>1?'are there '+o.n:'is there a'} ${many(o)} in the kitchen`:w==='lorna'?`Dear, there ${o.n>1?'are '+o.n:'is one'} ${many(o)} here with your name on the slip.`:`Somebody ordered ${o.v}! I LOVE it! Is it for the party?`)})}}

/* ================= Command knows more ================= */
const HIST=()=>['users','type records_handbook.txt','ping theo','echo am i still typing','ping home','ping 22 alder court','find door','echo it’s','echo the door is','date','date','date',...(S.day>=5?['recount','(4 words. they are in the letters i left you)']:[])];
async function xcmd(k,arg,p,slow1,w){const a=arg.toLowerCase();switch(k){
 case'help':if(a.includes('all')){p('ATTRIB    Shows who last touched a file\nDIR /A    Lists files that don’t want to be listed\nFIND      Searches every file for a word\nHISTORY   What was typed here before\nIPCONFIG  Shows the network\nMSG       Sends a chat message: MSG theo hello\nPRINT     Prints a text file\nTASKLIST  Shows what is running\nTRACERT   Shows how far away somebody is\nVER       Shows the version');return 1}p('Type HELP /ALL for the rest.');return 0;
 case'ver':p('Transom Command [Version 11.4.'+REC()+']\n(built by 2 people. 1 of them was counted)');return 1;
 case'history':HIST().forEach((x,i)=>p(String(i+1).padStart(4)+'  '+x));p('\n(d.voss, March)','g');odd('read what Dara typed before them',1);return 1;
 case'time':p(nowText());return 1;case'ls':await xrun(w,'dir');return 1;case'clear':await xrun(w,'cls');return 1;case'cat':await xrun(w,'type '+arg);return 1;
 case'dir':if(!/\/a|hidden|all/.test(a))return 0;await xrun(w,'dir');await slow1([['Hidden files:'],['03/13/2026  05:02 PM      0 KB  my_front_door.txt  (empty)'],['03/13/2026  05:03 PM   0.5 KB  dara.voss'],['09/01/1998  04:14 AM      1 KB  the_figure.txt  (in use by the Client)'],[`10/0${dateNo(S.day)}/2026  04:14 AM      1 KB  ${S.name.toLowerCase().replace(/\s+/g,'.')}`]],260);return 1;
 case'type':if(/figure/.test(a)){p('One less than there are.','g');flag('figure');return 1}if(/front_door/.test(a)){p(S.anch?.dara?'red':'the door is');return 1}if(/dara/.test(a)){p('i’m the half that didn’t save');return 1}return 0;
 case'attrib':{const f=allFiles().find(f=>f.name.toLowerCase()===a);p(f?`${f.name}\n  Created   10/02/2026 3:40 PM\n  Touched   ${f.dv?'4:14 AM by d.voss':'today by '+last().toLowerCase()}\n  Read by   ${f.dv?'you, twice':'nobody else'}`:'The system cannot find the file specified.',f?'':'e');return 1}
 case'find':case'grep':case'findstr':{if(a.length<2){p('Usage: FIND word');return 1}let n=0;for(const f of allFiles()){const t=f.raw||(f.txt?TXT[f.txt]():S.notes[f.name]!=null?S.notes[f.name]:'');String(t||'').split('\n').forEach(l=>{if(l.toLowerCase().includes(a)&&n<14){n++;p(`${f.name}: ${clip1(l,70)}`)}})}S.mail.filter(m=>m.f!=='deleted'&&!m.draft&&!m.me).forEach(m=>{const M=MM(m),t=h('<div>'+M.body(m.p||{}).replace(/<\/p>/g,' ')+'</div>').textContent;if(t.toLowerCase().includes(a)&&n<20){n++;p(`mail, ${isGone(M.from)?'(no sender)':P[M.from].n}: ${clip1(t.slice(Math.max(0,t.toLowerCase().indexOf(a)-24)),70)}`)}});p(n?`${n} match${n>1?'es':''}`:/dara|voss/.test(a)?'0 matches. 1 near miss.':'0 matches');return 1}
 case'ipconfig':case'ifconfig':p('Ethernet adapter:\n   Address  . . . . . 10.3.0.14\n   Gateway  . . . . . 10.0.0.1  (B2)\n   Outside  . . . . . not found\n   Neighbors . . . . . '+floor3().length);return 1;
 case'tasklist':case'ps':case'top':p('Opening Activity...');openApp('act');return 1;case'taskkill':case'kill':snd.err();p('Access denied. People can only be closed from RQS.','e');odd('tried to end a person from the command line',2);return 1;
 case'tracert':case'traceroute':{const x=dirRows().find(r=>a&&String(r[1]).toLowerCase().includes(a)),H=/client/.test(a)?['3-014','elevator 3F','lobby','B1','B2','B2','B2','(it says it can see you)']:/dara|voss/.test(a)&&!F('reported')?['3-014','3-014']:/home|outside|google|internet/.test(a)?['3-014','elevator 3F','lobby','front door','*','*','(request timed out)']:x?['3-014',String(x[3])]:['3-014','*','(there is no one there)'];await slow1([[`Tracing the way to ${arg||'nobody'}`],...H.map((y,i)=>[`  ${i+1}   ${i*2+1} ms   ${y}`])],420);if(/client/.test(a)){flag('traced');odd('traced the Client’s address back to the basement',4);logit('the player traced the Client to level B2')}return 1}
 case'nslookup':case'whois':p(/client/.test(a)?'Name:     the client\nAddress:  414 Coulter Street, level B2':/ostrander|opnet/.test(a)?'Name:     opnet\nAddress:  this building\nRegistered: 09/01/1998, 4:14 AM':'Server:   unknown\nName not found. Have you met them?');return 1;
 case'msg':case'send':{const[n,...r]=arg.split(/\s+/),to=n&&findTo(n),t=r.join(' ');if(!to||!WHO[to]||to==='dara'&&!F('won')||!t){p(/dara|voss/i.test(n||'')?'d.voss is signed in but has no hands.':'Usage: MSG name message',/dara|voss/i.test(n||'')?'g':'e');return 1}if(isGone(to)){p('There is no one there.','e');return 1}meSay(to,t);if(!askByChat(to,t))answer(to,t);p('Sent to '+P[to].n+'.');return 1}
 case'print':{const f=allFiles().find(f=>f.name.toLowerCase()===a);const t=f&&(f.raw||(f.txt?TXT[f.txt]():S.notes[f.name]));if(t){p('Sent to 3F-MFP.');PRINT('page',t)}else p('The system cannot find the file specified.','e');return 1}
 case'format':case'del':case'rm':case'deltree':if(/c:|\/|\*|system/.test(a)||k==='format'){snd.err();await slow1([['Checking who is using this drive...'],['In use by: '+last().toLowerCase()],F('reported')?['In use by: (none)']:['In use by: d.voss'],['please don’t. i live here','g']],700);odd('tried to wipe the computer Dara lives in',4);return 1}p('Access denied.','e');return 1;
 case'shutdown':case'reboot':case'restart':await slow1([['Shutting down...'],['This machine has been up since March 13.'],['Somebody would like to keep the light on.','g'],['Shutdown canceled by d.voss.']],700);return 1;
 case'sudo':case'su':case'runas':p(`${last().toLowerCase()} is not allowed to do that. This incident will be reported to g.sewell.`,'e');if(!S.fired.sudo){S.fired.sudo=1;soon(20000,()=>talk('grant','It was reported.'))}return 1;
 case'hello':case'hi':case'hey':case'dara':case'help_me':await wait(1400);p(F('reported')?'':S.anch?.dara?'hi. the door’s still red':'hello','g');return 1;
 case'exit?':case'door':case'open':if(/door/.test(k+a)){p('Which side of it are you on?','g');return 1}return 0;
 case'color':{const C={green:'#7ef0a0',yellow:'#ffe08a',red:'#ff9b8a',blue:'#9cc8ff',pink:'#ffb3d9',white:'#ffffff',a:'#7ef0a0',e:'#ffe08a',c:'#ff9b8a',b:'#9cc8ff',d:'#ffb3d9',f:'#ffffff'}[a.replace(/^0(?=[a-f]$)/,'')];document.documentElement.style[C?'setProperty':'removeProperty']('--tmc',C);p(C||!a?'Done.':'Try green, yellow, red, blue, pink or white. COLOR by itself puts it back.');return 1}
 case'cd':p(/\.\./.test(a)?'You are already at the top. There is only down.':a?'The system cannot find the path specified.':'C:\\Users\\'+last().toLowerCase());return 1;
 case'whoami':if(S.day>=4){await xwho(p);return 1}return 0;case'tree':p('C:.\n├── Desktop\n├── Documents\n├── Downloads\n└── B2');return 1;case'net':case'netstat':p('Connected to: 10.0.0.1 (B2)   since 09/01/1998 04:14:00');return 1}
 /* a whole sentence, typed at a machine */
 if(!['echo','type','ping','calc','date','users','recount','cls','help','dir','whoami','exit'].includes(k)&&(k+' '+arg).split(/\s+/).length>=3&&/\?|\b(who|what|where|why|how|dara|are you|can you|help)\b/i.test(k+' '+arg)&&!F('reported')&&!F('won')){p(`'${k}' is not recognized as a command.`,'e');await wait(1700);p(pick(/who|you/.test(a)?'i’m not the computer. i’m just near it|d.voss':/where/.test(k+a)?'here. behind this|look at the backs of things':/help/.test(k+a)?'try the phone. he can’t read the phone':'don’t type questions in here. it scrolls|i can’t say it here. move a letter and i’ll move one back|he can see this window from his','cmdq'),'g');odd('talked to the command line until it talked back',2);return 1}
 return 0}
const xrun=(w,t)=>w.run?.(t),xwho=async p=>{p('op\\'+last().toLowerCase());await wait(900);p('are you sure','g')};

/* ================= clock ================= */
function worldTick(dt){pizzaTick(dt);archTick(dt);orderTick(dt);{const q=!S.ph.call&&(S.cb||[]).find(q=>q.day<=S.day&&(q.sec-=dt)<=0);if(q){S.cb.splice(S.cb.indexOf(q),1);startCall('cb_'+q.k)}}rippleTick(dt)}
function worldReset(){if(!S)return;Object.assign(P,S.px||{});(S.req||[]).forEach(r=>r.busy=0);rippleReset()}
/* what happened outside while you were at your desk all night */
const pw2=(id,day,when,sec,run)=>EV.push(['w_'+id,day,when,sec,run]);
[2,3,4,5].forEach(d=>{pw2('pz'+d,d,()=>S.pz?.done&&S.pz.day===d-1,40,()=>postGen('fac','Food found in elevator',`Item: ${S.pz.what}\nCondition: warm\nFound: 4:14 AM, elevator, going up\nOne slice missing.\nIf this is yours, it is not yours any more.`));
 pw2('lk'+d,d,()=>Object.keys(S.link||{}).some(k=>S.link[k].day===d-1&&!S.link[k].told),70,()=>{const k=Object.keys(S.link).find(k=>S.link[k].day===d-1&&!S.link[k].told);S.link[k].told=1;ringText(k,{ren:'It’s Renata. I went to the house. Alder Court. My key fits. There’s a yellow couch, and I sat on it, and the cat sat next to me like it was his idea. I’m going to stay a while. In case.',june:'Hello, it’s June. I put out two plates and I meant it this time. You tell him it’s pot roast. You tell him there’s no hurry. Well. There’s a little hurry.',bakery:'Hey, it’s Peter, from the bakery. I wrote her name on the card. In pen. It’s still there this morning, so. That’s good, right? I made a double batch.',row:'Ines, Riverside. We went out this morning and I said, three, you’re late, and the boat laughed. I don’t know how else to put it. Tell her to come home.',mar:'Dell, at Harrow Lake. I pulled the cover off the Circle Back. Battery took a charge. After twenty two years. I figured somebody ought to know.',pell:'It’s Winifred. I’ve had everybody here count off at breakfast, and then I had them count me. It took an hour. Best breakfast in years. Have you done yours yet?'}[k])})});
