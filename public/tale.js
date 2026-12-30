"use strict";
/* ======================================================================
   THE PHONE'S STORY: texts, photos and calls, day by day.
   say to the office chat = Grant can read it. ptext = he can't.
   ====================================================================== */
WHO.dara='Dara Voss, who had the player’s desk before them. In March she closed her own record without reading the name, and it only half took. She is stuck in the building in a way she can’t describe: she can see the backs of things, and she can nudge a letter, a row or a minute. This cell phone used to be hers and was never on the company network, so here she can text in full sentences. Lowercase, dry, precise, kind, lonely. She knows how records work: closing one erases the person at 4:14 AM, anyone still listed in the directory is at their desk in the morning, and nobody has ever left. She helps freely with what she knows and says plainly when she doesn’t know. She never gives a password or record number outright. She says she “can’t hold on to them”.';
const D1=()=>META.runs>1;
CALLS_READY.forEach(f=>f());
Object.assign(CALLS,{
 marcy1:{who:'marcy',from:'Marcy Dunleavy',voice:'airy',rate:1.1,start:c=>callEnd(c,['Hi! Oh good, it rings!','It was in your drawer when you started, so I suppose it’s yours!','Okay! That’s all! Everything accounted for!'])},
 gone:{who:()=>Object.keys(S.closed).find(k=>S.closed[k]===1&&P[k])||'walter',from:'No number',voice:'rounded',rate:.82,start(c){callSay(c,['Hello? Oh, thank goodness.','I think I got off on the wrong floor.','Can you see me? Is somebody watching the cameras?'],{opts:['Who is this?','Where are you?']})},on(c,t){goOn(c,c.who,/who|name/i.test(t)?['It’s… now that’s funny.','I had it a minute ago.','There are a lot of us down here. Nobody else can remember theirs either.']:['It’s a garage. There aren’t any cars.','Everybody’s facing the elevator.','I’m going to stand with them for a bit. My feet hurt.'])}},
 dara1:{who:'dara',from:()=>'Dara',voice:'airy',rate:.9,start(c){callSay(c,['I wanted to try talking.','It’s harder than letters. I have to hold on to the whole breath.','Ask me one thing.'],{opts:['Does it hurt?','What happens at 4:14?','Can you come back?']})},on(c,t){goOn(c,'dara',/hurt/i.test(t)?['No. It’s like being a word on the tip of somebody’s tongue.','All day. Every day. Nobody ever quite says it.']:/4|four|night|happen/i.test(t)?['Everything gets read out. The whole directory, every name.','If they say yours, you wake up at your desk with your coat on.','I listen every night. They get to V and they stop, and then they go on.']:['If somebody counted again. Out loud. All of us, by name.','Nobody’s ever counted twice.'])}},
 client1:{from:'No caller ID',voice:'glassy',rate:.74,start(c){callSay(c,['Good morning.','We have a question. It is not about the count.','What is the weather?'],{ask:'Tell them'})},on(c,t){if(c.n===1){c.n=2;c.said=t;logit(`the Client phoned and asked about the weather. The player said: "${t}"`);S.facts.push(`The player told the Client the weather is: ${t}`);callSay(c,['We have written that down.','Can you see it from where you are sitting?'],{opts:['Yes.','No. There’s no window.']})}else callEnd(c,/\b(yes|yeah|yep|sure|i can)\b/i.test(t)?['There is no window at 3-014.','It was kind of you to say so.']:['No.','That is what the last one said.'])}}
});
const pe=(id,day,when,sec,run)=>EV.push(['p_'+id,day,when,sec,run]);
/* Monday */
pe('drawer',1,()=>T('a1'),24,()=>{talk('marcy','Ooh, one more thing! There’s a work cell in your desk drawer! The drawer sticks, give it a good tug!');setTimeout(()=>{if(S){phoneOn();toast('phone','You opened the drawer','There’s a phone in it. It’s already on.',()=>openApp('phone'),9000)}},5000*(window.FAST||1))});
pe('call1',1,()=>S.fired.p_drawer&&T('a2'),20,()=>startCall('marcy1'));
pe('lib',1,()=>S.fired.p_drawer,46,()=>ptext('lib','Coulter Branch Library: DARA, your item “How to Disappear Completely” is 206 days overdue. Reply STOP to stop.'));
/* Tuesday */
pe('theo',2,()=>S.ph.on&&!isGone('theo'),26,()=>ptext('theo','hey it’s theo. from the wall','your cell was on the old extension list. it says dara next to it. who’s dara',{pic:'theo'},'proof of life'));
pe('gone',2,()=>Object.values(S.closed).includes(1)&&T('b1'),24,()=>startCall('gone'));
pe('dara',2,()=>F('ghost')||T('b3'),14,()=>{S.fired.dphone=1;ptext('dara','is this on',{pic:'pdrawer'},'this was my phone. they wiped the desk and forgot the drawer. it sticks',...(D1()?[lastTime()]:[]),'don’t use my name in the office chat. he reads the office chat. he can’t read this one',{choice:'h1'})});
/* Wednesday */
pe('lemon',3,()=>isGone('lorna'),20,()=>ptext('theo',{pic:'plemon'},'free','no note. whose desk is that'));
pe('back',3,()=>T('c1')||T('c2'),32,()=>{ptext('num',{pic:'pback'});setTimeout(()=>S&&ptext('dara','that wasn’t me','don’t turn around for a minute. he’s going'),14000*(window.FAST||1))});
pe('home',3,()=>S.fired.n3,50,()=>ptext('dara','try calling your house. it’s in the contacts. it was in mine too'));
pe('mole',3,()=>T('c3'),46,()=>ptext('dara','one of them tells grant things. not theo. i never worked out which one','it isn’t their fault. they think it’s small talk'));
pe('pr',3,()=>S.fired.p1&&!isGone('priya'),44,()=>ptext('priya','it’s priya. got this number off a wiped backup, sorry','whatever’s on your machine, it’s only been awake since march. and it’s polite'));
/* Thursday */
pe('dcall',4,()=>T('d2')||T('d3'),20,()=>startCall('dara1'));
pe('btn',4,()=>!isGone('theo')&&S.esc.st!=='out',38,()=>ptext('theo','ok explain this',{pic:'pbtn'},'the elevator has a button under the lobby. it’s the only one anybody’s worn out'));
pe('dpic',4,()=>S.fired.p_dcall,48,()=>ptext('dara',{pic:'pdara'},'this is me. february. theo took it','he doesn’t remember taking it. i thought somebody should know what i look like'));
pe('nudge',4,()=>F('sawTheo')&&['none','caught'].includes(S.esc.st)&&!S.saved.theo,16,()=>ptext('dara','that’s theo in your queue','change his row and he stays till next week. or you could try to get him out. nobody’s ever tried to get anybody out'));
/* whichever morning Theo wakes up having been outside */
[3,4,5].forEach(d=>pe('back'+d,d,()=>S.esc.st==='back'&&S.forgot===d,12,()=>{ptext('theo','weird question',{pic:'pdoor'},'why do i have this on my phone. it says i took it last night. whose house is that');ptext('dara','he got out. and then they read the list and his name was on it','next time take him off the list before 4:14. and pick up when they call')}));
[3,4,5].forEach(d=>pe('free'+d,d,()=>S.esc.st==='free'&&S.out.theo===d-1,10,()=>{ptext('theo','I REMEMBER THE DRIVE HOME',{pic:'pdoor'},'it’s green. my front door is GREEN',{pic:'pcar'},'there’s a gray sedan out front with its lights on. been on all night. is that yours');ptext('dara','there’s never been an exit on that log before','thank you. i needed to see one')}));
/* Friday */
pe('client',5,()=>T('e1')||S.fired.v5,40,()=>startCall('client1'));
pe('exit',5,()=>S.esc.st==='free',46,()=>ptext('theo','i’m downstairs. outside downstairs. i can see the lobby','you could just come down. i’ll say your name. i’ll say it as loud as you want',{choice:'out'}));
pe('dfri',5,()=>S.fired.dphone&&!F('reported'),26,()=>ptext('dara','it’s friday','whatever you do today, read before you click'));

