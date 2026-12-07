import { chromium, firefox, webkit } from '@playwright/test';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const phase = process.argv[2] ?? 'before';
const out = resolve('qa/2026-12-06/developer-retest', phase);
mkdirSync(out, {recursive:true});
const port = 9193;
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['dist-server/main.mjs'], {env:{...process.env, PORT:String(port), RATE_BURST:'100000', RATE_PER_SEC:'100000'}, stdio:'pipe'});
const serverLog=[];
server.stdout.on('data',x=>serverLog.push(String(x)));
server.stderr.on('data',x=>serverLog.push(String(x)));
const result={phase,commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browsers:{},cases:[]};
try {
  for(let i=0;i<60;i++) { try { if((await fetch(`${base}/api/health`)).ok) break; }catch{} await new Promise(r=>setTimeout(r,100)); }
  for(const [name,type] of Object.entries({chromium,firefox,webkit})) {
    const browser=await type.launch();
    result.browsers[name]=browser.version();
    try {
      for(const colorScheme of ['light','dark']) {
        const page=await browser.newPage({viewport:{width:320,height:320},colorScheme,reducedMotion:'reduce'});
        page.setDefaultTimeout(8000);
        await page.goto(`${base}/#smil`);
        const dialog=page.locator('dialog');
        await dialog.waitFor({state:'visible'});
        const entry={id:'NFQA-001',browser:name,colorScheme};
        entry.metrics=await page.evaluate(()=>{
          const d=document.querySelector('dialog'), l=document.querySelector('.scale-options');
          return {dialog:d.getBoundingClientRect().toJSON(),list:l.getBoundingClientRect().toJSON(),clientHeight:l.clientHeight,scrollHeight:l.scrollHeight};
        });
        await page.screenshot({path:`${out}/NFQA-001-${name}-${colorScheme}.png`});
        await dialog.locator('[data-all]').focus();
        await page.keyboard.press('Tab');
        entry.focus=await page.evaluate(()=>({html:document.activeElement.outerHTML,rect:document.activeElement.getBoundingClientRect().toJSON()}));
        await page.screenshot({path:`${out}/NFQA-001-focus-${name}-${colorScheme}.png`});
        result.cases.push(entry);
        await page.close();
      }
      const page=await browser.newPage({viewport:{width:844,height:390},reducedMotion:'reduce'});
      await page.goto(`${base}/#smol`);
      await page.locator('dialog button[type=submit]').click();
      await page.locator('#toggleProfile').click();
      await page.locator('#side').waitFor({state:'visible'});
      const metrics=await page.evaluate(()=>Object.fromEntries(['panel','side','q-1'].map(id=>[id,document.getElementById(id).getBoundingClientRect().toJSON()])));
      result.cases.push({id:'NFQA-002',browser:name,metrics});
      await page.screenshot({path:`${out}/NFQA-002-${name}.png`});
      await page.close();
    } finally {await browser.close();}
  }
} finally {
  writeFileSync(`${out}/measurements.json`,JSON.stringify(result,null,2));
  writeFileSync(`${out}/server.log`,serverLog.join(''));
  server.kill();
}
console.log(JSON.stringify(result,null,2));
