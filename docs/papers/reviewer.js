(function(){
'use strict';
const root=document.getElementById('review-app');
const papers={aat:PAPER_AAT,acorn:PAPER_ACORN};
const KEY='ba-paper-review-20261205';
let progress={drafts:{},viewed:{},responses:{},checked:{},last:null};
try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved&&typeof saved==='object')progress={drafts:saved.drafts||{},viewed:saved.viewed||{},responses:saved.responses||{},checked:saved.checked||{},last:saved.last||null};}catch(_){}
const save=()=>{let ok=true;try{localStorage.setItem(KEY,JSON.stringify(progress));}catch(_){ok=false;}const error=document.getElementById('paper-save-warning');if(error){error.hidden=ok;}return ok;};
const esc=v=>String(v===undefined||v===null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
const totalParts=p=>p.tasks.reduce((n,t)=>n+t.questions.length,0);
const key=(pid,ref)=>pid+':'+ref;
const formFor=(pid,ref)=>PAPER_FORMS[pid]&&PAPER_FORMS[pid][ref];
const href=(pid,n,q)=>'#/'+pid+'/'+n+(q?'/'+q:'');
const idFor=(pid,ref)=>'q-'+pid+'-'+ref.replace(/[^a-z0-9]+/gi,'-');
const resumeIndex=(pid,n)=>{if(!progress.last||progress.last.paper!==pid||progress.last.task!==n)return 1;const t=papers[pid].tasks[n-1];const i=t.questions.findIndex(q=>key(pid,q.ref)===progress.last.ref);return i>=0?i+1:1;};
const attempted=(pid,ref)=>!!(progress.drafts[key(pid,ref)]||'').trim()||Object.values(progress.responses[key(pid,ref)]||{}).some(v=>v!==''&&(formFor(pid,ref)?.type!=='multiple'||v==='1'));
const counts=(pid,task)=>({answered:task.questions.filter(q=>attempted(pid,q.ref)).length,reviewed:task.questions.filter(q=>!!progress.viewed[key(pid,q.ref)]).length});
const back=()=>'<div class="paper-nav"><a class="other" href="#/">← Both paper reviews</a><a class="other" href="../index.html">Back to lessons</a></div>';
const issueParts=p=>p.tasks.flatMap(t=>t.questions.filter(q=>q.issue).map(q=>({ref:q.ref,issue:q.issue,task:t.n})));
const verifyLinks={"aat:2(c)(i)":["Companies Act 2006, section 414","https://www.legislation.gov.uk/ukpga/2006/46/section/414"],"acorn:2(d)":["GOV.UK: no partnership size maximum","https://www.gov.uk/guidance/technical-guidance-for-official-receivers/52-partnerships"],"acorn:3(e)":["NCSC: cloud data still needs backups","https://www.ncsc.gov.uk/collection/cloud/using-cloud-services-securely/using-saas-securely"],"acorn:1(a)":["GOV.UK: charity trading and tax","https://www.gov.uk/guidance/charities-and-trading"]};

const bulletPoints=text=>{
 const segments=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter('en',{granularity:'sentence'}).segment(String(text||'')),x=>x.segment):[String(text||'')];
 return '<ul class="quick-points">'+segments.flatMap(s=>s.split(/;\s+|\n+/)).map(s=>s.trim()).filter(Boolean).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>';
};
function answerState(pid,q){
 const k=key(pid,q.ref);
 if(progress.checked[k])return 'Checked';
 if(progress.viewed[k])return 'Model viewed';
 return attempted(pid,q.ref)?'In progress':'Not started';
}
function updateStatus(pid,q){
 const el=document.getElementById('answer-state');
 if(el)el.textContent=answerState(pid,q);
 const t=papers[pid].tasks.find(t=>t.questions.includes(q)),c=counts(pid,t);
 const count=document.getElementById('task-progress');
 if(count)count.textContent=c.answered+' of '+t.questions.length+' attempted · '+c.reviewed+' model answers opened';
 const jump=root.querySelector('.jump-button.current');
 if(jump){jump.classList.toggle('attempted',attempted(pid,q.ref));jump.classList.toggle('reviewed',!!progress.viewed[key(pid,q.ref)]);}
}