/* voicemail from whoever vanished the night before */
Object.assign(VM,{
 g_walter:{from:'(no caller)',ext:'309',voice:'rounded',rate:.88,text:VM.v2.text},g_lorna:{from:'(no caller)',ext:'304',voice:'buttery',rate:.92,text:VM.v3.text},
 g_priya:{from:'(no caller)',ext:'305',voice:'airy',rate:.95,text:()=>'Hey, it’s IT. It’s… it’s me. I’m following that second login. It goes down, not out. There’s a switch closet on B two, and there’s a port in it with everybody’s name on. Mine’s lit. Yours is lit. … Huh. Mine just went off.'},
 g_theo:{from:'(no caller)',ext:'315',voice:'rounded',rate:1,text:()=>'Hey neighbor. It’s me from the wall. I got in the elevator to go get a snack and it just kept going. There’s so many people down here. Nobody’s talking. … I had a cake tomorrow, right? Somebody should have the cake.'}});
const vmWho=m=>m.g?m.g.who:({v1:'marcy',v2:'walter',v3:'lorna',v6:'dara'})[m.id]||(m.id.startsWith('g_')?m.id.slice(2):'client');
const VOICE={theo:['rounded',1],marcy:['airy',1.1],grant:['rounded',.8],priya:['airy',1],lorna:['buttery',.92],walter:['rounded',.86],dara:['airy',.9]};
function ringText(who,text){(S.vm??=[]).push({id:'x'+Date.now(),day:S.day,read:0,g:{who,text,t:S.clock}});save();emit('vm');[0,.7].forEach(t=>{tone(440,t,.5,.05);tone(480,t,.5,.05)});drawBar();toast('vm','New voicemail',who==='dara'?'(no caller)':P[who].n,()=>openApp('vm',{id:S.vm.at(-1).id}))}
const vmOf=m=>m.g?{from:m.g.who==='dara'||isGone(m.g.who)?'(no caller)':P[m.g.who].n,ext:m.g.who==='dara'?'314':String(STAFF.find(s=>s[0]===m.g.who)?.[5]||''),at:DAYS[m.day].slice(0,3)+' '+fmt(m.g.t),voice:VOICE[m.g.who]?.[0],rate:VOICE[m.g.who]?.[1],text:()=>m.g.text}:{...VM[m.id],at:m.id.startsWith('g_')?DAYS[Math.max(1,m.day-1)].slice(0,3)+' 5:14 PM':VM[m.id].at};
