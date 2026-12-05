import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const BASE=process.env.BASE_URL||'http://127.0.0.1:8787';
const devices=[
  {name:'Android small phone',viewport:{width:320,height:700},isMobile:true,hasTouch:true,deviceScaleFactor:2},
  {name:'Android typical phone',viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2.625},
  {name:'iPhone-sized phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3},
  {name:'Tablet',viewport:{width:768,height:1024},isMobile:true,hasTouch:true,deviceScaleFactor:2},
  {name:'Laptop',viewport:{width:1366,height:768},isMobile:false,hasTouch:false,deviceScaleFactor:1}
];
const browser=await chromium.launch({headless:true});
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
  const input=section.locator('textarea[data-draft]');
  await input.fill('A company is separate from its owners; a sole trader is not.');
  await ok((await input.inputValue()).includes('sole trader'),tag+' typing must work');
  await section.locator('details.reveal summary').click();
  await ok(await section.locator('.answer').isVisible(),tag+' model answer reveals');
  const responseBounds=await section.locator('.response-pane').boundingBox();
  const modelBounds=await section.locator('.model-pane').boundingBox();
  if(config.viewport.width>=860){
    await ok(modelBounds.x>responseBounds.x+responseBounds.width-10,tag+' desktop panes appear side by side');
  }else{
    await ok(modelBounds.y>=responseBounds.y+responseBounds.height-10,tag+' phone panes stack');
  }
  const textSize=await input.evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
  await ok(textSize>=16,tag+' textarea needs 16px for comfortable phone use');
  const jump=page.locator('button[data-jump-id="q-aat-1-e-i-"]');
  await jump.click();
  await ok(await page.locator('details[data-question="aat:1(e)(i)"]').evaluate(el=>el.open),tag+' quick question navigation opens target');
  await widthCheck(page,tag+' after quick jump');
  await page.reload();
  await page.locator('details.question').first().waitFor();
  await ok((await page.locator('textarea[data-draft="aat:1(a)"]').inputValue()).includes('separate from its owners'),tag+' answer persists on reload');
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
  await ok(issues.length===0,tag+' browser errors: '+issues.join('; '));
  console.log(tag+' PASSED');
  await context.close();
}
await browser.close();
console.log('Passed '+assertions+' browser assertions across '+devices.length+' viewports.');