function start(){
const a=papers.aat,b=papers.acorn;
let h='<div class="banner exam-hero"><div class="eyebrow" style="color:#8fdfd2">EXAM PRACTICE</div><h1>Practise. Check. Improve.</h1><p>Pick a paper, answer one question, check the key points, move on.</p></div>';
h+='<div class="paper-options">';
for(const p of [a,b]){
const seen=p.tasks.flatMap(t=>t.questions).filter(q=>progress.viewed[key(p.id,q.ref)]).length;
h+='<section class="paper-card"><div class="eyebrow">'+(p.id==='aat'?'OFFICIAL AAT SAMPLE':'INDEPENDENT MOCK')+'</div><h2>'+esc(p.title)+'</h2><p>'+esc(p.version)+'</p><p><strong>7 tasks · 100 marks · '+totalParts(p)+' assessed parts</strong></p><p class="small">'+seen+'/'+totalParts(p)+' model answers viewed</p><a class="btn" href="'+href(p.id,progress.last&&progress.last.paper===p.id?progress.last.task:1,progress.last&&progress.last.paper===p.id?resumeIndex(p.id,progress.last.task):1)+'">'+(progress.last&&progress.last.paper===p.id?'Continue where you left off →':'Review this paper →')+'</a></section>';
}
h+='</div><details class="reference-details"><summary>About these answers and marking notes</summary><p>The official sample includes AAT answers and marking guidance. The mock has its publisher’s own solutions. Our short examiner-style notes explain the supplied marking points; they are not official examiner comments. Where a key appears outdated or inconsistent, the warning remains visible on that question.</p></details>';
h+='<details class="reference-details warning-detail"><summary>Important answer-key cautions</summary><p>Some printed answers are outdated or questionable. The relevant question displays a clear caution.</p><ul>';
const picks=[['aat','2(c)(i)','Company accounts: AAT key vs statutory board approval'],['aat','7(c)(iv)','Real-time data: good timeliness is not proof of good quality'],['acorn','2(d)','The 20-partner statutory limit was abolished'],['acorn','3(e)','Cloud storage does not eliminate the need for backups']];
for(const [pid,ref,label] of picks){const paper=papers[pid],t=paper.tasks.find(x=>x.questions.some(q=>q.ref===ref)),qnum=t.questions.findIndex(q=>q.ref===ref)+1;h+='<li><a href="'+href(pid,t.n,qnum)+'">'+esc(label)+'</a></li>';}
h+='</ul></details>';
return h;
}
function outline(pid){
const p=papers[pid];let h=back()+'<div class="paper-intro"><div class="eyebrow">'+(pid==='aat'?'OFFICIAL SAMPLE':'MOCK EXAM ONE')+'</div><h1>'+esc(p.title)+'</h1><p><strong>'+p.marks+' marks · 7 tasks · '+totalParts(p)+' assessed parts</strong></p><p>Choose a task. Each question has one answer area and a concise marking guide.</p></div><details class="reference-details"><summary>About this paper</summary><p>'+esc(p.description)+'</p><p>'+esc(p.status)+'</p></details>';
h+='<h2>Choose a task</h2><div class="tasklist">';
p.tasks.forEach(t=>{const c=counts(pid,t);h+='<a class="task-link" href="'+href(pid,t.n,resumeIndex(pid,t.n))+'"><span class="number">'+t.n+'</span><span class="name">'+esc(t.title)+'<small class="task-saved">'+c.answered+' attempted · '+c.reviewed+' model answers viewed</small></span><span class="points">'+t.marks+' marks · '+t.questions.length+' parts →</span></a>';});
h+='</div>';
if(p.pdf)h+='<p><a href="'+esc(p.pdf)+'" target="_blank" rel="noopener noreferrer">Open the original AAT paper and mark scheme ↗</a></p>';
else h+='<p class="small">For the original Acorn question wording and marked solution tables, use the PDF supplied with this chat; it has not been republished here.</p>';
return h;
}

