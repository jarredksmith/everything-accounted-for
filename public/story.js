"use strict";
/* ======================================================================
   STORY DATA. Everything a writer would want to change lives in this file.
   People, mail, chat, files, sheets, record batches, daily tasks, timing.
   ====================================================================== */
const first=()=>S.name.trim().split(/\s+/)[0];
const last=()=>S.name.trim().split(/\s+/).slice(-1)[0];
const P={
 marcy:{n:'Marcy Dunleavy',t:'Records Lead',c:'#a0522d',mail:'m.dunleavy'},
 grant:{n:'Grant Sewell',t:'Director of Operations',c:'#37414b',mail:'g.sewell'},
 theo:{n:'Theo Banning',t:'Records Associate II',c:'#2f7d5b',mail:'t.banning'},
 walter:{n:'Walter Imes',t:'Facilities Technician',c:'#6a5a2f',mail:'w.imes'},
 lorna:{n:'Lorna Keats',t:'Accounts Specialist',c:'#8a3f72',mail:'l.keats'},
 priya:{n:'Priya Raman',t:'IT Support Analyst',c:'#3a5fa8',mail:'p.raman'},
 dara:{n:'Dara Voss',t:'Records Associate II',c:'#1b3a4b',mail:'d.voss'},
 client:{n:'The Client',t:'',c:'#111',mail:'',raw:'the client'},
 hr:{n:'OP People Team',t:'',c:'#1d4a3f',mail:'people'},
 fac:{n:'Facilities',t:'',c:'#7b8794',mail:'facilities'},
 acct:{n:'Accounts',t:'',c:'#7b8794',mail:'accounts'},
 it:{n:'IT Service Desk',t:'',c:'#7b8794',mail:'servicedesk'},
 mfp:{n:'3F-MFP Scanner',t:'',c:'#7b8794',mail:'3f-mfp'},
 post:{n:'Mail Delivery System',t:'',c:'#7b8794',mail:'postmaster'},
 parcel:{n:'Parcel Notice',t:'',c:'#b3261e',raw:'notice@parcel-track-alerts.example'},
 bakery:{n:'Third Street Bakery',t:'',c:'#b0643c',raw:'orders@thirdstreetbakery.example'}
};
/* A person is "gone" the morning after their record closes. */
const isGone=id=>(S.closed[id]!=null&&S.closed[id]<S.day)||(S.out?.[id]!=null&&S.out[id]<S.day);
const figures=()=>S?.flags.won?0:1+(S?Object.keys(S.closed).filter(k=>S.closed[k]<S.day).length:0);
const variance=()=>S.flags.won?0:+(5.5-Object.keys(S.closed).length-Object.keys(S.out||{}).length-(S.flags.r417?.5:0)).toFixed(1);
const vtext=()=>{const v=variance();return(v>0?'+':'')+v.toFixed(1)};
const T=id=>!!S.tasks[id],F=id=>!!S.flags[id];
const done=id=>{if(S.tasks[id])return;S.tasks[id]=1;emit('task',id);save()};
const flag=(id,v=1)=>{if(S.flags[id]===v)return;S.flags[id]=v;emit('flag',id);save()};
const nums=t=>(t.replace(/(\d),(?=\d{3})/g,'$1').match(/-?\d+(\.\d+)?/g)||[]).map(Number);

/* ---------- daily tasks (My Day) ---------- */
const TASKS={
 1:[['a1','Reply to Marcy’s welcome email','mail'],['a2','Finish Workplace Essentials on OPnet','web'],['a3','Total the supply sheet for Walter (cell D15)','grid'],['a4','Process records batch 1','rqs']],
 2:[['b1','Send IT your asset tag','mail'],['b2','Send Grant the third floor headcount','mail'],['b3','Review six expense claims on OPnet','web'],['b4','Process records batch 2','rqs']],
 3:[['c1','Find the duplicate invoice for Marcy','grid'],['c2','Confirm the variance to the Client','mail'],['c3','Sign Theo’s birthday card on OPnet','web'],['c4','Process records batch 3','rqs']],
 4:[['d1','Answer Grant’s question','mail'],['d2','Complete your week one self-review','web'],['d3','Order the birthday cake','web'],['d4','Process records batch 4','rqs']],
 5:[['e1','Reply to Grant about your position','mail'],['e2','Process records batch 5','rqs']]
};
const tasks=()=>{const t=[...TASKS[S.day]];if(S.day===5&&F('accepted'))t.push(['e3','Close record '+REC(),'rqs']);return t};
const allDone=()=>tasks().every(t=>T(t[0]));
/* The hidden thread for each day, and the draft that turns up if you miss it */
const THREAD={1:()=>F('read1'),2:()=>F('read2'),3:()=>F('read3'),4:()=>F('read4')||F('reported'),5:()=>F('won')||F('reported')||F('accepted')};
const batchOpen=()=>({1:T('a1')&&T('a2')&&T('a3'),2:T('b1')&&T('b2')&&T('b3'),3:T('c1')&&T('c2')&&T('c3'),4:T('d1')&&T('d2')&&T('d3'),5:T('e1')})[S.day];

