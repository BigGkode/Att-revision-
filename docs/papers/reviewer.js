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
const href=(pid,n)=>'#/'+pid+'/'+n;
const idFor=(pid,ref)=>'q-'+pid+'-'+ref.replace(/[^a-z0-9]+/gi,'-');
const attempted=(pid,ref)=>!!(progress.drafts[key(pid,ref)]||'').trim()||Object.values(progress.responses[key(pid,ref)]||{}).some(v=>v!==''&&v!=='0');
const counts=(pid,task)=>({answered:task.questions.filter(q=>attempted(pid,q.ref)).length,reviewed:task.questions.filter(q=>!!progress.viewed[key(pid,q.ref)]).length});
const back=()=>'<div class="paper-nav"><a class="other" href="#/">← Both paper reviews</a><a class="other" href="../index.html">Back to lessons</a></div>';
const issueParts=p=>p.tasks.flatMap(t=>t.questions.filter(q=>q.issue).map(q=>({ref:q.ref,issue:q.issue,task:t.n})));
const verifyLinks={"aat:2(c)(i)":["Companies Act 2006, section 414","https://www.legislation.gov.uk/ukpga/2006/46/section/414"],"acorn:2(d)":["GOV.UK: no partnership size maximum","https://www.gov.uk/guidance/technical-guidance-for-official-receivers/52-partnerships"],"acorn:3(e)":["NCSC: cloud data still needs backups","https://www.ncsc.gov.uk/collection/cloud/using-cloud-services-securely/using-saas-securely"],"acorn:1(a)":["GOV.UK: charity trading and tax","https://www.gov.uk/guidance/charities-and-trading"]};
function start(){
const a=papers.aat,b=papers.acorn;
let h='<div class="banner"><div class="eyebrow" style="color:#8fdfd2">EXAM PAPER REVIEW</div><h1>Two papers. Every assessed part.</h1><p>See the source question reference, a worked model response and what earns marks. The examiner-style notes explain why answers succeed and where candidates lose marks.</p></div>';
h+='<div class="paper-options">';
for(const p of [a,b]){
const seen=p.tasks.flatMap(t=>t.questions).filter(q=>progress.viewed[key(p.id,q.ref)]).length;
h+='<section class="paper-card"><div class="eyebrow">'+(p.id==='aat'?'OFFICIAL AAT SAMPLE':'INDEPENDENT MOCK')+'</div><h2>'+esc(p.title)+'</h2><p>'+esc(p.version)+'</p><p><strong>7 tasks · 100 marks · '+totalParts(p)+' assessed parts</strong></p><p class="small">'+seen+'/'+totalParts(p)+' model answers viewed on this device. Viewing is not an exam-readiness grade.</p><a class="btn" href="'+href(p.id,progress.last&&progress.last.paper===p.id?progress.last.task:1)+'">'+(progress.last&&progress.last.paper===p.id?'Continue where you left off →':'Review this paper →')+'</a></section>';
}
h+='</div><section class="source-note"><strong>About the marking notes</strong><p>The official sample includes AAT model answers and a mark scheme. The mock includes its publisher’s solutions. Our plain-English examiner-style notes are independently written explanations; they are not extra notes issued by AAT examiners. We have flagged contradictions rather than changing published keys without saying so.</p></section>';
h+='<div class="flag-section"><h2>Important source-answer cautions</h2><p>Both papers contain historical or questionable answer wording. These are highlighted beside the relevant question and summarised here so they are not taught as reliable current rules.</p><ul>';
const picks=[['aat','2(c)(i)','Company accounts: AAT key vs statutory board approval'],['aat','7(c)(iv)','Real-time data: good timeliness is not proof of good quality'],['acorn','2(d)','The 20-partner statutory limit was abolished'],['acorn','3(e)','Cloud storage does not eliminate the need for backups']];
for(const [pid,ref,label] of picks){const paper=papers[pid],t=paper.tasks.find(x=>x.questions.some(q=>q.ref===ref));h+='<li><a href="'+href(pid,t.n)+'">'+esc(label)+'</a></li>';}
h+='</ul></div>';
return h;
}
function outline(pid){
const p=papers[pid];let h=back()+'<div class="paper-intro"><div class="eyebrow">'+(pid==='aat'?'OFFICIAL SAMPLE':'MOCK EXAM ONE')+'</div><h1>'+esc(p.title)+'</h1><p>'+esc(p.description)+'</p><p><strong>'+p.marks+' marks · 7 tasks · '+totalParts(p)+' assessed parts</strong></p></div><div class="source-note"><strong>Source distinction:</strong> '+esc(p.status)+'</div>';
h+='<h2>Choose a task</h2><div class="tasklist">';
p.tasks.forEach(t=>{const c=counts(pid,t);h+='<a class="task-link" href="'+href(pid,t.n)+'"><span class="number">'+t.n+'</span><span class="name">'+esc(t.title)+'<small class="task-saved">'+c.answered+' attempted · '+c.reviewed+' model answers viewed</small></span><span class="points">'+t.marks+' marks · '+t.questions.length+' parts →</span></a>';});
h+='</div>';
if(p.pdf)h+='<p><a href="'+esc(p.pdf)+'" target="_blank" rel="noopener noreferrer">Open the original AAT paper and mark scheme ↗</a></p>';
else h+='<p class="small">For the original Acorn question wording and marked solution tables, use the PDF supplied with this chat; it has not been republished here.</p>';
return h;
}