// Keep context in the prompt and let the controls display the claims and choices.
const shorterPrompts={
 'aat:1(a)':'Business ownership and legal identity',
 'aat:1(b)(ii)':'Management structures and decision-making',
 'aat:1(c)(ii)':'At HTR private school, who is most directly affected by which teaching facilities are upgraded?',
 'aat:1(c)(iv)':'Which is a duty of the board of directors?',
 'aat:1(d)(iii)':'What are the benefits of principles-based ethics?',
 'aat:1(e)(i)':'Match each risk to its safeguard.',
 'aat:1(e)(ii)':'When may confidential client data be disclosed without express consent?',
 'aat:2(b)':'Match each technology to its use.',
 'aat:2(c)(i)':'Responsibilities for company accounts',
 'aat:3(a)(i)':'Which are features of cloud accounting?',
 'aat:3(e)':'Which are UK GDPR principles?',
 'aat:3(g)':'Characteristics of services',
 'aat:3(h)':'Sources of finance',
 'aat:5(b)(ii)':'Types of sustainability',
 'aat:7(c)(ii)':'Match each use of Zedsa’s loyalty data to a big-data V.',
 'aat:7(c)(iv)':'Quality of loyalty data',
 'aat:7(d)':'Which information does Finance get from HR?',
 'acorn:1(a)':'Characteristics of charities',
 'acorn:1(b)':'Shareholders and company obligations',
 'acorn:1(d)':'Which manager should handle each query?',
 'acorn:1(e)':'Professional ethics principles',
 'acorn:1(f)':'Use the publisher’s convention for internal and external stakeholders.',
 'acorn:2(c)':'Characteristics of public organisations',
 'acorn:2(d)':'What was the historical statutory size limit for a general partnership?',
 'acorn:2(e)':'Types of cyberattack',
 'acorn:3(a)':'What are the effects of a wide span of control?',
 'acorn:3(b)':'Types of organisational structure',
 'acorn:3(c)':'Which controls enforce GDPR storage limitation?',
 'acorn:3(e)':'Which cloud-accounting claims does the mock accept?',
 'acorn:3(g)':'Accounting technology',
 'acorn:5(a)':'For the beef market, predict price and quantity. Assume other factors stay constant.',
 'acorn:6(b)':'Which information characteristics would a fully digital sales and accounts system improve most?',
 'acorn:7(a)':'Choose a TARA response for each risk facing sports-car manufacturer HH.',
 'acorn:7(b)':'Big-data characteristics in a self-driving car',
 'acorn:7(c)':'Which are longer-term strategic threats to HH?',
 'acorn:7(d)':'Risk and uncertainty'
};
// Surface marking rules only where a missing link or allocation can cost marks.
const essentialMarking={
 'aat:2(a)(ii)':['Up to 2 marks per threat: one for the action and one for explaining how it helps.'],
 'aat:4(b)':['Up to 3 marks for the process, 2 for offences and 2 for layering, capped at 6 overall.'],
 'aat:6(a)':['For 8–10 marks, compare rising and falling trends and link the table and charts.','Support the forecast with figures and qualify it.'],
 'acorn:2(a)(ii)':['Each threat and its matching mitigation earn one mark apiece.'],
 'acorn:6(a)(iv)':['Each matched risk and control can earn 2 marks.']
};
function answerControls(pid,q){
 const f=formFor(pid,q.ref),k=key(pid,q.ref),r=progress.responses[k]||{},qid=idFor(pid,q.ref);
 if(!f)return '';
 const input=(part,value,type,labelledBy)=>'<input type="'+type+'" data-structured-key="'+esc(k)+'" data-part="'+part+'" name="input-'+esc(qid)+'-'+part+'" value="'+esc(value)+'"'+(labelledBy?' aria-labelledby="'+esc(labelledBy)+'"':'')+(r[String(part)]===String(value)?' checked':'')+'>';
 const choice=(part,value,label,type)=>'<label class="answer-tile">'+input(part,value,type)+'<span>'+esc(label)+'</span></label>';
 let h='<div class="structured-exam" data-form-for="'+esc(k)+'">';
 if(f.type==='truefalse'){
    const trueId=qid+'-true',falseId=qid+'-false';
    h+='<table class="tf-table"><caption>Select True or False for each statement.</caption><thead><tr><th scope="col">Statement</th><th scope="col" id="'+esc(trueId)+'">True</th><th scope="col" id="'+esc(falseId)+'">False</th></tr></thead><tbody>';
    f.rows.forEach((row,i)=>{
      const rowId=qid+'-statement-'+i;
      h+='<tr><th scope="row" id="'+esc(rowId)+'">'+esc(row.label)+'</th><td><label class="tf-choice">'+input(i,'True','radio',rowId+' '+trueId)+'</label></td><td><label class="tf-choice">'+input(i,'False','radio',rowId+' '+falseId)+'</label></td></tr>';
    });
    h+='</tbody></table>';
 }else if(f.type==='single'){
    h+='<fieldset class="format-row"><legend>Choose ONE answer</legend><div class="selection-options">';
    f.options.forEach((o,i)=>{h+=choice(0,String(i),o,'radio');});h+='</div></fieldset>';
 }else if(f.type==='multiple'){
    h+='<fieldset class="format-row"><legend>Choose '+f.answers.length+' '+(f.answers.length===1?'answer':'answers')+'</legend><div class="selection-options">';
    f.options.forEach((o,i)=>{h+=choice(i,'1',o,'checkbox');});h+='</div></fieldset>';
 }else if(f.type==='match'){
    h+='<p class="control-instruction">Choose a matching answer for each row.</p>';
    f.rows.forEach((row,i)=>{
     h+='<label class="match-row"><span>'+esc(row.label)+'</span><select data-structured-key="'+esc(k)+'" data-part="'+i+'"><option value="">Choose an answer</option>';
     f.choices.forEach(o=>{h+='<option value="'+esc(o)+'"'+(r[String(i)]===o?' selected':'')+'>'+esc(o)+'</option>';});h+='</select></label>';
    });
 }
 h+='<div class="check-controls"><button type="button" class="btn" data-check-paper="'+esc(pid)+'" data-check-ref="'+esc(q.ref)+'">Check answers</button><p class="saved">Selections save automatically. Scoring compares with the published paper key, not live-exam marking.</p></div>';
 h+='<div class="check-result" role="status" id="check-'+esc(qid)+'">'+(progress.checked[k]?answerFeedback(pid,q):'')+'</div></div>';
 return h;
}
function formScore(f,values){
 let correct=0,total=0,complete=true,answers=[];
 if(f.type==='truefalse'||f.type==='match'){
   total=f.rows.length;
   f.rows.forEach((row,i)=>{
     const v=values[String(i)]||'';
     if(!v)complete=false;
     if(v===row.answer)correct++;
     answers.push({expected:row.answer,actual:v});
   });
 }else if(f.type==='single'){
   total=1;
   let v=values['0']||'';
   if(!v)complete=false;
   if((f.accept||[f.answer]).includes(Number(v)))correct=1;
   answers.push({expected:(f.accept||[f.answer]).map(i=>f.options[i]).join(' OR '),actual:v?f.options[Number(v)]:''});
 }else if(f.type==='multiple'){
   total=f.answers.length;
   let selected=f.options.map((_,i)=>i).filter(i=>values[String(i)]==='1');
   if(selected.length!==total)complete=false;
   correct=selected.filter(i=>f.answers.includes(i)).length;
   answers.push({expected:f.answers.map(i=>f.options[i]).join(' · '),actual:selected.map(i=>f.options[i]).join(' · ')});
 }
 return {correct,total,complete,answers};
}
function answerFeedback(pid,q){
 const f=formFor(pid,q.ref),k=key(pid,q.ref),score=formScore(f,progress.responses[k]||{});
 if(!score.complete)return '<p class="check-incomplete">Complete all '+(f.type==='multiple'?score.total+' selections':'questions')+' before checking your response.</p>';
 let h='<div class="marked-answer"><strong>'+score.correct+' of '+score.total+' answer choices match the published key</strong>';
 if(q.issue)h+='<p class="check-warning">This paper has a flagged answer-key issue. The score reflects its printed key, not a recommendation to memorise an outdated rule.</p>';
 if(score.correct!==score.total){
 h+='<ul class="check-detail">';
 score.answers.forEach((a,i)=>{
   if(a.actual===a.expected)return;
   const row=f.type==='truefalse'||f.type==='match';
   h+='<li><span>'+(row?'Row '+(i+1)+' · ':'')+'Published answer: '+esc(a.expected)+'</span></li>';
 });
 h+='</ul>';
 }
 h+='</div>';return h;
}