/* ---------- mail ---------- */
const sig=id=>{const p=P[id];return `<div class="sig">${isGone(id)?'':`${p.n}<br>${p.t}<br>Ostrander Pell`}</div>`};
const ps=(...a)=>a.map(x=>`<p>${x}</p>`).join('');
const MAIL={
 welcome:{from:'marcy',ask:'a1',ok:()=>true,subj:'Welcome to the third floor!',chips:[['Say thanks','Thank you, Marcy! My mail is working and I’m settling in.']],on(){done('a1')},
  body:()=>ps(`Hi ${esc(first())},`,'Welcome to Ostrander Pell! We are so happy you’re here. You’re at desk 3-014, which only just opened up, so the timing could not have been better.','Here’s your first day:')+`<ul><li>Reply to this so I know your mail works</li><li>Complete <b>Workplace Essentials</b> on OPnet (it’s in the browser, under Training)</li><li>Help Walter in Facilities with a spreadsheet. He’ll write to you</li><li>Process your first batch in the <b>RQS Client</b></li></ul>`+ps('The <b>My Day</b> app on your taskbar keeps track of all of it. When everything is ticked off you can clock out from the Start menu.','Everything accounted for!')+sig('marcy')},
 walter:{from:'walter',subj:'Supply sheet, when you get a minute',att:['supplies'],chips:[['Will do','No problem, I’ll have it done shortly.']],
  body:()=>ps('Hi,',`${isGone('walter')?'':'Walter from Facilities, 3-009, by the elevator. '}They tell me you’re good with spreadsheets, or that you’re new. Around here that’s the same thing.`,'The Q3 supply sheet needs a total in cell <b>D15</b>. A formula’s fine, so is doing it on your fingers. Hit Save and I’m all set.','I’d do it myself but I’ve got the coffee machine in nine pieces.')+sig('walter')},
 walter2:{from:'walter',subj:'RE: Supply sheet, when you get a minute',body:()=>ps('Got it, thank you. Coffee’s running again.','I left a chair at your desk. Blue one. It leans a little but it’s the best one in the building, so don’t tell anyone where it came from.')+sig('walter')},
 people1:{from:'hr',subj:'Parking garage: level B2 closed through Friday',body:()=>ps('Level B2 will be closed for restriping through Friday, October 9. Please use B1 or the surface lot on Coulter Street.','Badge access to B2 will not work during this time. If you find yourself on B2, please return to B1.')},
 kitchen:{from:'marcy',subj:'Kitchen reminders',
  body:()=>RUN().kit?ps('Hi all! Some house rules for the third floor kilchen.','Please rinse yoor mug before it goes in the sink. Food left over a weekond is thrown away, no exceptions.','Don’t forgek to change the coffee filter. Spills happen, just wipe them ip.','Keep the microwave doon closed when it’s running, and label your lunth.','Please report leaks to Facirities. My door is alwaas open.','Thank you for sharisg the space. Have a wonderful dah!')+sig('marcy'):ps('Hi all! A few quick notes about the third flocr kitchen.','Pleahe label anything you put in the fridge. Unlabeled food goes out every Friday at 4:00, evee if it looks expensive.','The cocfee machine is back up and running. Do not put metal in the microwake, and wipe down the counter when you are finishet.','Dishes left in the sink ovhrnight will be thrown away. Take home your own containees at the end of the week. Paper towels are in the supply clobet, not under the sink.','Questiins? My door is always open. Thanks for being such a great tean!')+sig('marcy')},
 batch1:{from:'marcy',subj:'Your first batch is ready',
  body:()=>ps('Your first records batch is waiting in the <b>RQS Client</b>. It’s the easiest job in the building:')+'<ul><li>Every record has two sides, INTAKE and SOURCE</li><li>If every field agrees, <b>Close</b> it</li><li>If any field is different, <b>Flag</b> it. It goes back to be corrected</li></ul>'+ps('You don’t need to worry about what the records are for. Just keep an eye on your pace!')+sig('marcy')},
 tue:{from:'marcy',subj:'Happy Tuesday!',body:()=>ps(`Good morning ${esc(first())},`,'What a first day! Your pace was in the top ten percent for a new starter. Grant noticed. I hope the drive in was easy!','Three small things first today, then batch 2. IT needs your asset tag, Grant would like a headcount, and Accounts has some expense claims for you.','Everything accounted for!')+sig('marcy')},
 asset:{get from(){return isGone('priya')?'it':'priya'},ask:'b1',ok:t=>/OP-?\s?30417/i.test(t),subj:'Asset tag for 3-014',chips:[['Send the tag','Hi Priya, my asset tag is ']],
  body:()=>ps('Hey, quick inventory thing.',`I’ve got a blank next to desk 3-014. Could you reply with your asset tag? It’s in <b>Settings</b>, under <b>About</b>.`,'Should take ten seconds. Thanks!')+sig('priya'),
  on(t){if(/OP-?\s?30417/i.test(t)){done('b1');later('assetok',5)}else later('assetno',4)}},
 assetok:{get from(){return isGone('priya')?'it':'priya'},subj:'RE: Asset tag for 3-014',body:()=>ps('Perfect, thank you.','Huh. It says that machine was wiped before you started, but the profile count is two. I’ll take a look when I get a second. Probably nothing.')+sig('priya')},
 assetno:{get from(){return isGone('priya')?'it':'priya'},subj:'RE: Asset tag for 3-014',body:()=>ps('Hmm, that doesn’t look like one of ours. It should start with OP- and have five digits. Settings, then About.')+sig('priya')},
 head:{from:'grant',ask:'b2',ok:t=>nums(t).includes(floor3().length),subj:'Headcount',chips:[['Send a number','The third floor headcount is ']],
  body:()=>ps('How many people are on the third floor.','Use the directory. Number only.')+sig('grant'),
  on(t){const n=nums(t).filter(x=>x!==3),c=floor3().length;if(n.includes(c)){done('b2');later('headok',6)}else later('headno',5)}},
 headok:{from:'grant',subj:'RE: Headcount',body:()=>ps('Correct.')+sig('grant')},
 headno:{from:'grant',subj:'RE: Headcount',body:()=>ps('Count again. Use the directory on OPnet, third floor only.','If the directory and the room disagree, the directory is correct.')+sig('grant')},
 exp:{get from(){return isGone('lorna')?'acct':'lorna'},subj:'Six expense claims, please and thank you',att:['policy'],
  body:()=>ps(`Hi ${esc(first())},`,'I’m told you’re the new careful one, so congratulations, you’ve inherited expense review. There are six claims on <b>OPnet under Expenses</b>. Approve what follows the policy and deny what doesn’t. The policy is attached.','Fair warning, Ivo in Legal has never once in his life multiplied anything correctly.',isGone('lorna')?'There is no one in Accounts to thank you.':'I’ve got lemon bars at my desk if you get through them before lunch.')+(isGone('lorna')?'':sig('lorna'))},
 expok:{get from(){return isGone('lorna')?'acct':'lorna'},subj:'RE: Six expense claims, please and thank you',body:()=>ps(isGone('lorna')?'Six claims processed.':'You caught Ivo! Lemon bar earned. Two, actually.',isGone('walter')?'One of those claims came through with no name on it, did you see that? Eleven dollars for a coffee machine gasket. I keep feeling like I should know whose it is.':'')+(isGone('lorna')?'':sig('lorna'))},
 coffee:{from:'fac',subj:'3rd floor coffee machine out of service',body:()=>ps('The third floor coffee machine is out of service.','There is currently no one assigned to this equipment. Please use the machine on the second floor.')},
 phish:{from:'parcel',subj:'ACTION REQUIRED: your parcel could not be delivered',body:()=>ps('Dear Customer,','We attempted to deliver your parcel but nobody was at the adress. A fee of $1.99 is required to release the item.')+'<p><button class="btn p" data-act="phish">Release my parcel</button></p>'+ps('If you do not act within 24 hours your parcel will be destroyed.')},
 phishbad:{from:'it',subj:'You clicked a simulated phishing email',body:()=>ps('This was a test. The parcel email was sent by IT to see who would click the button. You did.','Look for a sender you don’t recognize, a false deadline and spelling that is slightly off. If spelling in a message is slightly off, there is usually a reason.')},
 phishgood:{from:'it',subj:'Nice catch',body:()=>ps('You reported a simulated phishing email. Thank you for reading closely. Fewer people do than you’d think.')},
 wed:{from:'marcy',ask:'c1',ok:t=>/20917/.test(t),subj:'Can you help out Accounts?',att:['invoices'],chips:[['Send the invoice number','The duplicate that should be voided is invoice ']],
  body:()=>ps(`Morning ${esc(first())}!`,isGone('lorna')?'Accounts is a bit short-handed. It always has been, I don’t think we’ve ever had anyone in that seat.':'Lorna is buried this morning, so I said you’d help.',`In the attached September invoices, one bill was entered and paid <b>twice</b> under two different invoice numbers. Same vendor, same PO, same amount. Reply with the number of the <b>later</b> one so we can void it.`,'And don’t forget to sign Theo’s birthday card on OPnet! It’s Friday. Shh.')+sig('marcy'),
  on(t){if(/20917/.test(t)){done('c1');later('wedok',6)}else if(/20871/.test(t))later('wedearly',4);else later('wedno',4)}},
 wedok:{from:'marcy',subj:'RE: Can you help out Accounts?',body:()=>ps('That’s the one! Voided. Thank you!',isGone('lorna')?'There were lemon bars on the Accounts desk this morning, and no note. Help yourself!':'Lorna says thank you too.')+sig('marcy')},
 wedearly:{from:'marcy',subj:'RE: Can you help out Accounts?',body:()=>ps('So close! That’s the original. I need the number of the later copy.')+sig('marcy')},
 wedno:{from:'marcy',subj:'RE: Can you help out Accounts?',body:()=>ps('Hmm, that one looks fine to me. Try matching the PO numbers. Two rows share one.')+sig('marcy')},
 client:{from:'client',ask:'c2',ok:t=>nums(t).some(n=>Math.abs(n-variance())<.01),subj:'Variance',chips:[['Send the figure','The current variance is ']],
  body:()=>ps('Confirm the current variance.','It is displayed at the top of your records system. Reply with the figure exactly as shown.','It should be a whole number. It has not been a whole number since March.'),
  on(t){if(nums(t).some(n=>Math.abs(n-variance())<.01)){done('c2');later('clientok',7)}else later('clientno',5)}},
 clientok:{from:'client',subj:'RE: Variance',body:()=>ps('Received. That is an improvement on Monday.','You are not the one who used to answer these.')},
 clientno:{from:'client',subj:'RE: Variance',body:()=>ps('That is not the figure. Open your records system and look again.')},
 steps:{from:'hr',subj:'October step challenge: standings',body:()=>ps('The October step challenge is off to a great start! The third floor leads with an average of 6,204 steps.',isGone('walter')?'One tracker with no name attached is still logging about 9,400 steps a day, mostly between the elevator and the third floor kitchen. If this is your tracker, please contact the People Team.':'Reminder that shaking the tracker does not count. You know who you are, second floor.')},
 scan:{from:'mfp',subj:'Scan from 3F-MFP, 4:14 AM',att:['scan'],body:()=>ps('A document was scanned to your address.','Pages: 1<br>Mode: grayscale<br>Scanned by: (none)<br>Time: 4:14 AM','This is an automated message. If the image is too dark to read, adjust the brightness.')},
 dv:{from:'grant',ask:'d1',ok:t=>/^\s*(yes|no|nothing)\b/i.test(t),subj:'Activity on your workstation',chips:[['Tell him','Yes. I found files signed “D” from whoever had this desk before me.'],['Keep it to yourself','Nothing unusual on my end.']],
  body:()=>ps('An audit found activity on the machine at 3-014 from a retired profile. Initials D.V.','If you’ve come across files, notes or messages from that profile, tell me and I’ll have the machine cleaned. If you haven’t, say so.','I would rather hear it from you.')+sig('grant'),
  on(t){if(T('d1'))return;const no=/\b(no|nothing|haven.?t|not|never|nope)\b/i.test(t),yes=/\b(yes|yeah|found|files?|notes?|dara|signed|drafts?)\b/i.test(t);if(no){done('d1');flag('lied');later('dvno',7)}else if(yes){done('d1');flag('reported');later('dvyes',6)}else later('dvhuh',4)}},
 dvyes:{from:'grant',subj:'RE: Activity on your workstation',body:()=>ps('Thank you. The machine has been cleaned.','You’ll do well here.')+sig('grant')},
 dvno:{from:'grant',subj:'RE: Activity on your workstation',body:()=>ps('All right.','She was good at her job too.')+sig('grant')},
 dvhuh:{from:'grant',subj:'RE: Activity on your workstation',body:()=>ps('Yes or no, please.')+sig('grant')},
 thu:{from:'marcy',subj:'Almost there!',body:()=>ps(`Hi ${esc(first())},`,'Two forms on OPnet today, both under <b>Forms</b>: your week one self-review, and the cake order for tomorrow. You pick what it says!','Then batch 4. You’re on track to finish the week as our fastest starter since I don’t know when.')+sig('marcy')},
 itgone:{from:'it',subj:'Ticket closed: two profiles on 3-014',body:()=>ps('Your ticket has been closed automatically.','Reason: this ticket was opened by a user who does not exist.')},
 offer:{from:'grant',ask:'e1',ok:t=>/^\s*(i accept|accept|yes|no|i.?d rather not|is there a record)/i.test(t),subj:'Your position',chips:[['Accept','I accept.'],['Decline','I’d rather not. I’ll finish my batch.'],['Ask','Is there a record for me too?']],
  body:()=>ps(`${esc(first())},`,'Your numbers this week are the best I’ve seen since the person who had your desk. '+(F('reported')?'You were direct with me yesterday, so I’ll be direct with you.':'I expect you’ve been reading her notes, so I’ll be direct.'),'There is a number. The Client sets it, and the world is supposed to match it. It never does. There are always a few people more than there should be. We find the difference and we close it. Nobody is hurt. By morning there was never anybody to hurt.','You’ll have noticed by now that nobody goes home. The directory is read at 4:14 every morning, and everyone who is in it is here. If you aren’t in it, you aren’t. That is all there is to it. There is no drive.','The decimal is Dara Voss. In March she closed her own record. She was the fastest associate we ever had, and she had stopped reading the names. It only half took. We have been half a person out ever since.','Close <b>record '+REC()+'</b> properly and the count is whole. I’d like you to be the one who does it. After that I’d like you to have Marcy’s job.','Reply and accept. If you’d rather not, finish your batch as normal and we’ll say no more about it.')+sig('grant'),
  on(t){if(F('accepted'))return;if(/\?/.test(t)&&!/\baccept/i.test(t))later('offerq',5);else if(/\b(not|no|decline|won.?t|don.?t|never|refuse|quit)\b/i.test(t)){done('e1');flag('declined');later('offerno',6)}else if(/\b(accept|yes|ok|okay|deal|agree|sure)\b/i.test(t)){done('e1');flag('accepted');later('offeryes',6)}else later('offerhuh',4)}},
 offerq:{from:'grant',subj:'RE: Your position',body:()=>ps('There’s a record for everyone. I read mine every Friday.','That wasn’t an answer. Accept or don’t.')+sig('grant')},
 offerhuh:{from:'grant',subj:'RE: Your position',body:()=>ps('I need a yes or a no.')+sig('grant')},
 offeryes:{from:'grant',subj:'RE: Your position',body:()=>ps('Good. I’ve taken one item out of your batch. You don’t need to know which.','When the batch is done, open <b>Lookup</b> in RQS and close '+REC()+'.')+sig('grant')},
 offerno:{from:'grant',subj:'RE: Your position',body:()=>ps('Understood. Your batch is ready.','Keep your pace up.')+sig('grant')},
 cake:{from:'bakery',subj:'Your order is ready for pickup',body:()=>ps('Hello! Your cake is ready at the counter.',`Flavor: ${esc(S.flags.cakeF||'Chocolate')}<br>Message: “${esc(S.flags.cakeT||'Happy Birthday Theo')}”`)},
 cake2:{from:'marcy',subj:'Mystery cake!!',body:()=>ps(isGone('theo')?'There’s a birthday cake in the kitchen and nobody knows who it’s for! There’s a name on it but we don’t have anyone by that name. Somebody must have ordered it by mistake. Free cake!':'Cake in the kitchen at 3:25! Theo, act surprised!')+sig('marcy')},
 bounce:{from:'post',subj:'Undeliverable: your message',body:p=>ps(`Your message to <b>${esc(p.to)}</b> could not be delivered.`,'Reason: there is no such person.',p.dead?'Status: opened at 4:14 AM.':'')},
 won1:{from:'client',subj:'The count',body:()=>ps('We have received your recount.','You read every record twice. The first time, the figure was the one we have always used. The second time it was not. We have checked it. We had never checked it.','The number was ours, and it was wrong. There were never too many of you.','Variance: 0.0','We won’t need Records any more. Thank you for reading the names.')},
 won2:{from:'dara',subj:'(no subject)',body:()=>ps(`${esc(first())},`,'Look at that. I can type.','I’m at the coffee machine with Walter. He says you’re in his chair and you’re welcome to keep it.','Come find us before you clock out. I’d like to know what you look like.','Dara')}
};
/* Drafts folder: messages you didn't write */
const DRAFT={1:'the misspelled letters in marcys kitchen email. only the wrong ones. in order.',2:'not the mail. the calendar. your meetings start at odd minutes this week. 1 is A.',3:'play clearfield. open the shared board. you have to lose.',4:'the scan isnt black. turn the brightness up.',5:'command. recount. then every name. everyone who was here.'};