function markingPoints(notes){return notes.split(/(?<=[.!?])\s+(?=[A-Z(])/g).filter(Boolean).map(note=>'<li>'+esc(note)+'</li>').join('');}
function answerControls(pid,q){
 const f=formFor(pid,q.ref),k=key(pid,q.ref),r=progress.responses[k]||{},qid=idFor(pid,q.ref);
 if(!f)return '';
 const choice=(part,value,label,type)=>'<label class="answer-tile"><input type="'+type+'" data-structured-key="'+esc(k)+'" data-part="'+part+'" name="input-'+esc(qid)+'-'+part+'" value="'+esc(value)+'"'+(r[String(part)]===String(value)?' checked':'')+'><span>'+esc(label)+'</span></label>';
 let h='<div class="structured-exam" data-form-for="'+esc(k)+'"><div class="answer-label">Answer in the same format as the paper</div>';
 if(f.type==='truefalse'){
    h+='<p class="control-instruction">Select True or False for every statement.</p>';
    f.rows.forEach((row,i)=>{h+='<fieldset class="format-row"><legend>'+esc(row.label)+'</legend><div class="tf-options">'+choice(i,'True','True','radio')+choice(i,'False','False','radio')+'</div></fieldset>';});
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
     answers.push({label:row.label,expected:row.answer,actual:v});
   });
 }else if(f.type==='single'){
   total=1;
   let v=values['0']||'';
   if(!v)complete=false;
   if((f.accept||[f.answer]).includes(Number(v)))correct=1;
   answers.push({label:'Your choice',expected:(f.accept||[f.answer]).map(i=>f.options[i]).join(' OR '),actual:v?f.options[Number(v)]:''});
 }else if(f.type==='multiple'){
   total=f.answers.length;
   let selected=f.options.map((_,i)=>i).filter(i=>values[String(i)]==='1');
   if(selected.length!==total)complete=false;
   correct=selected.filter(i=>f.answers.includes(i)).length;
   answers.push({label:'Correct selections',expected:f.answers.map(i=>f.options[i]).join(' · '),actual:selected.map(i=>f.options[i]).join(' · ')});
 }
 return {correct,total,complete,answers};
}
function answerFeedback(pid,q){
 const f=formFor(pid,q.ref),k=key(pid,q.ref),score=formScore(f,progress.responses[k]||{});
 if(!score.complete)return '<p class="check-incomplete">Complete all '+(f.type==='multiple'?score.total+' selections':'questions')+' before checking your response.</p>';
 let h='<div class="marked-answer"><strong>'+score.correct+' of '+score.total+' answer choices match the published key</strong>';
 if(q.issue)h+='<p class="check-warning">This paper has a flagged answer-key issue. The score reflects its printed key, not a recommendation to memorise an outdated rule.</p>';
 if(score.correct===score.total)h+='<p>Correct selections. Open the model answer for the full explanation.</p>';
 else{
 h+='<p>Compare your answer with the key. Then read the model explanation to understand why.</p><ul class="check-detail">';
 score.answers.forEach(a=>h+='<li><b>'+esc(a.label)+'</b><span>Published answer: '+esc(a.expected)+'</span></li>');
 h+='</ul>';
 }
 h+='</div>';return h;
}
function question(pid,t,q,i){
const k=key(pid,q.ref),draft=progress.drafts[k]||'',source=papers[pid],qid=idFor(pid,q.ref);
let h='<details class="question" id="'+esc(qid)+'" data-question="'+esc(k)+'"'+(i===0?' open':'')+'><summary><span class="qref">'+esc(q.ref)+'</span><span class="qsummary"><strong>'+esc(q.focus)+'</strong><small>'+q.marks+' '+(q.marks===1?'mark':'marks')+' · Paper p. '+q.page+' · Solution p. '+q.scheme+'</small></span><span class="chev" aria-hidden="true">›</span></summary><div class="question-body">';
if(q.issue){const link=verifyLinks[k];h+='<div class="source-warning"><strong>Source-answer caution</strong><p>'+esc(q.issue)+'</p>'+(link?'<p style="margin-top:8px"><a href="'+esc(link[1])+'" target="_blank" rel="noopener noreferrer">'+esc(link[0])+' ↗</a></p>':'')+'</div>';}
h+='<div class="work-grid"><div class="response-pane"><p class="question-focus"><strong>Your turn:</strong> read the brief above and try an answer. This is a paraphrase of the paper question.</p>';
if(formFor(pid,q.ref))h+=answerControls(pid,q);
else h+='<label class="answer-label" for="draft-'+esc(k)+'">Write your answer</label><textarea id="draft-'+esc(k)+'" data-draft="'+esc(k)+'" rows="5" spellcheck="true" placeholder="Write what you think. Your work is saved as you type.">'+esc(draft)+'</textarea><p class="saved">Saved on this device as you type · Self-marking only</p>';
if(q.lesson)h+='<a class="lesson-link" href="../index.html#/topic/'+esc(q.lesson)+'/0">Need help? Learn topic '+esc(q.lesson)+' →</a>';
h+='</div><div class="model-pane"><details class="reveal" data-reveal="'+esc(k)+'"><summary>Show model answer and marking notes</summary><div class="answer"><strong>Model answer / published-key response</strong><p>'+esc(q.model)+'</p><hr><strong>How marks are earned · our examiner-style notes</strong><ul class="marking-notes">'+markingPoints(q.examiner)+'</ul></div></details><p class="reveal-help">Try the question first, then compare. The model stays hidden until you open it.</p></div></div>';
h+='<p class="qsource">';
if(source.pdf){h+='<a href="'+esc(source.pdf)+'#page='+q.page+'" target="_blank" rel="noopener noreferrer">Original question p. '+q.page+' ↗</a>'+(q.dataPage?'<a href="'+esc(source.pdf)+'#page='+q.dataPage+'" target="_blank" rel="noopener noreferrer">Source data p. '+q.dataPage+' ↗</a>':'')+'<a href="'+esc(source.pdf)+'#page='+q.scheme+'" target="_blank" rel="noopener noreferrer">AAT marking scheme p. '+q.scheme+' ↗</a>';}
else h+='Acorn mock (uploaded): question p. '+q.page+(q.dataPage?' · data p. '+q.dataPage:'')+' · publisher solution p. '+q.scheme;
h+='</p></div></details>';return h;
}
function showTask(pid,n){
const p=papers[pid],t=p.tasks.find(t=>t.n===n);
if(!t)return outline(pid);
const c=counts(pid,t);
let h=back()+'<div class="task-head"><div class="eyebrow">'+(pid==='aat'?'AAT SAMPLE':'ACORN MOCK')+' · TASK '+n+' OF 7</div><h1>'+esc(t.title)+'</h1><p>'+t.questions.length+' assessed parts · '+t.marks+' marks · '+c.answered+' attempted · '+c.reviewed+' reviewed</p></div><div class="step-indicators" aria-label="Choose task">';
p.tasks.forEach(x=>h+='<a href="'+href(pid,x.n)+'" aria-label="Task '+x.n+'" title="Task '+x.n+'"'+(x.n===n?' class="now"':'')+'></a>');h+='</div>';
h+='<nav class="jumpnav" aria-label="Jump to a question"><span>Questions</span><div class="jump-list">';
for(const q of t.questions){const k=key(pid,q.ref),attempted=!!(progress.drafts[k]||'').trim()||Object.values(progress.responses[k]||{}).some(v=>v!==''&&v!=='0'),viewed=!!progress.viewed[k];h+='<button type="button" class="jump-button'+(attempted?' attempted':'')+(viewed?' reviewed':'')+'" data-jump-id="'+esc(idFor(pid,q.ref))+'" aria-label="Go to question '+esc(q.ref)+(attempted?', answered':'')+'">'+esc(q.ref)+(attempted?' ✓':'')+'</button>';}
h+='</div></nav>';
h+='<p class="small" style="margin:17px 0">All references match the supplied paper. Each model follows its published key where possible; suspected inconsistencies are highlighted.</p>';
for(let i=0;i<t.questions.length;i++)h+=question(pid,t,t.questions[i],i);
h+='<div class="task-controls">'+(n>1?'<a class="btn secondary" href="'+href(pid,n-1)+'">← Previous task</a>':'<a class="btn secondary" href="#/'+pid+'">← Task list</a>')+(n<7?'<a class="btn" href="'+href(pid,n+1)+'">Next task →</a>':'<a class="btn" href="#/'+pid+'">Paper overview ✓</a>')+'</div>';
return h;
}
function render(){
const hash=location.hash||'#/';const m=hash.match(/^#\/(aat|acorn)(?:\/([1-7]))?$/);
let h;
if(!m)h=start();else if(!m[2])h=outline(m[1]);else {const n=Number(m[2]);if(!progress.last||progress.last.paper!==m[1]||progress.last.task!==n){progress.last={paper:m[1],task:n,ref:null};save();}h=showTask(m[1],n);}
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
 if(score.complete){progress.checked[k]=Date.now();save();}
 if(output)output.innerHTML=answerFeedback(pid,q);
 return;
}
const jump=e.target.closest('[data-jump-id]');if(!jump||!root.contains(jump))return;
const target=document.getElementById(jump.dataset.jumpId);
if(!target)return;target.open=true;
target.scrollIntoView({behavior:'auto',block:'start'});
const heading=target.querySelector('summary');if(heading&&heading.focus)heading.focus({preventScroll:true});
});
root.addEventListener('change',e=>{
const el=e.target;if(!el.matches('[data-structured-key]'))return;
const k=el.dataset.structuredKey,part=el.dataset.part;
if(!progress.responses[k])progress.responses[k]={};
progress.responses[k][part]=el.type==='checkbox'?(el.checked?'1':'0'):el.value;
delete progress.checked[k];save();
const result=el.closest('.structured-exam')?.querySelector('.check-result');
if(result)result.innerHTML='';
});
root.addEventListener('input',e=>{
const v=e.target;if(!v.matches('textarea[data-draft]'))return;
progress.drafts[v.dataset.draft]=v.value;save();
});
root.addEventListener('toggle',e=>{
const d=e.target;if(!d||!d.open||!d.matches)return;
if(d.matches('details[data-reveal]')){progress.viewed[d.dataset.reveal]=Date.now();save();}
if(d.matches('details[data-question]')){
const hash=location.hash||'';const m=hash.match(/^#\/(aat|acorn)\/([1-7])$/);
if(m){progress.last={paper:m[1],task:Number(m[2]),ref:d.dataset.question};save();}
}
},true);
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);});
render();
window.__PAPER_REVIEW_TEST__={papers,progress,render,totalParts,showTask,outline,question};
})();