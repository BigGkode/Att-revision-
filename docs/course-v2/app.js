/* Business Awareness — new teaching app. No frameworks or remote dependencies. */
(function () {
  'use strict';
  const KEY='aat-ba-course-v2';
  const root=document.getElementById('app');
  const modules=COURSE.topics;
  const byId=id=>modules.find(t=>t.id===id);
  const clean=()=>({current:modules[0].id,step:0,completed:{},answers:{},drafts:{},revealed:{},started:{},positions:{},updated:Date.now()});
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
  function header(){return '<header class="topbar"><button type="button" class="brand" data-action="home" aria-label="Back to course home"><span class="brand-mark">BA</span><span>AAT Level 3 <small>Business Awareness</small></span></button><nav aria-label="Main navigation">'+button('Course','home',{quiet:true})+button('Papers','papers',{quiet:true})+button('Settings','settings',{quiet:true})+'</nav></header>';}
  function footer(){return '<footer class="foot"><p>Independent revision resource, not endorsed by AAT. Progress is stored on this browser only.</p>'+button('Manage saved data','settings',{quiet:true})+'</footer>';}
  function progress(){const finished=modules.filter(t=>state.completed[t.id]).length;return {finished,percent:Math.round(finished/modules.length*100)};}
  function home(){
    const p=progress();
    const next=byId(state.current)&&!state.completed[state.current]?byId(state.current):modules.find(t=>!state.completed[t.id]);
    const idx=next?Math.min((state.positions&&state.positions[next.id])||0,steps(next)-1):0;
    let output='<section class="hero"><div class="eyebrow">YOUR REVISION COURSE</div><h1>Understand it.<br>Then use it.</h1><p>Clear explanations, genuine business examples, questions with feedback and independent exam-style practice.</p><div class="hero-actions">'+(next?button((state.started[next.id]?'Continue: ':'Start: ')+next.title,'open',{id:next.id,step:state.started[next.id]?idx:0}):button('Review a topic','open',{id:modules[0].id,step:0}))+'</div></section>';
    output+='<section class="resource-strip"><strong>Both exam papers reviewed, question by question</strong><p>Official AAT sample and Acorn mock: every assessed part, model answer, examiner-style notes and page references.</p>'+button('Open both paper reviews','papers')+'</section>';
    output+='<section class="save-management"><div><strong>Your saved learning and exam work</strong><p>Review progress or clear one topic, stage, paper, task or question without deleting everything.</p></div>'+button('Manage saved work','settings',{secondary:true})+'</section>';
    output+='<section class="overview" aria-label="Course progress"><div><strong>'+p.finished+' <small>/ 15 topics</small></strong><span>completed</span></div><div class="overview-main"><div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+p.percent+'" aria-label="Topics completed"><div style="width:'+p.percent+'%"></div></div><span>'+p.percent+'% of topics completed</span></div></section>';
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
  function readRoute(){
    let hash='';
    try{hash=window.location.hash||'';}catch(_){}
    const match=hash.match(/^#\/topic\/([0-9]+\.[0-9]+)\/([0-9]+)$/);
    if(match&&byId(match[1]))return {page:'topic',id:match[1],step:Number(match[2])};
    if(hash==='#/guide')return {page:'guide'};
    if(hash==='#/settings')return {page:'settings'};
    return {page:'home'};
  }
  function draw(){
    const route=readRoute();
    document.title=(route.page==='topic'?byId(route.id).title+' · ':'')+'AAT Business Awareness | Revision';
    root.innerHTML=header()+'<main class="shell">'+(notice?'<div class="notice" role="status">'+esc(notice)+'</div>':'')+(route.page==='topic'?chapter():route.page==='guide'?guide():route.page==='settings'?settings():home())+'</main>'+footer();
  }
  function to(hash){if(window.location.hash===hash){draw();window.scrollTo(0,0);}else window.location.hash=hash;}
  function jump(id,step){const t=byId(id);if(!t)return;state.current=id;state.step=Math.max(0,Math.min(Number(step)||0,steps(t)-1));state.started[id]=true;if(!state.positions)state.positions={};state.positions[id]=state.step;save();to('#/topic/'+id+'/'+state.step);}
  function react(e){
    const trigger=e.target.closest('[data-action]');
    if(!trigger||!root.contains(trigger))return;
    const action=trigger.dataset.action,route=readRoute(),t=route.page==='topic'?byId(route.id):null,s=route.step,n=t?count(t):0;
    if(action==='home')return to('#/');
    if(action==='guide')return to('#/guide');
    if(action==='settings')return to('#/settings');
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
        state=clean();save();notice='Saved progress has been reset.';return to('#/');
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