/* ---------- chat ---------- */
const CH={
 t1:{who:'theo',opts:()=>[['Nice to meet you','nice to meet you! any tips?',['tip one, second floor has the good vending machine','tip two, don’t read the names. in the records i mean. you go way faster if you just look at the shapes','that’s it that’s the whole job']],['What do we actually do here?','so what do we actually do here?',['we reconcile','if two things match you close it. if they don’t you flag it','i asked what for once and marcy sent me a link to the step challenge','tip: don’t read the names. you go way faster']]]},
 t2:{who:'theo',opts:()=>[['Maybe she’s tired','maybe she’s just tired?',['maybe. but it’s always just one letter per word. like someone went through and swapped them','anyway']],['Which letters?','which letters?',['i didn’t write them down i have a life','i’m kidding i don’t. first one was '+(RUN().kit?'an L':'a C')]]]},
 t3:{who:'theo',opts:()=>isGone('walter')?[['Walter fixed it yesterday','can’t walter fix it? he had it running yesterday',['who’s walter']],['Someone fixed it yesterday','didn’t someone fix it yesterday?',['did they? huh. who']]]:[['Ask Walter','ask walter, he fixed it yesterday',['he’s on it. he says it “only wanted attention”']]],
  after(){if(isGone('walter'))talk('theo',{offer:'t4'})}},
 t4:{who:'theo',opts:()=>[['Walter Imes. Facilities.','walter imes. facilities. he sits at 3-009',['3-009 is the plant','are you thinking of your last job?','cool chair by the way. where’d you get it']],['Never mind','never mind',['ok lol','cool chair by the way. where’d you get it']]]},
 p1:{who:'priya',opts:()=>[['Is that bad?','is that bad?',['it’s just weird. the second profile is d.voss and i can’t find a person that goes with it','i’m opening a ticket. if you see the mouse move on its own, tell me first ok? not grant']],['I’ve seen some odd things','i’ve been getting some odd files and drafts',['ok. don’t delete them','and don’t send them to me either. i’d have to log it','i’m opening a ticket about the profile. i’ll come by tomorrow']]]},
 t5:{who:'theo',opts:()=>[['Your name is in my queue','theo your name is in my queue',['lol what','like a different theo banning?']],['When did you start here?','what’s your start date?',['june 14 2021. why','why are you asking me that']]],after(){talk('theo',{offer:'t6'})}},
 t6:{who:'theo',opts:()=>[['It’s you. Same desk, same date.','it’s you. 3-015, june 14 2021',['ok that’s me','so what happens if you close it']],['What happens to the ones we close?','what do you think happens to the ones we close?',['nothing? they go in the done pile','why would that be a question']]],after(){talk('theo',{offer:'t7'})}},
 t7:{who:'theo',opts:()=>[[`Do you remember ${(goneNames()[0]||'Dara').split(' ')[0]}?`,`do you remember ${(goneNames()[0]||'Dara').split(' ')[0].toLowerCase()}?`,['no. should i','…who’s that blue chair from','ok i don’t love this','don’t close it? i have a cake tomorrow']],['Don’t worry about it','don’t worry about it',['ok well now i’m worried about it','don’t close it? i have a cake tomorrow']]]},
 g1:{who:'grant',opts:()=>[['Just curious','just looking someone up',['There’s no one by that name.','Searches are logged. It’s nothing personal.']],['Sorry','sorry, typo',['All right.']]]},
 g2:{who:'grant',opts:()=>[['I changed one cell','i changed one cell',['She worked that out too. It took her four years.','A record that doesn’t match comes back on Monday. And the Monday after that.','You can’t keep changing cells forever.']],['Say nothing','…',['You can’t keep changing cells forever.']]]}
};
/* ---------- timing: when each thing arrives (sec = real seconds after its condition is met) ---------- */
const say=(who,...m)=>()=>talk(who,...m);
const EV=[
 ['welcome',1,()=>1,2,()=>post('welcome')],
 ['ppl1',1,()=>1,20,()=>post('people1')],
 ['t1',1,()=>T('a1')||R('welcome'),12,say('theo','hey, new neighbor. 3-015, other side of the wall. i’m theo',{offer:'t1'})],
 ['walter',1,()=>T('a1'),24,()=>post('walter')],
 ['walter2',1,()=>T('a3'),48,()=>post('walter2')],
 ['kitchen',1,()=>T('a3')||T('a2'),30,()=>post('kitchen')],
 ['t2',1,()=>R('kitchen'),14,say('theo','ok did you see marcy’s kitchen email','she has sent like four hundred of those and i have never seen a typo. that one had eleven. i counted',{offer:'t2'})],
 ['batch1',1,()=>batchOpen(),3,()=>post('batch1')],
 ['m1',1,()=>T('a4'),9,()=>talk('marcy',`${avg().toFixed(1)} seconds a record!! On your FIRST day!`,'You can clock out whenever you’re ready. Start menu, bottom right. See you tomorrow!')],

 ['tue',2,()=>1,2,()=>post('tue')],
 ['asset',2,()=>1,16,()=>post('asset')],
 ['head',2,()=>1,34,()=>post('head')],
 ['coffee',2,()=>isGone('walter'),18,()=>post('coffee')],
 ['t3',2,()=>1,24,say('theo','coffee machine’s dead again',{offer:'t3'})],
 ['exp',2,()=>T('b1')||T('b2'),8,()=>post('exp')],
 ['phish',2,()=>T('b1'),30,()=>post('phish')],
 ['expok',2,()=>T('b3'),40,()=>post('expok')],
 ['cal2',2,()=>T('b2'),16,()=>{talk('theo','why is every meeting on my calendar at a weird time','who starts a standup at '+fmt(600+WD(1).charCodeAt(1)-64).replace(' AM',''))}],
 ['ghost',2,()=>T('b4'),6,()=>{ghostType()}],
 ['m2',2,()=>T('b4'),12,say('marcy','Batch 2 done and it’s not even late! You are FLYING.')],

 ['wed',3,()=>1,2,()=>post('wed')],
 ['client',3,()=>1,18,()=>post('client')],
 ['lemon',3,()=>1,26,()=>talk('theo',isGone('lorna')?'free lemon bars at the empty accounts desk':'lorna made lemon bars again. this floor has one thing going for it')],
 ['p1',3,()=>T('c1')||T('c2'),14,say('priya','hey, weird question','your machine has two profiles on it. one is you','the other one is signed in right now',{offer:'p1'})],
 ['steps',3,()=>T('c2'),20,()=>post('steps')],
 ['odd',3,()=>T('c1')&&T('c2'),6,()=>{flag('odd');lieClock('4:14 AM',22);toast('day','New task added','Lose a game of Clearfield',()=>openApp('day'))}],
 ['t8',3,()=>F('odd'),24,say('theo','did you put a shared board on clearfield? it’s impossible. i’ve lost six times')],
 ['m3',3,()=>T('c4'),6,say('marcy','Three for three! Grant asked me who you were. In a good way!')],

 ['scan',4,()=>1,1,()=>post('scan',254)],
 ['thu',4,()=>1,5,()=>post('thu')],
 ['dv',4,()=>1,22,()=>post('dv')],
 ['itgone',4,()=>isGone('priya')&&S.fired.p1,22,()=>post('itgone')],
 ['p2',4,()=>!isGone('priya'),22,say('priya','grant told me to drop the ticket about your machine','so i’m dropping it. officially')],
 ['wipe',4,()=>F('reported'),5,()=>{wipe()}],
 ['t9',4,()=>T('d3'),8,say('theo','someone told me there’s a cake','i’m going to act so surprised')],
 ['t5',4,()=>F('sawTheo'),5,()=>{S.choice.theo='t5';emit('chat')}],
 ['saveT',4,()=>S.saved.theo,6,()=>{if(S.choice.theo==='t5')delete S.choice.theo;talk('theo','ok weird. my directory page just changed','did you do that','…thank you i think?')}],
 ['m4',4,()=>T('d4'),7,say('marcy','Batch 4 in the books! One more day!')],

 ['offer',5,()=>1,3,()=>post('offer')],
 ['cake',5,()=>1,12,()=>post('cake')],
 ['cake2',5,()=>1,24,()=>post('cake2')],
 ['t10',5,()=>!isGone('theo')&&S.saved.theo,20,say('theo','happy birthday to me','grant came by and asked me my start date. twice. i told him the wrong one like you did')],
 ['g2',5,()=>S.saved.you,5,()=>{snd.low();talk('grant','That was clever.',{offer:'g2'})}],
 ['m5',5,()=>T('e2')&&!F('accepted'),14,say('marcy','That’s the week! Go home, you’ve earned it!')]
];