function question(pid,t,q,i){
  const k=key(pid,q.ref),draft=progress.drafts[k]||'',source=papers[pid],qid=idFor(pid,q.ref),hasForm=!!formFor(pid,q.ref);
  let h='<section class="question exam-single" id="'+esc(qid)+'" data-question="'+esc(k)+'">';
  h+='<div class="single-question-heading"><div class="question-info"><span class="qref">'+esc(q.ref)+'</span><span>'+q.marks+' '+(q.marks===1?'mark':'marks')+'</span><span class="answer-state" id="answer-state" role="status">'+esc(answerState(pid,q))+'</span></div><h2>'+esc(shorterPrompts[k]||q.focus)+'</h2></div>';
  h+='<div class="question-body">';
  if(q.issue){const link=verifyLinks[k];h+='<div class="source-warning"><strong>Answer-key caution</strong><p>'+esc(q.issue)+'</p>'+(link?'<p style="margin-top:8px"><a href="'+esc(link[1])+'" target="_blank" rel="noopener noreferrer">'+esc(link[0])+' ↗</a></p>':'')+'</div>';}
  h+='<div class="work-grid"><div class="response-pane">';
  if(hasForm)h+=answerControls(pid,q);
  else h+='<label class="answer-label" for="draft-'+esc(k)+'">Your answer</label><textarea id="draft-'+esc(k)+'" data-draft="'+esc(k)+'" rows="5" spellcheck="true" placeholder="Use the scenario facts, explain the issue and support your conclusion.">'+esc(draft)+'</textarea><p class="saved">Saved as you type · Compare with the model when ready</p>';
  h+='</div><div class="model-pane"><details class="reveal" data-reveal="'+esc(k)+'"'+(progress.viewed[k]?' open':'')+'><summary>Compare answer &amp; examiner guidance</summary><div class="answer">';
  h+='<h3>Model answer</h3>'+bulletPoints(q.model);
  if(essentialMarking[k])h+='<strong>Key points</strong><ul class="marking-notes">'+essentialMarking[k].map(note=>'<li>'+esc(note)+'</li>').join('')+'</ul>';
  h+='<h3 class="examiner-heading">Examiner guidance</h3>'+bulletPoints(q.examiner);
  h+='</div></details>';
  h+='</div></div>';
  h+='<div class="question-foot"><div class="qsource">';
  if(source.pdf){h+='<a href="'+esc(source.pdf)+'#page='+q.page+'" target="_blank" rel="noopener noreferrer">Original question ↗</a>'+(q.dataPage?'<a href="'+esc(source.pdf)+'#page='+q.dataPage+'" target="_blank" rel="noopener noreferrer">Source data ↗</a>':'')+'<a href="'+esc(source.pdf)+'#page='+q.scheme+'" target="_blank" rel="noopener noreferrer">Published key ↗</a>';}
  else h+='<span>Acorn mock · Question p. '+q.page+' · Solution p. '+q.scheme+'</span>';
  h+='</div>';
  if(q.lesson)h+='<a class="lesson-link" href="../index.html#/topic/'+esc(q.lesson)+'/0">Review topic '+esc(q.lesson)+' →</a>';
  h+='</div></div></section>';return h;
}
function showTask(pid,n,index=1){
  const p=papers[pid],t=p.tasks.find(t=>t.n===n);
  if(!t)return outline(pid);
  const i=Math.min(t.questions.length,Math.max(1,Number(index)||1)),q=t.questions[i-1],c=counts(pid,t);
  let h='<div class="exam-workspace">';
  h+='<div class="workspace-breadcrumb"><a href="#/">Papers</a><span>/</span><a href="#/'+pid+'">'+(pid==='aat'?'Official sample':'Acorn mock')+'</a><span>/</span><strong>Task '+n+'</strong></div>';
  h+='<div class="workspace-context"><div><div class="eyebrow">TASK '+n+' OF 7 · '+t.marks+' MARKS</div><h1>'+esc(t.title)+'</h1><p id="task-progress">'+c.answered+' of '+t.questions.length+' attempted · '+c.reviewed+' model answers opened</p></div><div class="question-fraction">'+i+' <small>/ '+t.questions.length+'</small></div></div>';
  h+='<label class="task-picker">Jump to task<select data-task-picker aria-label="Choose a task">'+p.tasks.map(task=>'<option value="'+href(pid,task.n,resumeIndex(pid,task.n))+'"'+(task.n===n?' selected':'')+'>Task '+task.n+' · '+esc(task.title)+'</option>').join('')+'</select></label>';
  h+='<div class="question-track" role="progressbar" aria-label="Question position" aria-valuemin="1" aria-valuemax="'+t.questions.length+'" aria-valuenow="'+i+'"><span style="width:'+(i/t.questions.length*100)+'%"></span></div>';
  h+='<nav class="jumpnav" aria-label="Jump between questions"><div class="jump-list">';
  t.questions.forEach((item,j)=>{const attemptedNow=attempted(pid,item.ref),viewed=!!progress.viewed[key(pid,item.ref)];
   h+='<a class="jump-button'+(attemptedNow?' attempted':'')+(viewed?' reviewed':'')+(j+1===i?' current':'')+'" href="'+href(pid,n,j+1)+'" aria-label="Question '+esc(item.ref)+(attemptedNow?', attempted':'')+'"'+(j+1===i?' aria-current="step"':'')+'>'+esc(item.ref)+'</a>';
  });h+='</div></nav>';
  h+=question(pid,t,q,i-1);
  const prev=i>1?href(pid,n,i-1):(n>1?href(pid,n-1,p.tasks[n-2].questions.length):'#/'+pid);
  const next=i<t.questions.length?href(pid,n,i+1):(n<7?href(pid,n+1,1):'#/'+pid);
  const nextLabel=i<t.questions.length?'Next question →':n<7?'Next task →':'Paper overview ✓';
  h+='<nav class="task-controls" aria-label="Question navigation"><a class="btn secondary" href="'+prev+'">← Previous</a><a class="btn" href="'+next+'">'+nextLabel+'</a></nav>';
  h+='</div>';return h;
}
function render(){
  const hash=location.hash||'#/';const m=hash.match(/^#\/(aat|acorn)(?:\/([1-7])(?:\/(\d+))?)?$/);
  let h;
  if(!m)h=start();
  else if(!m[2])h=outline(m[1]);
  else {
    const n=Number(m[2]),t=papers[m[1]].tasks[n-1],idx=Math.min(t.questions.length,Math.max(1,Number(m[3])||1));
    const ref=key(m[1],t.questions[idx-1].ref);
    if(!progress.last||progress.last.paper!==m[1]||progress.last.task!==n||progress.last.ref!==ref){
      progress.last={paper:m[1],task:n,ref};save();
    }
    h=showTask(m[1],n,idx);
  }
  root.innerHTML=h;
  const p=m?papers[m[1]]:null;
  document.title=(p?p.title+' · ':'')+'AAT Exam Paper Reviews';
}
root.addEventListener('click',e=>{
const check=e.target.closest('[data-check-paper]');
if(check&&root.contains(check)){
 const pid=check.dataset.checkPaper,ref=check.dataset.checkRef;
 const q=papers[pid]&&papers[pid].tasks.flatMap(t=>t.questions).find(q=>q.ref===ref);
 if(!q)return;
 const k=key(pid,ref),form=formFor(pid,ref),score=formScore(form,progress.responses[k]||{});
 const output=document.getElementById('check-'+idFor(pid,ref));
 if(score.complete){
 progress.checked[k]=Date.now();progress.viewed[k]=Date.now();save();
 const model=root.querySelector('details[data-reveal]');if(model)model.open=true;
}
 if(output)output.innerHTML=answerFeedback(pid,q);
 updateStatus(pid,q);
 return;
}
// Question links use normal hash navigation so Back works on phones and laptops.
});
root.addEventListener('change',e=>{
const el=e.target;
if(el.matches('[data-task-picker]')){location.hash=el.value;return;}
if(!el.matches('[data-structured-key]'))return;
const k=el.dataset.structuredKey,part=el.dataset.part;
if(!progress.responses[k])progress.responses[k]={};
progress.responses[k][part]=el.type==='checkbox'?(el.checked?'1':'0'):el.value;
delete progress.checked[k];save();
const result=el.closest('.structured-exam')?.querySelector('.check-result');
if(result)result.innerHTML='';
const pid=k.split(':')[0],q=papers[pid].tasks.flatMap(t=>t.questions).find(q=>key(pid,q.ref)===k);if(q)updateStatus(pid,q);
});
root.addEventListener('input',e=>{
const v=e.target;if(!v.matches('textarea[data-draft]'))return;
progress.drafts[v.dataset.draft]=v.value;save();
const k=v.dataset.draft,pid=k.split(':')[0],q=papers[pid].tasks.flatMap(t=>t.questions).find(q=>key(pid,q.ref)===k);if(q)updateStatus(pid,q);
});
root.addEventListener('toggle',e=>{
const d=e.target;if(!d||!d.open||!d.matches)return;
if(d.matches('details[data-reveal]')){progress.viewed[d.dataset.reveal]=Date.now();save();const k=d.dataset.reveal,pid=k.split(':')[0],q=papers[pid].tasks.flatMap(t=>t.questions).find(q=>key(pid,q.ref)===k);if(q)updateStatus(pid,q);}

},true);
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);});
render();
window.__PAPER_REVIEW_TEST__={papers,progress,render,totalParts,showTask,outline,question,attempted,formScore,answerState};
})();
