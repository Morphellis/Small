import {test,expect} from './fixtures';

test('SMIL marks follow threshold crossings in table and bars, and disappear when goals are lost',async({page},info)=>{
 await page.setViewportSize({width:1920,height:1080});
 const values:{[key:string]:number}={L:0,F:50,'7':94,'2':104};
 await page.route('**/api/questionnaire/smil/score',async route=>{const response=await route.fetch(),body=await response.json();Object.assign(body.profile.t,values);for(const s of Object.keys(values))body.profile.extrapolated[s]=false;await route.fulfill({response,json:body});});
 await page.goto('/#smil');await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
 const table=(s:string)=>page.locator(`#scoreBody tr[data-s="${s}"] .scale-goal`);
 const bars=(s:string)=>page.locator(`#bars .bar-row[data-s="${s}"] .scale-goal`);
 for(const s of ['L','F'])await expect(table(s)).toHaveClass(/success/);
 for(const s of ['2','7'])await expect(table(s)).toHaveCount(0);
 const update=async(answer:'Y'|'N')=>{const done=page.waitForResponse(r=>r.url().endsWith('/smil/score'));await page.locator(`#q-1 button[data-a=${answer}]`).click();await done;await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');};
 values['7']=95;values['2']=105;await update('Y');
 for(const s of ['2','7'])await expect(table(s)).toHaveClass(/success/);
 await page.locator('#view-bars').click();for(const s of ['L','F','2','7'])await expect(bars(s)).toHaveClass(/success/);
 await page.locator('#side').screenshot({path:info.outputPath('smil-goals-synthetic.png')});
 values.L=50.01;values.F=75;values['7']=94.99;values['2']=104.99;await update('N');
 for(const s of ['L','F'])await expect(bars(s)).toHaveClass(/warning/);for(const s of ['2','7'])await expect(bars(s)).toHaveCount(0);
 values.L=75.01;values.F=80;await update('Y');for(const s of ['L','F'])await expect(bars(s)).toHaveClass(/error/);
 await page.locator('#view-table').click();for(const s of ['L','F'])await expect(table(s)).toHaveClass(/error/);for(const s of ['2','7'])await expect(table(s)).toHaveCount(0);
 await expect(page.locator('.training-goals')).toHaveCount(0);
});

for(const id of ['smol','mmil'])test(`${id}: SMIL target markers are not introduced`,async({page})=>{
 await page.goto(`/#${id}`);await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');await expect(page.locator('.scale-goal,.training-goals')).toHaveCount(0);await page.locator('#view-bars').click();await expect(page.locator('.scale-goal')).toHaveCount(0);
});

for(const id of ['smol','smil','mmil'])test(`${id}: L/F directions are non-scoring and circle items remain excluded`,async({page,request})=>{
 await page.goto(`/#${id}`);
 await page.locator('#headerTools summary').click();await page.removeLocatorHandler(page.getByRole('dialog',{name:'Выберите значимые шкалы'}));await page.locator('#chooseScales').click();
 const dialog=page.getByRole('dialog');for(const box of await dialog.getByRole('checkbox').all())await box.uncheck();for(const s of ['L','F'])await dialog.locator(`input[value=${s}]`).check();await dialog.getByRole('button',{name:'Продолжить'}).click();
 const data=await(await request.get(`/api/questionnaire/${id}/keys?scales=L,F`)).json();await page.locator('#keyBtn').click();
 const last=data.keys.findLastIndex((keys:unknown[])=>keys.length>0);const keys=data.keys[last] as {scale:string;answer:'Y'|'N'}[];
 for(const key of keys){const expected=key.answer==='Y'?'N':'Y';await expect(page.locator(`#q-${last+1} .q-key .tag[data-answer=${expected}][data-goal=hold]`)).toContainText('Чтобы НЕ повышать');await expect(page.locator(`#q-${last+1} button[data-a=${expected}]`)).toHaveClass(/scores-key/);}
 if(id==='smil'){await expect(page.locator('#q-14 .q-key .tag')).toHaveCount(0);await expect(page.locator('#q-14 .scores-key')).toHaveCount(0);}
});

for(const width of [320,390,1920])for(const colorScheme of ['light','dark'] as const)test(`SMIL badges remain inside table/bars ${width} ${colorScheme}`,async({page},info)=>{
 await page.setViewportSize({width,height:width===1920?1080:844});await page.emulateMedia({colorScheme,reducedMotion:'reduce'});
 await page.route('**/api/questionnaire/smil/score',async route=>{const response=await route.fetch(),body=await response.json();Object.assign(body.profile.t,{L:40,F:76,'7':95,'2':105});await route.fulfill({response,json:body});});
 await page.goto('/#smil');await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');if(width<=1000)await page.locator('#toggleProfile').click();
 for(const view of ['table','bars']){await page.locator(`#view-${view}`).click();const data=await page.locator(view==='table'?'#tableWrap':'#bars').evaluate(root=>{const clip=document.querySelector('#sideContent')!.getBoundingClientRect();return [...root.querySelectorAll('.scale-goal')].map(e=>({rect:e.getBoundingClientRect().toJSON(),left:clip.left,right:clip.right,label:e.getAttribute('aria-label')}));});expect(data).toHaveLength(4);for(const e of data){expect(e.rect.left).toBeGreaterThanOrEqual(e.left-.1);expect(e.rect.right).toBeLessThanOrEqual(e.right+.1);expect(e.label).toBeTruthy();}}
 if(width===390)await page.screenshot({path:info.outputPath(`smil-badges-${colorScheme}.png`)});
});