/* ---------- directory (also the SOURCE side of every staff record) ---------- */
const STAFF=[['nb','OP-1088','Nadia Brill','Payroll Specialist','2-004','214','02/03/2014'],['ot','OP-1131','Owen Tack','Payables Clerk','2-006','216','08/19/2015'],['yd','OP-1402','Yusuf Dane','Benefits Analyst','2-011','221','01/06/2020'],
 ['grant','OP-0007','Grant Sewell','Director of Operations','3-001','301','09/01/1998'],['marcy','OP-0412','Marcy Dunleavy','Records Lead','3-002','302','05/12/2004'],['lorna','OP-0866','Lorna Keats','Accounts Specialist','3-004','304','10/24/2011'],['priya','OP-1519','Priya Raman','IT Support Analyst','3-005','305','03/28/2022'],['cr','OP-1544','Colm Reyes','Records Associate I','3-007','307','07/11/2022'],['bh','OP-1290','Beatrix Hahn','Records Associate II','3-008','308','04/16/2018'],['walter','OP-0931','Walter Imes','Facilities Technician','3-009','309','11/05/2012'],['of','OP-1602','Omar Fitch','Records Associate I','3-010','310','09/18/2023'],['jo','OP-1377','Janelle Oduya','Quality Analyst','3-011','311','06/03/2019'],['sp','OP-1206','Stuart Pike','Records Associate II','3-012','312','02/13/2017'],['you','OP-1718','','Records Associate II','3-014','314','10/05/2026'],['theo','OP-1471','Theo Banning','Records Associate II','3-015','315','06/14/2021'],
 ['hm','OP-0655','Helen Marsh','Client Relations','4-001','401','03/09/2009'],['il','OP-0702','Ivo Lund','Legal Counsel','4-003','403','08/22/2010']];
