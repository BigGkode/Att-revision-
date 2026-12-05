import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';

const BASE=process.env.BASE_URL||'http://127.0.0.1:8787';
const devices=[
  {name:'Android small phone',viewport:{width:320,height:700},isMobile:true,hasTouch:true,deviceScaleFactor:2},
  {name:'Android typical phone',viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2.625},
  {name:'iPhone-sized phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3},
  {name:'Tablet',viewport:{width:768,height:1024},isMobile:true,hasTouch:true,deviceScaleFactor:2},
  {name:'Laptop',viewport:{width:1366,height:768},isMobile:false,hasTouch:false,deviceScaleFactor:1}
];
const engine=process.env.BROWSER_ENGINE==='webkit'?webkit:chromium;
const browser=await engine.launch({headless:true});
let assertions=0;
async function ok(condition,message){assertions++;assert.ok(condition,message);}
async function widthCheck(page,label){
 const width=await page.evaluate(()=>({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
 await ok(width.scroll<=width.viewport+2,label+' horizontal overflow: '+JSON.stringify(width));
}
for(const config of devices){
  const context=await browser.newContext({viewport:config.viewport,isMobile:config.isMobile,hasTouch:config.hasTouch,deviceScaleFactor:config.deviceScaleFactor});
  const page=await context.newPage();
  const issues=[];
  page.on('pageerror',err=>issues.push('Uncaught error: '+err.message));
  page.on('console',msg=>{if(msg.type()==='error')issues.push('Console error: '+msg.text())});
  const tag='['+config.name+']';
  await page.goto(BASE+'/index.html',{waitUntil:'load'});
  await page.locator('.topic').first().waitFor();
  await ok((await page.locator('.topic').count())===15,tag+' main course should show 15 topics');
  await widthCheck(page,tag+' course home');
  await page.locator('button[data-action="papers"]').first().click();
  await page.waitForURL('**/papers/review.html');
  await ok((await page.locator('.paper-card').count())===2,tag+' should show both paper cards');
  await widthCheck(page,tag+' paper overview');
  await page.locator('.paper-card').first().locator('a.btn').click();
  await page.locator('details.question').first().waitFor();
  await ok((await page.locator('details.question').count())===12,tag+' official task one has 12 assessed parts');
  await ok((await page.locator('button[data-jump-id]').count())===12,tag+' question jump links exist');
  await widthCheck(page,tag+' paper task');
  const section=page.locator('.question').first();
  await ok(await section.getAttribute('data-question')==='aat:1(a)',tag+' correct first question');
  await ok((await section.locator('.structured-exam').count())===1,tag+' first AAT question is interactive True/False');
  await section.locator('input[type=radio][data-part="0"][value="True"]').check();
  await section.locator('input[type=radio][data-part="1"][value="False"]').check();
  await section.locator('button[data-check-paper]').click();
  await ok((await section.locator('.check-result').textContent()).includes('2 of 2'),tag+' correct True/False feedback');
  await section.locator('details.reveal summary').click();
  await ok(await section.locator('.answer').isVisible(),tag+' model answer reveals');
  // Optional visual audit: JPEG snapshots in CI logs, chunked for reliable transport.
  if(process.env.CAPTURE_SCREENSHOTS==='1' && engine.name()==='chromium' && ['Android typical phone','Laptop'].includes(config.name)){
    await section.scrollIntoViewIfNeeded();
    const photo=await page.screenshot({type:'jpeg',quality:55});
    const encoded=photo.toString('base64');
    const label=config.name.replaceAll(' ','_');
    for(let n=0;n<encoded.length;n+=900){
      console.log('LAYOUT_SHOT|'+label+'|'+String(n/900).padStart(4,'0')+'|'+encoded.slice(n,n+900));
    }
  }

  const responseBounds=await section.locator('.response-pane').boundingBox();
  const modelBounds=await section.locator('.model-pane').boundingBox();
  if(config.viewport.width>=860){
    await ok(modelBounds.x>responseBounds.x+responseBounds.width-10,tag+' desktop panes appear side by side');
  }else{
    await ok(modelBounds.y>=responseBounds.y+responseBounds.height-10,tag+' phone panes stack');
  }
  const labelHeight=await section.locator('.answer-tile').first().evaluate(el=>el.getBoundingClientRect().height);
  await ok(labelHeight>=44,tag+' True/False control must be touch-sized');
  const jump=page.locator('button[data-jump-id="q-aat-1-e-i-"]');
  await jump.click();
  await ok(await page.locator('details[data-question="aat:1(e)(i)"]').evaluate(el=>el.open),tag+' quick question navigation opens target');
  await widthCheck(page,tag+' after quick jump');
  await page.reload();
  await page.locator('details.question').first().waitFor();
  await ok(await page.locator('details[data-question="aat:1(a)"] input[type=radio][data-part="0"][value="True"]').isChecked(),tag+' True/False answer persists');
  await ok(await page.locator('details[data-question="aat:1(a)"] input[type=radio][data-part="1"][value="False"]').isChecked(),tag+' second True/False answer persists');
  await page.goto(BASE+'/papers/review.html#/aat/4');
  const written=page.locator('details.question').first();
  await written.locator('textarea[data-draft]').fill('The employee should identify the ethical threat and report the issue.');
  const textSize=await written.locator('textarea[data-draft]').evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
  await ok(textSize>=16,tag+' written answer uses readable text size');
  await page.reload();
  await ok((await written.locator('textarea[data-draft]').inputValue()).includes('ethical threat'),tag+' written answer persists after reload');
  await page.goto(BASE+'/papers/review.html#/aat/6');
  await page.locator('details.question').first().waitFor();
  await widthCheck(page,tag+' long AAT data analysis');
  await page.goto(BASE+'/papers/review.html#/acorn/6');
  await page.locator('details.question').first().waitFor();
  await widthCheck(page,tag+' long Acorn data analysis');
  await page.goto(BASE+'/papers/review.html#/aat/1');
  const lessonLink=page.locator('details.question').first().locator('.lesson-link');
  await lessonLink.click();
  await page.waitForURL('**/index.html#/topic/1.1/0');
  await page.locator('.chapter h1').waitFor();
  await ok((await page.locator('.chapter h1').textContent()).includes('Business forms'),tag+' related course lesson opens');
  await widthCheck(page,tag+' course lesson');
  await page.goto(BASE+'/index.html#/topic/1.1/4');
  await page.locator('#answer-field').fill('The firm should disclose the relevant structure and control trade-offs.');
  await page.locator('button[data-action="reveal"]').click();
  await ok(await page.locator('.model').isVisible(),tag+' course written exercise reveals after an attempt');
  await page.reload();
  await ok((await page.locator('#answer-field').inputValue()).includes('structure and control'),tag+' course answer persists');
  await widthCheck(page,tag+' written exercise');
  // Complete curriculum + both papers: catch errors on pages outside the first sample.
  const taskSizes={aat:[12,6,9,3,6,3,7],acorn:[7,6,7,6,3,6,4]};
  for(const [paper,expected] of Object.entries(taskSizes)){
    for(let task=1;task<=7;task++){
      await page.goto(BASE+'/papers/review.html#/'+paper+'/'+task);
      await page.locator('details.question').first().waitFor();
      const actual=await page.locator('details.question').count();
      await ok(actual===expected[task-1],tag+' '+paper+' task '+task+' assessed parts: '+actual);
      await ok((await page.locator('.lesson-link').count())===actual,tag+' '+paper+' task '+task+' lesson links');
      const formats={aat:[12,4,9,0,6,2,7],acorn:[7,4,7,0,3,2,4]};
      const structured=formats[paper][task-1];
      await ok((await page.locator('.structured-exam').count())===structured,tag+' '+paper+' task '+task+' structured controls');
      await ok((await page.locator('textarea[data-draft]').count())===actual-structured,tag+' '+paper+' task '+task+' written inputs');
      await ok((await page.locator('details[data-reveal]').count())===actual,tag+' '+paper+' task '+task+' models');
      await widthCheck(page,tag+' '+paper+' task '+task);
    }
  }
  const topicIds=['1.1','1.2','1.3','1.4','2.1','2.2','2.3','3.1','3.2','3.3','4.1','4.2','5.1','5.2','5.3'];
  for(const id of topicIds){
    await page.goto(BASE+'/index.html#/topic/'+id+'/0');
    await page.locator('.chapter h1').waitFor();
    await ok((await page.locator('.concept').count())>0,tag+' '+id+' teaching content renders');
    await widthCheck(page,tag+' course '+id);
  }
  // Mobile keyboard-safe navigation: the bottom controls must not float over the answer box.
  await page.goto(BASE+'/papers/review.html#/aat/2');
  const paperPosition=await page.locator('.task-controls').evaluate(el=>getComputedStyle(el).position);
  await page.goto(BASE+'/index.html#/topic/1.1/4');
  const lessonPosition=await page.locator('.lesson-navigation').evaluate(el=>getComputedStyle(el).position);
  if(config.viewport.width<=650){
    await ok(paperPosition==='static',tag+' paper navigation must not cover a phone keyboard');
    await ok(lessonPosition==='static',tag+' lesson navigation must not cover a phone keyboard');
  }

  // Exercise matching and multi-select in their real formats.
  await page.goto(BASE+'/papers/review.html#/aat/1');
  const matching=page.locator('details[data-question="aat:1(b)(ii)"]');
  await matching.locator('summary').first().click();
  const selects=matching.locator('select[data-structured-key]');
  await ok((await selects.count())===3,tag+' the organisational structure question uses three matching selectors');
  await selects.nth(0).selectOption('Wide span');
  await selects.nth(1).selectOption('Decentralised');
  await selects.nth(2).selectOption('Centralised');
  await matching.locator('button[data-check-paper]').click();
  await ok((await matching.locator('.check-result').textContent()).includes('3 of 3'),tag+' matching answer check');
  const ethics=page.locator('details[data-question="aat:1(d)(iii)"]');
  await ethics.locator('summary').first().click();
  await ethics.locator('input[type=checkbox][data-part="1"]').check();
  await ethics.locator('input[type=checkbox][data-part="3"]').check();
  await ethics.locator('button[data-check-paper]').click();
  await ok((await ethics.locator('.check-result').textContent()).includes('2 of 2'),tag+' select-two question check');
  await page.reload();
  await ok((await page.locator('details[data-question="aat:1(b)(ii)"] select').nth(1).inputValue())==='Decentralised',tag+' matching answers persist');
  await ok(await page.locator('details[data-question="aat:1(d)(iii)"] input[type=checkbox][data-part="3"]').isChecked(),tag+' multiple selections persist');
  await widthCheck(page,tag+' matching section');
  // The official sample accepts any of three remaining PESTLE categories.
  await page.goto(BASE+'/papers/review.html#/aat/2');
  const pestle=page.locator('details[data-question="aat:2(a)(iii)"]');
  await pestle.locator('summary').first().click();
  await pestle.locator('input[type=radio][value="2"]').check(); // Legal
  await pestle.locator('button[data-check-paper]').click();
  await ok((await pestle.locator('.check-result').textContent()).includes('1 of 1'),tag+' Legal is a valid remaining PESTLE category');


  // Clear a single question through Settings; retain neighbouring paper answers.
  await page.goto(BASE+'/index.html#/settings');
  await page.locator('.settings-page h1').waitFor();
  await ok((await page.locator('.settings-group').count())===7,tag+' settings has five outcomes and two papers');
  await widthCheck(page,tag+' settings overview');
  await page.locator('details.settings-group').nth(5).locator('summary').first().click();
  await page.locator('details.settings-group').nth(5).locator('details.settings-topic').first().locator('summary').first().click();
  page.once('dialog',d=>d.accept());
  await page.locator('button[data-scope="paper-question"][data-id="aat"][data-detail="1(a)"]').click();
  await page.goto(BASE+'/papers/review.html#/aat/1');
  await page.locator('details.question').first().waitFor();
  await ok(!(await page.locator('details[data-question="aat:1(a)"] input[type=radio][data-part="0"][value="True"]').isChecked()),tag+' cleared only AAT 1a');
  await ok((await page.locator('details[data-question="aat:1(b)(ii)"] select').nth(0).inputValue())==='Wide span',tag+' preserved AAT matching answer');
  await page.goto(BASE+'/index.html#/settings');
  await page.locator('details.settings-group').nth(0).locator('summary').first().click();
  await page.locator('details.settings-group').nth(0).locator('details.settings-topic').first().locator('summary').first().click();
  const resetCheck=page.locator('button[data-scope="course-stage"][data-id="1.1"][data-extra="check"]');
  await ok(await resetCheck.count()===1,tag+' check-only reset option exists');
  await ok((await page.locator('button[data-scope="paper-task"]').count())===14,tag+' all paper task reset controls available');
  await ok((await page.locator('button[data-scope="paper-question"]').count())===85,tag+' all individual paper resets available');
  await widthCheck(page,tag+' expanded settings');
  // Learning-stage reset must not wipe the separate written application.
  await page.goto(BASE+'/index.html#/topic/1.1/2');
  await page.locator('.option').first().click();
  await ok((await page.locator('.option.chosen').count())===1,tag+' course check response saved');
  await page.goto(BASE+'/index.html#/settings');
  await page.locator('details.settings-group').nth(0).locator('summary').first().click();
  await page.locator('details.settings-group').nth(0).locator('details.settings-topic').first().locator('summary').first().click();
  page.once('dialog',d=>d.accept());
  await page.locator('button[data-scope="course-stage"][data-id="1.1"][data-extra="check"]').click();
  await page.goto(BASE+'/index.html#/topic/1.1/2');
  await ok((await page.locator('.option.chosen').count())===0,tag+' reset only knowledge checks');
  await page.goto(BASE+'/index.html#/topic/1.1/4');
  await ok((await page.locator('#answer-field').inputValue()).includes('structure and control'),tag+' check reset preserves the application draft');
  await page.goto(BASE+'/papers/review.html#/aat/1');
  await ok((await page.locator('details[data-question="aat:1(b)(ii)"] select').nth(1).inputValue())==='Decentralised',tag+' learning reset preserves exam-paper answers');

  await ok(issues.length===0,tag+' browser errors: '+issues.join('; '));
  console.log(tag+' PASSED');
  await context.close();
}
await browser.close();
console.log('Passed '+assertions+' '+engine.name()+' browser assertions across '+devices.length+' viewports.');
