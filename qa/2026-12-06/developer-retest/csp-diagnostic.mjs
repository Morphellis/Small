import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {writeFileSync} from 'node:fs';
const base='http://127.0.0.1:9194';
const server=spawn(process.execPath,['dist-server/main.mjs'],{env:{...process.env,PORT:'9194'},stdio:'ignore'});
const events=[];
let browser;
try{
  for(let i=0;i<60;i++){try{if((await fetch(`${base}/api/health`)).ok)break;}catch{} await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch();
  const page=await browser.newPage();
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Audits.enable');await cdp.send('Network.enable');
  for(const event of ['Audits.issueAdded','Network.loadingFailed']) cdp.on(event,data=>events.push({event,data}));
  page.on('console',message=>events.push({event:'console',type:message.type(),text:message.text()}));
  page.on('requestfailed',request=>events.push({event:'requestfailed',url:request.url(),failure:request.failure()}));
  await page.route('**/acceptance-frame',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><iframe src="${base}/#smol"></iframe>`}));
  await page.goto(`${base}/acceptance-frame`);
  await page.frameLocator('iframe').locator('#progressText').waitFor();
  events.push({event:'same-origin-pass'});
  await page.goto('http://localhost:9194/acceptance-frame');
  await page.screenshot({path:'qa/2026-12-06/developer-retest/csp-chromium-blocked.png'});
  events.push({event:'frames',urls:page.frames().map(f=>f.url())});
}finally{
  writeFileSync('qa/2026-12-06/developer-retest/csp-chromium-diagnostic.json',JSON.stringify(events,null,2));
  console.log(JSON.stringify(events,null,2));
  await browser?.close();server.kill();
}