const staffRow=id=>4+STAFF.findIndex(s=>s[0]===id);
const staffBase=s=>[s[1],s[0]==='you'?S.name:s[2],...s.slice(3)];
const dirRows=()=>STAFF.map((s,i)=>['A','B','C','D','E','F'].map(c=>cellVal('master',c+(i+4)))).filter(r=>String(r[1]).trim());
const floor3=()=>dirRows().filter(r=>String(r[3]).startsWith('3-'));

/* ---------- spreadsheets ---------- */
const col=i=>String.fromCharCode(65+i);
const toCells=rows=>{const o={};rows.forEach((r,i)=>r?.forEach((v,j)=>{if(v!=='')o[col(j)+(i+1)]=v}));return o};
const SUP=[['Coffee, medium roast (case)',6,41.5],['Paper towels (case)',4,28.75],['Copy paper, letter',12,6.4],['Dry-erase markers',10,3.2],['LED tubes, 4 ft',16,7.85],['Air filters, 20x25',8,14.1],['Hand soap refill',9,5.65],['Trash liners',5,22.3],['Fridge labels (roll)',3,4.95],['Machine gasket, 58 mm',1,11.2]];
const INV=[['20844','Coulter Office Supply','09/01','PO-7710',318.40],['20849','Blue Lantern Cleaning','09/02','PO-7713',940.00],['20853','Harwick Elevator Co.','09/03','PO-7716',1275.00],['20858','Third Street Bakery','09/04','PO-7718',86.50],['20862','Northline Paper','09/08','PO-7722',452.16],['20867','Coulter Office Supply','09/09','PO-7725',129.95],['20871','Harwick Elevator Co.','09/10','PO-7729',1480.00],['20878','Sable Data Storage','09/11','PO-7731',2210.75],['20883','Blue Lantern Cleaning','09/14','PO-7734',940.00],['20889','Northline Paper','09/15','PO-7738',318.40],['20896','Ferris Pest Control','09/17','PO-7741',175.00],['20902','Coulter Office Supply','09/18','PO-7745',204.10],['20910','Sable Data Storage','09/21','PO-7748',2210.75],['20917','Harwick Elevator Co.','09/22','PO-7729',1480.00],['20924','Blue Lantern Cleaning','09/24','PO-7753',940.00],['20931','Third Street Bakery','09/28','PO-7756',112.25]];
const SHEETS={
 supplies:{name:'Supplies_Q3.grid',w:[230,70,96,110,30],rows:22,money:['C','D'],base:()=>toCells([['Q3 supply order, third floor'],null,['Item','Qty','Unit price','Line total'],...SUP.map((s,i)=>[...s,`=B${i+4}*C${i+4}`]),null,['Total','','','']]),head:[3],title:['A1'],bold:['A15'],
  onSave(){const v=Number(cellVal('supplies','D15')),t=SUP.reduce((a,s)=>a+s[1]*s[2],0);if(Math.abs(v-t)<.011)done('a3');else if(cellVal('supplies','D15')!=='')toast('grid','Check cell D15','The total doesn’t match the lines above it. Try =SUM(D4:D13)')}},
 invoices:{name:'Invoices_Sept.grid',w:[90,190,80,90,110,80],rows:26,money:['E'],base:()=>toCells([['September invoices, all paid'],null,['Invoice','Vendor','Date','PO','Amount','Status'],...INV.map(i=>[...i,'Paid'])]),head:[3],title:['A1']},
 master:{name:'Directory_Master.grid',w:[90,170,190,76,60,100],rows:28,money:[],base:()=>toCells([['Directory master. Source for OPnet and RQS.'],null,['ID','Name','Title','Desk','Ext','Start date'],...STAFF.map(s=>isGone(s[0])?[]:staffBase(s))]),head:[3],title:['A1'],onSave(){emit('master')}}
};

