/* Business Awareness — new teaching app. No frameworks or remote dependencies. */
(function () {
  'use strict';
  const KEY='aat-ba-course-v2';
  const root=document.getElementById('app');
  const modules=COURSE.topics;
  const byId=id=>modules.find(t=>t.id===id);
  const clean=()=>({current:modules[0].id,step:0,completed:{},answers:{},drafts:{},revealed:{},started:{},positions:{},revisionRatings:{},updated:Date.now()});
  let state=clean();
  try {
    const saved=JSON.parse(localStorage.getItem(KEY)||'null');
    if(saved && typeof saved==='object' && saved.completed && saved.answers && saved.drafts) state=Object.assign(clean(),saved);
  } catch (_) {}
  let notice='';
  function esc(v){return String(v===undefined||v===null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function save(){state.updated=Date.now();try{localStorage.setItem(KEY,JSON.stringify(state));return true;}catch(_){notice='Progress could not be saved in this browser. Copy your answer before leaving.';return false;}}
  function count(t){return Math.ceil(t.concepts.length/3);}
  function steps(t){return count(t)+4;}
  function phase(t,s){const n=count(t);return s<n?'Learn':s<n+2?'Check':s===n+2?'Apply':'Exam';}
  function button(label,action,opts){
    opts=opts||{};
    return '<button type="button" class="btn '+(opts.secondary?'secondary ':'')+(opts.quiet?'quiet ':'')+'" data-action="'+esc(action)+'"'+(opts.id?' data-id="'+esc(opts.id)+'"':'')+(opts.step!==undefined?' data-step="'+esc(opts.step)+'"':'')+(opts.choice!==undefined?' data-choice="'+esc(opts.choice)+'"':'')+(opts.disabled?' disabled':'')+'>'+esc(label)+'</button>';
  }
  function link(url,label){return '<a class="link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' <span aria-hidden="true">↗</span></a>';}
  function header(){return '<header class="topbar"><button type="button" class="brand" data-action="home" aria-label="Back to home"><span class="brand-mark">BA</span><span>AAT Level 3 <small>Business Awareness</small></span></button><nav aria-label="Main navigation">'+button('Home','home',{quiet:true})+button('Revision','revision',{quiet:true})+button('Papers','papers',{quiet:true})+button('Settings','settings',{quiet:true})+'</nav></header>';}
  function footer(){return '<footer class="foot"><p>Independent revision resource, not endorsed by AAT. Progress is stored on this browser only.</p>'+button('Manage saved data','settings',{quiet:true})+'</footer>';}
  function progress(){const finished=modules.filter(t=>state.completed[t.id]).length;return {finished,percent:Math.round(finished/modules.length*100)};}
  function home(){
    const next=byId(state.current)&&!state.completed[state.current]?byId(state.current):modules.find(t=>!state.completed[t.id]);
    const idx=next?Math.min((state.positions&&state.positions[next.id])||0,steps(next)-1):0;
    const last=paperSaved().last;
    const task=last&&PAPER_SECTIONS[last.paper]?.tasks.find(t=>t.n===last.task);
    const part=task?task.questions.findIndex(q=>last.ref===last.paper+':'+q.ref):-1;
    const flagged=revisitTopics().length;
    let suggestion=next?button((state.started[next.id]?'Continue: ':'Start: ')+next.title,'open',{id:next.id,step:idx}):'<a class="btn" href="#/revision">Open Quick Revision</a>';
    if(task&&(!next||!state.started[next.id]||!last.visitedAt||last.visitedAt>=state.updated)){
      suggestion='<a class="btn" href="./papers/review.html#/'+esc(last.paper)+'/'+task.n+'/'+(part<0?1:part+1)+'">Resume '+(last.paper==='aat'?'AAT sample':'Acorn mock')+' · Task '+task.n+'</a>';
    }else if(flagged&&(!next||!state.started[next.id])){
      suggestion='<a class="btn" href="#/revision/revisit">Revisit flagged topics ('+flagged+')</a>';
    }
    let output='<section class="hero"><div class="eyebrow">YOUR REVISION COURSE</div><h1>Business Awareness</h1><p>Suggested next step</p><div class="hero-actions">'+suggestion+'</div></section>';
    output+='<nav class="home-routes" aria-label="Study overview"><a class="revision-tile" href="#/revision"><span><strong>Quick Revision</strong><small>Recap, test yourself and flag topics to revisit.</small></span><span aria-hidden="true">→</span></a>'
      +'<a class="revision-tile" href="./papers/review.html"><span><strong>Exam Papers</strong><small>Practise with the AAT sample and Acorn mock.</small></span><span aria-hidden="true">→</span></a></nav>';
    output+='<div class="section-title"><h2>Choose a topic</h2><p>Five learning outcomes · 15 focused chapters</p></div>';
    COURSE.outcomes.forEach((lo,i)=>{
      let ts=modules.filter(t=>t.lo===i+1);
      output+='<section class="unit"><div class="unit-head"><span class="unit-index">0'+(i+1)+'</span><div><h3>'+esc(lo.title)+'</h3><p>Indicative assessment weighting: '+lo.weight+'%</p></div></div><div class="topic-list">';
      ts.forEach(t=>{
        const done=!!state.completed[t.id],begun=!!state.started[t.id];
        const label=done?'Review':begun?'Continue':'Start';
        output+='<button type="button" class="topic" data-action="open" data-id="'+esc(t.id)+'" data-step="'+(done?0:(state.positions&&state.positions[t.id])||0)+'"><span class="topic-no">'+esc(t.id)+'</span><span class="topic-main"><strong>'+esc(t.title)+'</strong><small>'+t.concepts.length+' syllabus points</small></span><span class="topic-state">'+(done?'✓ Completed':label+' →')+'</span></button>';
      });
      output+='</div></section>';
    });
    output+='<div class="resource-strip"><strong>Preparing for the real assessment?</strong><p>See the official 7-task format and the original AAT sample assessment.</p>'+button('Exam guide and official paper','guide',{secondary:true})+'</div>';
    return output;
  }
  const revisionAreas=[
    ['Business & governance','Ownership, liability, finance and risk'],
    ['Business environment','PESTLE, markets and sustainability'],
    ['Professional ethics','Ethical threats, safeguards and reporting'],
    ['Technology & security','Accounting technology, data protection and cyber risks'],
    ['Information & communication','Big data, charts and stakeholder communication']
  ];
  function revisionLink(path,title,description){
    return '<a class="revision-tile" href="#/revision/'+esc(path)+'"><span><strong>'+esc(title)+'</strong>'
      +(description?'<small>'+esc(description)+'</small>':'')+'</span><span aria-hidden="true">→</span></a>';
  }
  function revisionProgress(topics){
    const checked=topics.filter(t=>state.revisionRatings[t.id]);
    const revisit=checked.filter(t=>state.revisionRatings[t.id]==='revisit').length;
    return checked.length+' of '+topics.length+' reviewed'+(revisit?' · '+revisit+' to revisit':'');
  }
  function revisitTopics(){
    return modules.filter(t=>state.revisionRatings[t.id]==='revisit');
  }
  function revision(id,area,revisit){
    if(revisit&&!id){
      const flagged=revisitTopics();
      const links=flagged.map(t=>revisionLink('revisit/'+t.id,t.title,revisionAreas[t.lo-1][0])).join('');
      return '<section class="page-narrow revision-page"><a class="link" href="#/revision">← Quick Revision</a><h1>Revisit ('+flagged.length+')</h1>'
        +(links?'<div class="revision-tiles">'+links+'</div>':'<p>No topics to revisit. Flag a topic after checking your answer to add it here.</p>')+'</section>';
    }
    if(area){
      const topics=modules.filter(t=>t.lo===area);
      const links=topics.map(t=>revisionLink(t.id,t.title,{confident:'Confident',revisit:'Revisit'}[state.revisionRatings[t.id]]||'To review')).join('');
      return '<section class="page-narrow revision-page"><a class="link" href="#/revision">← All revision areas</a><h1>'+esc(revisionAreas[area-1][0])+'</h1><p>'+revisionProgress(topics)+'</p><div class="revision-tiles">'+links+'</div></section>';
    }
    if(!id){
      const started=modules.some(t=>state.revisionRatings[t.id]);
      const next=modules.find(t=>!state.revisionRatings[t.id]);
      const flagged=revisitTopics().length;
      const resume=started&&next?'<a class="btn" href="#/revision/'+esc(next.id)+'">Continue revision</a>':'';
      const review=flagged?'<a class="btn secondary" href="#/revision/revisit">Revisit ('+flagged+')</a>':'';
      const areas=revisionAreas.map(([title,description],i)=>revisionLink('area/'+(i+1),title,description+(started?' · '+revisionProgress(modules.filter(t=>t.lo===i+1)):''))).join('');
      return '<section class="page-narrow revision-page"><h1>Quick Revision</h1><p>'+ (started?revisionProgress(modules):'Choose an area to revise.')+'</p><div class="revision-actions">'+resume+review+'</div><div class="revision-tiles">'+areas+'</div></section>';
    }
    const topic=byId(id),card=QUICK_REVISION[id];
    const topics=modules.filter(t=>t.lo===topic.lo);
    const next=revisit?revisitTopics().find(t=>modules.indexOf(t)>modules.indexOf(topic)):topics[topics.indexOf(topic)+1];
    const areaHref=revisit?'#/revision/revisit':'#/revision/area/'+topic.lo;
    const points=card.remember.map(point=>'<li>'+esc(point)+'</li>').join('');
    return '<article class="page-narrow revision-page"><a class="link" href="'+areaHref+'">← '+esc(revisit?'Revisit list':revisionAreas[topic.lo-1][0])+'</a><h1>'+esc(topic.title)+'</h1>'
      +'<section><h2>Remember</h2><ul class="learning-points">'+points+'</ul></section>'
      +'<section class="case"><h2>Apply</h2><p>'+esc(card.example)+'</p></section>'
      +'<section><h2>Test yourself</h2><p>'+esc(card.question)+'</p><details class="case"><summary>Show answer</summary><p>'+esc(card.answer)+'</p>'
      +'<div class="revision-check"><p>How did you do?</p><div class="revision-actions">'
      +'<button type="button" class="btn secondary" data-action="rate-revision" data-id="'+esc(id)+'" data-rating="revisit" aria-pressed="'+(state.revisionRatings[id]==='revisit')+'">Revisit</button>'
      +'<button type="button" class="btn secondary" data-action="rate-revision" data-id="'+esc(id)+'" data-rating="confident" aria-pressed="'+(state.revisionRatings[id]==='confident')+'">Confident</button>'
      +'</div></div></details></section>'
      +'<div class="revision-actions"><a class="btn" href="'+(next?'#/revision/'+(revisit?'revisit/':'')+esc(next.id):areaHref)+'">'+(next?'Next topic →':revisit?'Back to revisit list':'Back to area')+'</a>'
      +button('Open the full lesson','open',{id,step:0,secondary:true})+'</div></article>';
  }
  function guide(){
    let out='<div class="page-narrow"><div class="eyebrow">EXAM PREPARATION</div><h1>What the assessment asks</h1><p>The AAT Business Awareness sample assessment has <strong>seven tasks, 100 marks and 150 minutes</strong>. Tasks combine selection questions with written reasoning, calculations and interpretation.</p><div class="info-grid"><div class="info"><strong>150 min</strong><span>Time allowed in sample</span></div><div class="info"><strong>7</strong><span>Independent tasks</span></div><div class="info"><strong>100</strong><span>Total marks</span></div></div><h2>Seven areas to practise</h2>';
    const titles=['Organisations, governance and ethics','External factors, law and technology','Technology, data and business forms','Ethics and money laundering','Economics and sustainability','Data interpretation and communication','Risk and information'];
    const marks=COURSE.examInfo.distribution;
    out+='<div class="assessment-list">';
    titles.forEach((title,i)=>out+='<div class="assessment-row"><span class="unit-index">'+(i+1)+'</span><div><strong>'+esc(title)+'</strong><small>Task '+(i+1)+' in the published sample</small></div><strong>'+marks[i]+' marks</strong></div>');
    out+='</div><div class="study-advice"><h3>For a strong written answer</h3><ol><li><strong>Identify</strong> the exact issue in the scenario.</li><li><strong>Explain</strong> the relevant concept in plain English.</li><li><strong>Apply</strong> it to the facts and numbers provided.</li><li><strong>Conclude</strong> with a justified action or consequence when asked.</li></ol><p>Written practice in this app uses original situations. Its model answers are guidance, not automatic AAT grades.</p></div><h2>Official material</h2><div class="links">'+link(COURSE.official.sample,'AAT sample assessment and mark scheme (PDF)')+link(COURSE.official.spec,'AAT qualification specification')+'</div><p class="small muted">The official sample itself states that it should not be used alone to judge readiness for the live assessment.</p></div>';
    return out;
  }
  function learn(t,s){
  const items=t.concepts.slice(s*3,s*3+3);
  let out='<div class="reading"><div class="eyebrow">LEARN · PART '+(s+1)+' OF '+count(t)+'</div>';
  if(s===0)out+='<div class="intro"><h2>What this chapter teaches</h2><p>'+esc(t.intro)+'</p></div>';
  items.forEach(c=>{
    out+='<article class="concept"><div class="concept-code">SYLLABUS '+esc(c.code)+'</div><h2>'+esc(c.title)+'</h2>';
    out+='<section class="learning-section"><h3>Understand the idea</h3><p class="concept-meaning">'+esc(c.meaning||c.explain)+'</p></section>';
    if(c.keyPoints&&c.keyPoints.length){out+='<section class="learning-section"><h3>Key points to remember</h3><ul class="learning-points">'+c.keyPoints.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul></section>';}
    out+='<section class="learning-section example"><h3>How it works in a business</h3>';
    const exampleParts=c.exampleSteps&&c.exampleSteps.length?c.exampleSteps:[c.example];
    if(exampleParts.length>1){out+='<ol class="example-steps">'+exampleParts.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ol>';}
    else out+='<p>'+esc(c.example)+'</p>';
    out+='</section><details class="pitfall"><summary>Exam watch-out</summary><p>'+esc(c.trap)+'</p></details></article>';
  });
  if(s===count(t)-1)out+='<div class="takeaway"><strong>What matters in the exam</strong><p>'+esc(t.tip)+'</p></div>';
  out+='</div>';
  return out;
}
function shuffle(q,seedText){
    const a=q.options.map((label,index)=>({label,index}));
    let seed=123456;const str=seedText+'|'+q.prompt;
    for(let i=0;i<str.length;i++)seed=(Math.imul(seed,31)+str.charCodeAt(i))>>>0;
    for(let i=a.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);const temp=a[i];a[i]=a[j];a[j]=temp;}
    return a;
  }
  function quiz(t,s){
    const n=count(t),num=s-n, q=t.quiz[num],k=t.id+':'+num,stored=state.answers[k];
    let out='<section class="exercise"><div class="eyebrow">CHECK UNDERSTANDING · QUESTION '+(num+1)+' OF 2</div><h2>'+esc(q.prompt)+'</h2><div class="case"><strong>Business situation</strong><p>'+esc(q.case)+'</p></div><fieldset class="options"><legend>Choose the best answer</legend>';
    shuffle(q,k).forEach((o,position)=>{
      const chosen=stored&&stored.choice===o.index;
      let cl='option'+(chosen?' chosen':'')+(stored&&chosen?(stored.choice===q.answer?' correct':' wrong'):'')+(stored&&o.index===q.answer&&!chosen?' right-answer':'');
      out+='<button type="button" class="'+cl+'" data-action="answer" data-choice="'+o.index+'" '+(stored?'disabled ':'')+'aria-pressed="'+(chosen?'true':'false')+'"><span class="option-letter">'+String.fromCharCode(65+position)+'</span><span>'+esc(o.label)+'</span></button>';
    });
    out+='</fieldset>';
    if(stored){
      const right=stored.choice===q.answer;
      out+='<div class="feedback '+(right?'success':'review')+'" role="status"><strong>'+(right?'Correct — here is why.':'Not quite — learn from this.')+'</strong><p><b>Best answer:</b> '+esc(q.options[q.answer])+'</p><p>'+esc(q.reason)+'</p>'+(right?'':'<p><b>Why your choice is incorrect:</b> '+esc((q.wrong&&q.wrong[stored.choice])||'This option does not match the facts given in the question.')+'</p>')+'</div>'+button('Try this question again','retry',{secondary:true,choice:num});
    }else out+='<p class="helper">Choose an option. You will see the correct answer and an explanation immediately.</p>';
    out+='</section>';
    return out;
  }
  function responseKey(t,kind){return t.id+':'+kind;}
  function writing(t,kind){
    const data=t[kind],key=responseKey(t,kind);
    const value=state.drafts[key]||'',shown=!!state.revealed[key];
    const isExam=kind==='exam';
    let out='<section class="exercise writing"><div class="eyebrow">'+(isExam?'EXAM PRACTICE · UNSEEN SCENARIO':'APPLY · THINK FOR YOURSELF')+'</div><div class="case"><strong>Business situation</strong><p>'+esc(data.case)+'</p></div><h2>'+esc(data.prompt)+'</h2>';
    if(isExam)out+='<p class="marks">Original practice · '+data.marks+' suggested marking points (not official AAT marks)</p>';
    out+='<label class="answer-label" for="answer-field">Your written answer</label><textarea id="answer-field" data-draft="'+kind+'" spellcheck="true" placeholder="Write your answer here. Use the facts from the case.">'+esc(value)+'</textarea><p class="save-note" id="save-note" aria-live="polite">Your answer is saved automatically on this device.</p>';
    if(shown){
      out+='<div class="model"><h3>Compare your answer</h3><p class="muted">This is a self-check, not computer marking. Compare your answer with these points.</p><ul class="criteria">';
      data.points.forEach(p=>out+='<li>'+esc(p)+'</li>');
      out+='</ul><div class="model-text"><strong>Example of a well-developed answer</strong><p>'+esc(data.model)+'</p></div></div>';
    }else out+='<div class="reveal-area">'+button('Compare with model answer','reveal',{secondary:true})+'<p class="helper">Write something first. The example is hidden until you try.</p><p class="input-error" id="input-error" aria-live="polite"></p></div>';
    out+='</section>';
    return out;
  }
  function chapter(){
    const route=readRoute(),t=byId(route.id);
    if(!t)return home();
    const s=Math.max(0,Math.min(route.step,steps(t)-1)),n=count(t),total=steps(t),which=phase(t,s),q=s-n,answered=(q===0||q===1)&&state.answers[t.id+':'+q],key=responseKey(t,s===n+2?'apply':'exam'),revealed=!!state.revealed[key];
    state.current=t.id;state.step=s;state.started[t.id]=true;if(!state.positions)state.positions={};state.positions[t.id]=s;save();
    let out='<div class="chapter"><div class="chapter-top"><button type="button" class="back-home" data-action="home">← All topics</button><div class="chapter-meta">TOPIC '+esc(t.id)+' <span>·</span> '+esc(which)+' <span>·</span> '+(s+1)+'/'+total+'</div><h1>'+esc(t.title)+'</h1><div class="progress-track" role="progressbar" aria-label="Topic steps completed" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+(s+1)+'"><div style="width:'+Math.round((s+1)*100/total)+'%"></div></div><div class="stage-line"><span'+(which==='Learn'?' class="active"':'')+'>Learn</span><span'+(which==='Check'?' class="active"':'')+'>Check</span><span'+(which==='Apply'?' class="active"':'')+'>Apply</span><span'+(which==='Exam'?' class="active"':'')+'>Exam</span></div></div>';
    out+='<section id="lesson-content">'+(s<n?learn(t,s):s<n+2?quiz(t,s):writing(t,s===n+2?'apply':'exam'))+'</section>';
    const ready=s<n|| (s<n+2?!!answered:revealed);
    const label=s<n?(s===n-1?'Check what you know':'Next lesson'):s<n+2?(s===n+1?'Apply to a business':'Next question'):s===n+2?'Try an exam-style question':'Finish this topic';
    out+='<div class="lesson-navigation">'+button('← Previous',s===0?'home':'previous',{secondary:true})+button(label,s===total-1?'complete':'next',{disabled:!ready})+'</div>';
    if(!ready&&s>=n)out+='<p class="gate-hint">'+(s<n+2?'Choose an answer before continuing.':'Write your answer and compare it with the model before continuing.')+'</p>';
    out+='</div>';
    return out;
  }

  const PAPER_KEY='ba-paper-review-20261205';
  function paperSaved(){
    try{
      const p=JSON.parse(localStorage.getItem(PAPER_KEY)||'null');
      if(p&&typeof p==='object')return {drafts:p.drafts||{},responses:p.responses||{},checked:p.checked||{},viewed:p.viewed||{},last:p.last||null};
    }catch(_){}
    return {drafts:{},responses:{},checked:{},viewed:{},last:null};
  }
  function resetButton(label,scope,id,detail,extra){
    return '<button type="button" class="btn secondary reset-button" data-action="clear-saved" data-scope="'+esc(scope)+'" data-id="'+esc(id||'')+'" data-detail="'+esc(detail||'')+'"'+(extra?' data-extra="'+esc(extra)+'"':'')+'>'+esc(label)+'</button>';
  }
  function paperAttempted(p,id,ref){
    const k=id+':'+ref;
    return !!(p.drafts[k]||'').trim()||Object.values(p.responses[k]||{}).some(v=>v!==''&&v!=='0')||!!p.viewed[k];
  }
  function settings(){
    const p=paperSaved(),course=progress();
    let out='<div class="settings-page"><div class="eyebrow">YOUR DATA · THIS DEVICE</div><h1>Saved work and settings</h1><p class="settings-intro">Choose exactly what to clear. Learning and exam-paper responses are kept separately. Nothing will be deleted without your confirmation.</p>';
    out+='<div class="settings-overview"><div><strong>'+course.finished+' of '+modules.length+'</strong><span>teaching chapters completed</span><div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="'+modules.length+'" aria-valuenow="'+course.finished+'" aria-label="Topics completed"><div style="width:'+course.percent+'%"></div></div></div><div><strong>'+Object.keys(p.drafts).filter(k=>(p.drafts[k]||'').trim()).length+' written</strong><span>paper responses saved</span></div></div>';
    out+='<section class="settings-section"><div class="section-title"><h2>Quick Revision</h2><p>'+revisionProgress(modules)+'</p></div>'+resetButton('Clear revision progress','revision-all')+'</section>';
    out+='<section class="settings-section"><div class="section-title"><h2>Learning course</h2><p>Reset a whole learning outcome, a topic or a single stage.</p></div>'+resetButton('Clear entire learning course','course-all','','all 15 learning chapters');
    COURSE.outcomes.forEach((lo,i)=>{
      const ts=modules.filter(t=>t.lo===i+1);
      out+='<details class="settings-group"><summary><span>Outcome '+(i+1)+' · '+esc(lo.title)+'</span><small>'+ts.filter(t=>state.completed[t.id]).length+' of '+ts.length+' topics complete</small></summary><div class="settings-group-body">'+resetButton('Clear this outcome','course-outcome',String(i+1),lo.title);
      ts.forEach(t=>{
        out+='<details class="settings-topic"><summary>'+esc(t.id)+' · '+esc(t.title)+(state.completed[t.id]?' ✓':'')+'</summary><div class="settings-actions">'+resetButton('Clear whole topic','course-topic',t.id,t.title);
        for(const stage of ['learn','check','apply','exam']){
          const labels={learn:'Restart teaching',check:'Clear knowledge checks',apply:'Clear application answer',exam:'Clear exam practice'};
          out+=resetButton(labels[stage],'course-stage',t.id,t.title,stage);
        }
        out+='</div></details>';
      });
      out+='</div></details>';
    });
    out+='</section><section class="settings-section"><div class="section-title"><h2>Exam papers</h2><p>Clear individual questions, complete tasks, either paper or both papers.</p></div>'+resetButton('Clear both exam papers','papers-all','','both exam papers');
    for(const [id,paper] of Object.entries(PAPER_SECTIONS)){
      const attempted=paper.tasks.flatMap(t=>t.questions).filter(q=>paperAttempted(p,id,q.ref)).length;
      out+='<details class="settings-group"><summary><span>'+esc(paper.title)+'</span><small>'+attempted+' saved or reviewed</small></summary><div class="settings-group-body">'+resetButton('Clear entire paper','paper',id,paper.title);
      paper.tasks.forEach(t=>{
        const taskCount=t.questions.filter(q=>paperAttempted(p,id,q.ref)).length;
        out+='<details class="settings-topic"><summary>Task '+t.n+' · '+esc(t.title)+' <small>('+taskCount+'/'+t.questions.length+')</small></summary><div class="settings-actions">'+resetButton('Clear all of task '+t.n,'paper-task',id,'Task '+t.n,t.n);
        t.questions.forEach(q=>{
          out+='<div class="settings-question"><span>'+esc(q.ref)+' · '+esc(q.focus)+'</span>'+resetButton('Clear question','paper-question',id,q.ref,q.ref)+'</div>';
        });
        out+='</div></details>';
      });
      out+='</div></details>';
    }
    out+='</section><p class="small muted">These controls affect only work saved by this app in the current browser. They do not change either source paper and cannot erase work on a different phone or laptop.</p></div>';
    return out;
  }
  function clearCourseTopic(id,stage){
    const t=byId(id);if(!t)return;
    delete state.completed[id];
    if(stage==='all'||stage==='learn'){
      delete state.positions[id];delete state.started[id];
      if(stage==='learn'&&state.current===id)state.step=0;
    }
    if(stage==='all'||stage==='check'){
      delete state.answers[id+':0'];delete state.answers[id+':1'];
      if(stage==='check'){state.positions[id]=count(t);}
    }
    if(stage==='all'||stage==='apply'){
      delete state.drafts[id+':apply'];delete state.revealed[id+':apply'];
      if(stage==='apply')state.positions[id]=count(t)+2;
    }
    if(stage==='all'||stage==='exam'){
      delete state.drafts[id+':exam'];delete state.revealed[id+':exam'];
      if(stage==='exam')state.positions[id]=count(t)+3;
    }
  }
  function clearPaperKeys(p,id,refs){
    refs.forEach(ref=>{
      const k=id+':'+ref;
      delete p.drafts[k];delete p.responses[k];delete p.checked[k];delete p.viewed[k];
    });
    if(p.last&&p.last.paper===id){const lastTask=PAPER_SECTIONS[id]?.tasks.find(t=>t.n===p.last.task);const lastRef=p.last.ref&&p.last.ref.slice(id.length+1);if((lastRef&&refs.includes(lastRef))||(!lastRef&&lastTask&&lastTask.questions.every(q=>refs.includes(q.ref))))p.last=null;}
  }
  function scopedClear(scope,id,detail,extra){
    const description={
      'course-all':'all course learning progress and answers',
      'revision-all':'Quick Revision ratings',
      'course-outcome':'the complete teaching outcome: '+detail,
      'course-topic':'the complete teaching topic: '+detail,
      'course-stage':extra+' work within '+detail,
      'papers-all':'both papers’ saved responses and review history',
      'paper':'all saved work in '+detail,
      'paper-task':detail+' within '+(PAPER_SECTIONS[id]?.title||id),
      'paper-question':'question '+detail+' within '+(PAPER_SECTIONS[id]?.title||id)
    }[scope];
    if(!description)return;
    if(!window.confirm('Clear ONLY '+description+' on this device? This cannot be undone.'))return;
    if(scope==='revision-all'){
      state.revisionRatings={};
      save();
    }else if(scope.startsWith('course')){
      if(scope==='course-all')state={...clean(),revisionRatings:state.revisionRatings};
      else if(scope==='course-topic')clearCourseTopic(id,'all');
      else if(scope==='course-stage')clearCourseTopic(id,extra);
      else if(scope==='course-outcome')modules.filter(t=>String(t.lo)===id).forEach(t=>clearCourseTopic(t.id,'all'));
      save();
    }else{
      let p=paperSaved();
      if(scope==='papers-all')p={drafts:{},responses:{},checked:{},viewed:{},last:null};
      else{
        const paper=PAPER_SECTIONS[id];if(!paper)return;
        const task=paper.tasks.find(t=>String(t.n)===String(extra));
        const refs=scope==='paper-question'?[detail]:scope==='paper-task'?(task?.questions.map(q=>q.ref)||[]):paper.tasks.flatMap(t=>t.questions.map(q=>q.ref));
        clearPaperKeys(p,id,refs);
      }
      try{localStorage.setItem(PAPER_KEY,JSON.stringify(p));}catch(_){notice='Could not clear paper data because this browser blocked storage.';draw();return;}
    }
    notice='Cleared only: '+description+'.';
    draw();
  }

  function readRoute(){
    let hash='';
    try{hash=window.location.hash||'';}catch(_){}
    const match=hash.match(/^#\/topic\/([0-9]+\.[0-9]+)\/([0-9]+)$/);
    if(match&&byId(match[1]))return {page:'topic',id:match[1],step:Number(match[2])};
    if(hash==='#/guide')return {page:'guide'};
    const revisionMatch=hash.match(/^#\/revision(?:\/([0-9]+\.[0-9]+))?$/);
    if(revisionMatch&&(!revisionMatch[1]||QUICK_REVISION[revisionMatch[1]]))return {page:'revision',id:revisionMatch[1]};
    const revisitMatch=hash.match(/^#\/revision\/revisit(?:\/([0-9]+\.[0-9]+))?$/);
    if(revisitMatch&&(!revisitMatch[1]||QUICK_REVISION[revisitMatch[1]]))return {page:'revision',id:revisitMatch[1],revisit:true};
    const revisionArea=hash.match(/^#\/revision\/area\/([1-5])$/);
    if(revisionArea)return {page:'revision',area:Number(revisionArea[1])};
    if(hash==='#/settings')return {page:'settings'};
    return {page:'home'};
  }
  function draw(){
    const route=readRoute();
    document.title=(route.page==='topic'?byId(route.id).title+' · ':route.page==='revision'?'Quick Revision · ':'')+'AAT Business Awareness | Revision';
    root.innerHTML=header()+'<main class="shell">'+(notice?'<div class="notice" role="status">'+esc(notice)+'</div>':'')+(route.page==='topic'?chapter():route.page==='guide'?guide():route.page==='settings'?settings():route.page==='revision'?revision(route.id,route.area,route.revisit):home())+'</main>'+footer();
  }
  function to(hash){if(window.location.hash===hash){draw();window.scrollTo(0,0);}else window.location.hash=hash;}
  function jump(id,step){const t=byId(id);if(!t)return;state.current=id;state.step=Math.max(0,Math.min(Number(step)||0,steps(t)-1));state.started[id]=true;if(!state.positions)state.positions={};state.positions[id]=state.step;save();to('#/topic/'+id+'/'+state.step);}
  function react(e){
    const trigger=e.target.closest('[data-action]');
    if(!trigger||!root.contains(trigger))return;
    const action=trigger.dataset.action,route=readRoute(),t=route.page==='topic'?byId(route.id):null,s=route.step,n=t?count(t):0;
    if(action==='home')return to('#/');
    if(action==='guide')return to('#/guide');
    if(action==='revision')return to('#/revision');
    if(action==='rate-revision'&&route.page==='revision'&&route.id===trigger.dataset.id){
      const rating=trigger.dataset.rating;
      if(rating!=='confident'&&rating!=='revisit')return;
      state.revisionRatings[route.id]=rating;
      const stored=save();
      if(stored){
        trigger.parentElement.querySelectorAll('[data-rating]').forEach(option=>option.setAttribute('aria-pressed',String(option===trigger)));
      }else draw();
      return;
    }
    if(action==='settings')return to('#/settings');
    if(action==='clear-saved')return scopedClear(trigger.dataset.scope,trigger.dataset.id,trigger.dataset.detail,trigger.dataset.extra);
    if(action==='papers'){window.location.href='./papers/review.html';return;}
    if(action==='open')return jump(trigger.dataset.id,Number(trigger.dataset.step));
    if(action==='previous')return jump(t.id,s-1);
    if(action==='next'){
      if(s>=n&&s<n+2&&!state.answers[t.id+':'+(s-n)])return;
      if(s>=n+2&&!state.revealed[responseKey(t,s===n+2?'apply':'exam')])return;
      return jump(t.id,s+1);
    }
    if(action==='answer'){
      if(!t||s<n||s>=n+2)return;
      const num=s-n,k=t.id+':'+num,q=t.quiz[num],choice=Number(trigger.dataset.choice);
      if(state.answers[k]||!Number.isInteger(choice)||choice<0||choice>=q.options.length)return;
      state.answers[k]={choice,correct:choice===q.answer,at:Date.now()};save();return draw();
    }
    if(action==='retry'){
      if(!t)return;delete state.answers[t.id+':'+(s-n)];save();return draw();
    }
    if(action==='reveal'){
      if(!t)return;
      const kind=s===n+2?'apply':'exam',key=responseKey(t,kind),field=document.getElementById('answer-field');
      if(!field||!field.value.trim()){
        const error=document.getElementById('input-error');
        if(error)error.textContent='Write a short answer in the box before comparing.';
        if(field)field.focus();
        return;
      }
      state.drafts[key]=field.value;state.revealed[key]=true;save();return draw();
    }
    if(action==='complete'){
      if(!t||s!==steps(t)-1||!state.revealed[responseKey(t,'exam')])return;
      state.completed[t.id]=Date.now();
      const next=modules.find(x=>!state.completed[x.id]);
      if(next){state.current=next.id;state.step=0;}else{state.current=t.id;state.step=0;}
      save();notice='Topic '+t.id+' completed. Your work has been saved on this device.';return to('#/');
    }
    if(action==='reset'){
      if(window.confirm('Delete ALL saved course answers, progress and notes on this device? This cannot be undone.')){
        state={...clean(),revisionRatings:state.revisionRatings};save();notice='Saved progress has been reset.';return to('#/');
      }
    }
  }
  root.addEventListener('click',react);
  root.addEventListener('input',e=>{
    const field=e.target;
    if(!field.matches('textarea[data-draft]'))return;
    const route=readRoute(),kind=field.dataset.draft,key=route.id+':'+kind;
    state.drafts[key]=field.value;const stored=save();
    const indicator=document.getElementById('save-note');
    if(indicator)indicator.textContent=stored?'Saved on this device.':'Saving is unavailable. Copy your answer before leaving this page.';
  });
  window.addEventListener('hashchange',()=>{notice='';draw();window.scrollTo(0,0);});
  draw();
  // Test surface; never used to change assessment content.
  if(typeof window!=='undefined')window.__BA_TEST__={readRoute,byId,count,steps,phase,shuffle,progress,readState:()=>JSON.parse(JSON.stringify(state)),jump};
})();
