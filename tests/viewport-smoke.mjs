import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
const BASE=process.env.BASE_URL||'http://127.0.0.1:8787';
const engine=process.env.BROWSER_ENGINE==='webkit'?webkit:chromium;
const devices=[
{name:'320px phone',viewport:{width:320,height:700},isMobile:true,hasTouch:true},
{name:'360px phone',viewport:{width:360,height:800},isMobile:true,hasTouch:true},
{name:'390px phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true},
{name:'768px tablet',viewport:{width:768,height:1024},isMobile:true,hasTouch:true},
{name:'1366px laptop',viewport:{width:1366,height:768},isMobile:false,hasTouch:false}
];
const sizes={aat:[12,6,9,3,6,3,7],acorn:[7,6,7,6,3,6,4]};
const browser=await engine.launch({headless:true});let assertions=0;
async function ok(v,message){assertions++;assert.ok(v,message)}
async function fit(page,label){const box=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));await ok(box.scroll<=box.width+2,label+' overflow '+JSON.stringify(box));}
for(const config of devices){
const context=await browser.newContext(config),page=await context.newPage(),tag='['+config.name+']',errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
await page.goto(BASE+'/index.html',{waitUntil:'load'});
await page.locator('.topic').first().waitFor();
await ok(await page.locator('.topic').count()===15,tag+' 15 topics');
await fit(page,tag+' home');
await page.locator('button[data-action="papers"]').first().click();
await page.waitForURL('**/papers/review.html');
await ok(await page.locator('.paper-card').count()===2,tag+' two source papers');
await page.locator('.paper-card').first().locator('a.btn').click();
await page.locator('.exam-single').waitFor();
await ok(await page.locator('.exam-single').count()===1,tag+' one question only');
await ok(await page.locator('.jump-button').count()===12,tag+' 12 task-one question links');
await fit(page,tag+' exam runner');
await ok(await page.locator('[data-task-picker] option').count()===7,tag+' all tasks accessible');
const first=page.locator('.exam-single');
await ok(await first.getAttribute('data-question')==='aat:1(a)',tag+' correct start');
await first.locator('input[type=radio][data-part="0"][value="True"]').check();
await first.locator('input[type=radio][data-part="1"][value="False"]').check();
await first.locator('button[data-check-paper]').click();
await ok((await first.locator('.check-result').textContent()).includes('2 of 2'),tag+' true false marking');
await ok((await page.locator('#answer-state').textContent())==='Checked',tag+' checked state visible');
await ok((await page.locator('#task-progress').textContent()).startsWith('1 of 12 attempted'),tag+' progress updates without navigation');
await ok(await first.locator('.tf-table tbody tr').count()===2,tag+' two statement rows');
await ok((await first.locator('.tf-table thead th').allTextContents()).join('|')==='Statement|True|False',tag+' shared True and False columns');
await ok(!(await first.locator('h2').textContent()).includes('shares'),tag+' claims stay in the answer controls');
await ok(await first.locator('details.reveal').evaluate(el=>el.open),tag+' check opens model and guidance automatically');
await ok(await first.locator('.marking-notes').count()===0,tag+' no redundant marking bullets');
await ok(await first.locator('.answer .quick-points li').count()>0,tag+' model uses readable bullets');
await ok((await first.locator('.examiner-heading').textContent())==='Examiner guidance',tag+' examiner guidance visible');
await page.reload();
await ok(await page.locator('input[type=radio][data-part="0"][value="True"]').isChecked(),tag+' saved selection');
await page.locator('.task-controls .btn').last().click();
await page.waitForURL('**/papers/review.html#/aat/1/2');
await page.locator('[data-question="aat:1(b)(i)"]').waitFor();
await ok(await page.locator('.exam-single').getAttribute('data-question')==='aat:1(b)(i)',tag+' next question');
await page.locator('.jump-button[href="#/aat/1/3"]').click();
await page.waitForURL('**/papers/review.html#/aat/1/3');
await page.locator('[data-question="aat:1(b)(ii)"]').waitFor();
let card=page.locator('.exam-single');
await ok(await card.locator('select').count()===3,tag+' matching selectors');
await card.locator('select').nth(0).selectOption('Wide span');
await card.locator('select').nth(1).selectOption('Decentralised');
await card.locator('select').nth(2).selectOption('Centralised');
await card.locator('button[data-check-paper]').click();
await ok((await card.locator('.check-result').textContent()).includes('3 of 3'),tag+' matching marked');
await page.goto(BASE+'/papers/review.html#/aat/1/10');
card=page.locator('.exam-single');
await card.locator('input[type=checkbox][data-part="1"]').check();
await card.locator('input[type=checkbox][data-part="3"]').check();
await card.locator('button[data-check-paper]').click();
await ok((await card.locator('.check-result').textContent()).includes('2 of 2'),tag+' multi-select marked');
await page.goto(BASE+'/papers/review.html#/aat/2/3');
card=page.locator('.exam-single');
await card.locator('input[type=radio][value="2"]').check();
await card.locator('button[data-check-paper]').click();
await ok((await card.locator('.check-result').textContent()).includes('1 of 1'),tag+' valid alternative PESTLE');
await page.goto(BASE+'/papers/review.html#/aat/1/2');
await page.locator('input[type=radio][value="0"]').check();
await ok((await page.locator('#answer-state').textContent())==='In progress',tag+' first radio option counts as attempted');
await page.locator('[data-task-picker]').selectOption({index:3});
await page.waitForURL('**/papers/review.html#/aat/4/1');
await page.goto(BASE+'/papers/review.html#/aat/4/1');
await page.locator('textarea[data-draft]').fill('Consider self-interest, objectivity and escalation.');
await page.reload();
await ok((await page.locator('textarea[data-draft]').inputValue()).includes('escalation'),tag+' written answer saved');
const px=await page.locator('textarea[data-draft]').evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
await ok(px>=16,tag+' readable writing');
let seen=0;
for(const paper of ['aat','acorn']){
for(let task=1;task<=7;task++){
 const total=sizes[paper][task-1];
 await page.goto(BASE+'/papers/review.html#/'+paper+'/'+task+'/1');
 await page.locator('.exam-single').waitFor();
 await ok(await page.locator('.jump-button').count()===total,tag+' '+paper+task+' question rail');
 await fit(page,tag+' '+paper+task);
 for(let index=1;index<=total;index++){
  if(index>1){await page.locator('.task-controls .btn').last().click();await page.waitForURL('**/papers/review.html#/'+paper+'/'+task+'/'+index);await page.locator('.jump-button.current[href="#/'+paper+'/'+task+'/'+index+'"]').waitFor();}
  const q=page.locator('.exam-single');seen++;
  await ok(await q.count()===1,tag+' one question '+paper+task+'/'+index);
  await ok(await q.locator('.single-question-heading h2').count()===1,tag+' heading '+paper+task+'/'+index);
  await ok(await q.locator('details.reveal').count()===1,tag+' guide '+paper+task+'/'+index);
  await ok(await q.locator('.examiner-heading').count()===1,tag+' examiner notes '+paper+task+'/'+index);
  await ok(await q.locator('textarea[data-draft],.structured-exam').count()===1,tag+' answer input '+paper+task+'/'+index);
  await ok(await q.locator('.lesson-link').count()===1,tag+' lesson '+paper+task+'/'+index);
 }
}}
await ok(seen===85,tag+' all source-paper questions');
console.log('Saved before reset',JSON.stringify(await page.evaluate(()=>JSON.parse(localStorage.getItem('ba-paper-review-20261205')).responses['aat:1(b)(ii)'])));
await page.goto(BASE+'/index.html#/settings');
await page.locator('.settings-page h1').waitFor();
await ok(await page.locator('.settings-group').count()===7,tag+' section settings');
await fit(page,tag+' settings');
await page.locator('.settings-group').nth(5).locator('summary').first().click();
await page.locator('.settings-group').nth(5).locator('.settings-topic').first().locator('summary').first().click();
page.once('dialog',dialog=>dialog.accept());
await page.locator('button[data-scope="paper-question"][data-id="aat"][data-detail="1(a)"]').click();
await page.goto(BASE+'/papers/review.html#/aat/1/1');
await ok(!(await page.locator('input[type=radio][data-part="0"][value="True"]').isChecked()),tag+' only selected question reset');
await page.goto(BASE+'/papers/review.html#/aat/1/3');
await ok((await page.locator('select').nth(0).inputValue())==='Wide span',tag+' neighbour preserved: '+JSON.stringify(await page.evaluate(()=>({value:document.querySelector('select')?.value,saved:JSON.parse(localStorage.getItem('ba-paper-review-20261205')).responses['aat:1(b)(ii)'],route:location.hash}))));
await page.goto(BASE+'/index.html#/topic/1.1/0');
await page.locator('.concept').first().waitFor();
await ok(await page.locator('.learning-points li').count()>0,tag+' teaching bullets');
await fit(page,tag+' learning');
await ok(errors.length===0,tag+' errors '+errors.join('; '));
console.log(tag+' PASSED');await context.close();
}
await browser.close();
console.log('Passed '+assertions+' '+engine.name()+' browser assertions across five screens.');