/* ---------- files ---------- */
const DIRS={desk:{n:'Desktop',p:'This PC > Desktop',i:'desk'},docs:{n:'Documents',p:'This PC > Documents',i:'docs'},dl:{n:'Downloads',p:'This PC > Downloads',i:'down'},shared:{n:'Shared (S:)',p:'S: > Shared',i:'drive'},bin:{n:'Recycle Bin',p:'Recycle Bin',i:'del'}};
const TXT={
 hand:()=>`RECORDS HANDBOOK (rev. 41)\n\n1. Every record has two sides. INTAKE is what we were told.\n   SOURCE is what we have.\n\n2. If every field agrees, close the record.\n   If any field differs, flag it. A flagged record goes back\n   to Intake and cannot be closed until the sides agree.\n\n3. Associates may not flag a record whose sides agree.\n   Quality will return it to your queue.\n\n4. For staff records, SOURCE is read from\n   S:\\Shared\\Directory_Master at the moment you look.\n\n5. Variance is shown at the top of the RQS window.\n   The target variance is zero.\n\n6. Do not process a record that refers to you.\n   (Struck in rev. 41. All records are assigned at random.)`,
 policy:()=>`EXPENSE POLICY, SHORT VERSION\n\nMeals        Up to $45.00 per person. No alcohol.\nMileage      $0.67 per mile, exactly.\nLodging      Up to $180.00 per night.\nReceipts     Required for anything $25.00 or over.\n\nDeny a claim that breaks any line above.\nApprove everything else.`,
 agenda:()=>`Agenda\n- old business\n- new business\n- cake?`,
 groc:()=>`milk\nbread\nlight bulbs (60w)\nbirthday card for`,
 read1:()=>`If you're reading this, you noticed the letters. Most people see\na wrong letter and fix it in their head and move on.\n\nI had your desk. 3-014. I can't write to you the normal way.\nI can only move things that are already here. A letter, a row,\na minute. This file used to be a grocery list.\n\nTwo things.\n\nRead what you close. I mean the names.\n\nTomorrow, say good morning to somebody by name.\n\n1 of 4:  ${WD(0)}\n\n- D`,
 read2:()=>(Object.values(S.closed).includes(1)?`You closed ${P[Object.keys(S.closed).find(k=>S.closed[k]===1)].n.split(' ')[0]} on Monday. You didn't know. I didn't either,\nthe first forty times.\n\nWhen a record closes, the person closes with it. Nobody gets hurt.\nIt's quieter than that. By morning there was never anybody there,\nand whatever they used to fix just stays broken.\n\n`:`You kept someone on Monday. I don't know how you knew. I never kept anyone.\n\nWhen a record closes, the person closes with it. Nobody gets hurt.\nIt's quieter than that. By morning there was never anybody there.\n\n`)+`What they leave behind stays. A chair. A name on a card.\nThat's how you can tell somebody was here.\n\nNow tell me what you did last night. After work. Take your time.\nI'll wait. I've been waiting since March.\n\nseating_before is the third floor the way I remember it.\nHang on to it. You are going to need the names.\n\n2 of 4:  ${WD(1)}\n\n- D`
};
const FILES=()=>[
 ...Object.keys(S.notes).map(n=>({id:'n:'+n,name:n,dir:'desk',ic:'txt',size:'1 KB',type:'Text document',go:()=>openApp('note',{key:'n:'+n,own:n})})),
 {id:'hand',name:'Records_Handbook.txt',dir:'docs',ic:'txt',size:'4 KB',txt:'hand'},
 {id:'supplies',name:'Supplies_Q3.grid',dir:'dl',ic:'xls',size:'18 KB',show:()=>has('walter'),sheet:1},
 {id:'policy',name:'Expense_Policy.txt',dir:'shared',ic:'txt',size:'2 KB',txt:'policy'},
 {id:'invoices',name:'Invoices_Sept.grid',dir:'dl',ic:'xls',size:'31 KB',show:()=>has('wed'),sheet:1},
 {id:'master',name:'Directory_Master.grid',dir:'shared',ic:'xls',size:'22 KB',sheet:1},
 {id:'seat',name:'Seating_3F.png',dir:'shared',ic:'pic',size:'240 KB',pic:1},
 {id:'minutes',name:'minutes.arc',dir:'docs',ic:'arc',size:REC()+' KB',show:()=>S.day>=2&&!F('unz')&&!F('reported'),go:unlockArc},
 {id:'read2',name:'read_me_second.txt',dir:'docs',ic:'txt',size:'1 KB',txt:'read2',dv:1,show:()=>F('unz')&&!F('reported')},
 {id:'before',name:'seating_before.png',dir:'docs',ic:'pic',size:'240 KB',pic:1,dv:1,show:()=>F('unz')&&!F('reported')},
 {id:'scan',name:'scan_0414.png',dir:'dl',ic:'pic',size:'1.1 MB',pic:1,dv:1,show:()=>has('scan')&&!F('reported')},
 {id:'agenda',name:'Copy of Copy of agenda.txt',dir:'bin',ic:'txt',size:'1 KB',txt:'agenda',show:()=>!F('reported')},
 {id:'read1',name:'readme_desk14.txt',dir:'bin',ic:'txt',size:'1 KB',txt:'read1',dv:1,show:()=>has('kitchen')&&!F('reported')},
 ...(S.docs||[]).map(d=>({id:d.id,name:d.name,dir:'docs',ic:d.pic?'pic':'txt',size:'2 KB',raw:d.text||'',go:()=>d.pic?openApp('pic',{key:'p:plan',id:'plan',name:d.name}):openApp('note',{key:'f:'+d.id,raw:d.text,name:d.name})})),
 {id:'groc',name:'groceries.txt',dir:'bin',ic:'txt',size:'1 KB',txt:'groc',show:()=>!has('kitchen')}
];
const allFiles=()=>S?FILES().filter(f=>!f.show||f.show()):[];
const binHas=()=>allFiles().some(f=>f.dir==='bin');
async function unlockArc(){const v=await dlg('minutes.arc is locked','This archive is protected with a password.\nHint left by owner: 5 letters. It’s in the minutes.',['Open','Cancel'],'Password');if(v==null)return;
 if(v.trim().toUpperCase()===WD(1)){flag('unz');snd.ok();emit('files');openApp('files',{dir:'docs'});toast('files','Archive opened','2 items were extracted to Documents',()=>openFile('read2'));if(WM)openFile('read2')}
 else{S.arcTry=(S.arcTry||0)+1;snd.err();await dlg('That password is incorrect',S.arcTry>1?'Hint left by owner: one meeting a day, Monday to Friday. The minute it starts is a letter. 1 is A, 2 is B.':'Check it and try again.');if(S.arcTry>1)unlockArc()}}

