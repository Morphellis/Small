const {chromium}=require('playwright');const fs=require('fs');const assert=require('assert/strict');
const base='http://127.0.0.1:9196',out='qa/2026-12-06/independent-retest2';
(async()=>{const browser=await chromium.launch();const results=[];
for(const height of [320,400,401,480,500,501,568])for(const large of [false,true]){
 const c=await browser.newContext({viewport:{width:320,height},colorScheme:'light',reducedMotion:'reduce'});const p=await c.newPage();p.setDefaultTimeout(7000);await p.goto(base+'/#smil');await p.locator('dialog').waitFor({state:'visible'});
 if(large)await p.addStyleTag({content:'.scale-picker h2{font-size:36px!important}.scale-picker p,.scale-picker label,.scale-picker button{font-size:24px!important;line-height:1.5!important}'});
 const metrics=await p.locator('.scale-options').evaluate(e=>({height:e.clientHeight,scrollHeight:e.scrollHeight,formHeight:e.closest('form').clientHeight,formOverflow:getComputedStyle(e.closest('form')).overflowY,dialog:e.closest('dialog').getBoundingClientRect().toJSON()}));
 await p.locator('dialog [data-tdr]').focus();await p.keyboard.press('Tab');await p.waitForTimeout(50);
 const focus=await p.locator('dialog input[value="L"]').evaluate(e=>{const r=e.getBoundingClientRect(),f=e.closest('form').getBoundingClientRect(),l=e.closest('.scale-options').getBoundingClientRect();return {active:document.activeElement===e,rect:r.toJSON(),visible:r.top>=Math.max(f.top,l.top)&&r.bottom<=Math.min(f.bottom,l.bottom),formScroll:e.closest('form').scrollTop}});
 if(height===320||large)await p.screenshot({path:`${out}/picker-320x${height}-${large?'large':'normal'}.png`});
 results.push({height,large,metrics,focus});await c.close();
}
fs.writeFileSync(out+'/picker-boundaries.json',JSON.stringify(results,null,2));console.log(results.map(r=>({height:r.height,large:r.large,listHeight:r.metrics.height,focus:r.focus.visible})));await browser.close()})();