/* ---------- calendar ---------- */
const MEET=()=>{const m=S.day>=2&&!F('reported'),L=[...WD(1)].map(c=>c.charCodeAt(0)-64);return[
 [1,540,m?L[0]:0,'Floor huddle'],[2,600,m?L[1]:30,'Records standup'],[3,660,m?L[2]:0,'Accounts sync'],[4,780,m?L[3]:0,'Pace review'],[5,900,m?L[4]:30,S.day>=3?'Cake!':'Week close'],
 ...[1,2,3,4,5].map(d=>[d,720,0,'Lunch','g',60]),[1,840,0,'New starter orientation','o',60],[3,840,0,'Focus time','g',90],[5,960,0,'Fridge clean-out','g',30],...(S.day>=4&&!F('won')?[[5,1020,0,`Exit interview: ${esc(S.name)}`,'o',50]]:[])]};

/* ---------- OPnet content ---------- */
const QUIZ=[['An email arrives with an attachment you weren’t expecting. You should:',['Open it to see what it is','Report it','Forward it to a friend'],1],['Where do you store confidential records?',['In the records system only','In a personal notebook','On the desktop'],0],['You notice a coworker’s desk has been empty for several days. You should:',['Ask where they went','Leave a note','Continue with your queue'],2],['Both sides of a record match. You should:',['Close it','Flag it to be safe','Look up the name'],0],['How many people work on your floor?',['However many you can see','Whatever the directory says','It’s hard to say'],1]];
const CLAIMS=()=>[['Colm Reyes','Lunch with client, 2 people','$78.40','Receipt attached',1,'Under $45 per person.'],['Ivo Lund','Mileage, 120 miles','$84.00','Log attached',0,'120 miles at $0.67 is $80.40, not $84.00.'],['Beatrix Hahn','Hotel, 1 night','$164.00','Receipt attached',1,'Under $180 a night.'],['Stuart Pike','Dinner, 1 person: steak frites, glass of cabernet','$41.15','Receipt attached',0,'Alcohol isn’t covered.'],['Janelle Oduya','Desk lamp','$27.50','No receipt',0,'Receipts are required at $25 and over.'],[isGone('walter')?'':'Walter Imes','Gasket, 58 mm, coffee machine','$11.20','No receipt',1,'Under $25, so no receipt is needed.']];
const CARD=[['Marcy','Happy birthday Theo! Another year accounted for!'],['Walter Imes','Happy birthday kid. Quit leaning on the vending machine.'],['Lorna Keats','Many happy returns, dear. Lemon bars are on me.'],['Priya Raman','hbd!! please restart your computer, it’s been 94 days'],['Omar F.','have a good one man'],['D. Voss','Happy birthday. Save me a corner piece.']];

/* ---------- records ---------- */
const FN='Alma,Bruno,Celia,Desmond,Edith,Farid,Greta,Hollis,Ines,Jonah,Keiko,Lionel,Mavis,Nico,Opal,Percy,Rosalind,Silas,Tamsin,Uriel,Vera,Wendell,Xenia,Yannick,Zelda,Anton,Bettina,Cyrus,Dorothea,Emmett,Flora,Gideon,Hana,Isidore,June,Kasper'.split(','),LN='Abbot,Birch,Calloway,Drummond,Eskew,Farrow,Gant,Hollander,Ivers,Jessup,Kettering,Loomis,Marlow,Nettles,Orr,Pomeroy,Quill,Radcliffe,Selby,Thorne,Umber,Vance,Whitlock,Yardley,Zeller,Ashdown,Bellamy,Crane,Dunmore,Ellery,Finch,Garrick,Hobbs,Ingram,Joyce,Keene'.split(','),OC='Bus driver,Florist,School nurse,Piano tuner,Welder,Librarian,Surveyor,Line cook,Bookkeeper,Roofer,Dental hygienist,Mail carrier,Locksmith,Baker,Crossing guard,Tailor'.split(','),CT='Duluth MN,Yuma AZ,Salem OR,Macon GA,Erie PA,Laredo TX,Boise ID,Dover DE,Fargo ND,Tulsa OK,Bangor ME,Provo UT'.split(',');
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const BATCH={1:{n:6,bad:[1,4],key:'walter',at:3,last:'This morning, 3F kitchen'},2:{n:8,bad:[1,4,5],key:'lorna',at:6,last:'Today, by email'},3:{n:8,bad:[0,3],key:'priya',at:5,last:'Today, by chat'},4:{n:9,bad:[2,3,7],key:'theo',at:4,last:'Now, at 3-015'},5:{n:10,bad:[1,5],key:'you',at:6,last:'Now, reading this'}};
const LASTC={walter:'This morning, 3F kitchen',lorna:'Today, by email',priya:'Today, by chat',theo:'Now, at 3-015',you:'Now, reading this'};
const FIELDS=['Name','Occupation','Location','Opened','Reference','Last contact'];
function makeBatch(d){const B={...BATCH[d],key:keyFor(d),last:LASTC[keyFor(d)]},r=rng(d*7919+13+(RUN().n>1?RUN().seed%9973:0)),pick=a=>a[Math.floor(r()*a.length)],out=[];
 for(let i=0;i<B.n;i++){const no=5200+d*100+i*7+Math.floor(r()*6);if(i===B.at){if(B.key==='you'&&F('accepted'))continue;out.push({no,key:B.key,last:B.last,st:'open'});continue}
  const p=x=>String(x).padStart(2,'0');const a=[`${LN[(d*7+i*3)%36].toUpperCase()}, ${FN[(d*11+i*5)%36].toUpperCase()}`,pick(OC),pick(CT),`${p(1+Math.floor(r()*12))}/${p(1+Math.floor(r()*28))}/${1950+Math.floor(r()*52)}`,`R${1e5+Math.floor(r()*9e5)}`,`${pick(['Jun','Jul','Aug','Sep'])} 2026, ${pick(['by phone','by mail','in person'])}`],b=[...a];
  if(B.bad.includes(i)){const f=[3,4,0,2,1][(i+d)%5];if(f===3||f===4){const s=b[f],k=f===4?3:8,c=s[k],e=s[k+1];b[f]=c!==e?s.slice(0,k)+e+c+s.slice(k+2):s.slice(0,k)+((+c+3)%10)+s.slice(k+1)}else if(f===0){const s=b[0],k=s.indexOf(',')-2;b[0]=s.slice(0,k)+(s[k]==='E'?'A':'E')+s.slice(k+1)}else if(f===2)b[2]=CT[(CT.indexOf(b[2])+1)%12];else b[1]=OC[(OC.indexOf(b[1])+1)%16]}
  out.push({no,a,b,st:'open'})}return out}
const flip=n=>{const p=String(n).trim().split(/\s+/);return(p.length>1?p.slice(-1)[0]+', '+p.slice(0,-1).join(' '):p[0]||'').toUpperCase()};
function sides(r){if(!r.key)return[r.a,r.b];const s=STAFF.find(x=>x[0]===r.key),b=staffBase(s),n=staffRow(r.key),v=c=>String(cellVal('master',c+n)).trim();
 return[[flip(b[1]),b[2],'Desk '+b[3],b[5],b[0],r.last],[flip(v('B')),v('C'),'Desk '+v('D'),v('F'),v('A'),r.last]]}
const agree=r=>{const[a,b]=sides(r);return a.every((x,i)=>x===b[i])};
const NOTE417=()=>`They let you attach a note before you close a record. Nobody does. I found mine after.\n\nI did forty-one in a row that Friday without reading a name. Mine was twelfth. Nine tenths of a second.\n\nThe SOURCE side is only a spreadsheet. S:\\Shared\\Directory_Master. It was never locked, because nobody looks at it. If the two sides don't agree, a record can't be closed. Change one thing about them, a desk or a date. Save it. Then flag.\n\n3 of 4:  ${WD(2)}\n\n- D`;
/* everyone who has to be named in a recount */
const closedNames=()=>['dara',...Object.keys(S.closed).filter(k=>k!=='you')];
