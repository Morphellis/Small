import fs from 'node:fs';
import {test,expect} from './fixtures';
test.use({hasTouch:true});

for(const scale of ['F','L'])for(const width of [375,390])for(const theme of ['light','dark'] as const)
test(`real SMIL ${scale} profile, touch explanations ${width} ${theme}`,async({page,request},info)=>{
  const fixture=JSON.parse(fs.readFileSync(`qa/2026-12-07/release-review/fixtures/smil-${scale==='F'?'F76':'L73'}.progress.json`,'utf8'));
  await page.setViewportSize({width,height:width===375?667:844});
  await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
  await page.addInitScript(saved=>localStorage.setItem('smil-trainer-v1',JSON.stringify(saved)),fixture.entries['smil-trainer-v1']);
  const response=page.waitForResponse(r=>r.url().endsWith('/smil/score'));
  await page.goto('/#smil');
  // Trigger the normal initial-scale handler before awaiting the completed server profile.
  await expect(page.locator('#q-1')).toBeVisible();
  const body=await(await response).json();
  expect(body.profile.answered).toBe(566);
  expect(body.profile.t[scale]).toBe(scale==='F'?76:73);
  expect(body.profile.validity.valid).toBe(scale==='F');
  await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
  await expect(page.locator('#validitySum .vt')).toHaveText(scale==='F'?'Достоверен':'Недостоверен');
  await page.locator('#toggleProfile').click();
  await page.locator('#sideExpand').click();
  for(const view of ['table','bars']){
    await page.locator(`#view-${view}`).click();
    // Includes the green mark on the other control scale, not only warning/error.
    for(const s of [scale,scale==='F'?'L':'F']){
    const mark=page.locator(view==='table'?`#scoreBody tr[data-s=${s}] .scale-goal`:`#bars .bar-row[data-s=${s}] .scale-goal`);
    await expect(mark).toHaveAttribute('aria-label',/учебн/);
    await expect(mark).not.toHaveAttribute('aria-label',/Тест недействителен|Скоро тест/);
    await mark.tap();
    const tip=page.getByRole('region',{name:'Пояснение отметки'});
    await expect(tip).toBeVisible();
    await expect(tip).toContainText('Достоверность профиля указана в общем результате.');
    const box=(await tip.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);
    expect(box.y).toBeGreaterThanOrEqual(0);expect(box.y+box.height).toBeLessThanOrEqual(width===375?667:844);
    await page.screenshot({path:info.outputPath(`${scale}-mark-${s}-${view}-${theme}-after.png`)});
    await tip.getByRole('button',{name:'Закрыть'}).click();
    await expect(tip).toBeHidden();await expect(mark).toBeFocused();
    await mark.press('Enter');await expect(tip).toBeVisible();
    await page.keyboard.press('Escape');await expect(tip).toBeHidden();await expect(mark).toBeFocused();
    }
  }
  await page.locator('#sideClose').click();
  // Both replacement and removal are calculated by the real API, not route.fulfill.
  const keys=await(await request.get(`/api/questionnaire/smil/keys?scales=${scale}`)).json();
  const index=keys.keys.findIndex((list:{scale:string;answer:string}[],i:number)=>list.some(k=>k.scale===scale&&k.answer===fixture.entries['smil-trainer-v1'].answers[i]));
  expect(index).toBeGreaterThanOrEqual(0);
  const original=fixture.entries['smil-trainer-v1'].answers[index];
  const next=original==='Y'?'N':'Y';
  for(const [i,choice] of [next,original,original].entries()){
    const scored=page.waitForResponse(r=>r.url().endsWith('/smil/score'));
    await page.locator(`#q-${index+1} button[data-a=${choice}]`).click();
    const result=await(await scored).json();
    await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
    expect(result.profile.answered).toBe(i===2?565:566);
    expect(result.profile.t[scale]).toBe(i===1?body.profile.t[scale]:scale==='F'?73:70);
    if(i<2)await expect(page.locator('#validitySum .vt')).toHaveText(result.profile.validity.valid?'Достоверен':'Недостоверен');
  }
  await info.attach('real-profile',{body:JSON.stringify(body,null,2),contentType:'application/json'});
});

for(const id of ['smol','smil','mmil'])for(const width of [375,390])
test(`${id} empty guidance is neutral and updates ${width}`,async({page,request})=>{
  await page.setViewportSize({width,height:width===375?667:844});
  await page.goto(`/#${id}`);await page.locator('#keyBtn').click();
  await expect(page.locator('.q-key.is-empty').first()).toBeVisible();
  const data=await(await request.get(`/api/questionnaire/${id}/keys?scales=L,F,K,2,7`)).json();
  const index=data.keys.findIndex((k:unknown[])=>k.length===0);
  const empty=page.locator(`#q-${index+1} .q-key`);
  await expect(empty).toHaveClass(/is-empty/);await expect(empty.locator('.key-label')).toHaveCount(0);
  expect(await empty.evaluate(e=>getComputedStyle(e).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  await expect(page.locator('.q-key:not(.is-empty) .tag').first()).toContainText('ответьте');
  await page.locator('#headerTools summary').click();
  await page.removeLocatorHandler(page.getByRole('dialog',{name:'Выберите значимые шкалы'}));
  await page.locator('#chooseScales').click();
  await page.locator('.scale-picker [data-all]').click();
  const selected=await page.locator('.scale-picker input:checked').evaluateAll(els=>els.map(e=>(e as HTMLInputElement).value).join(','));
  await page.locator('.scale-picker button[type=submit]').click();
  const all=await(await request.get(`/api/questionnaire/${id}/keys?scales=${selected}`)).json();
  const changed=data.keys.findIndex((k:unknown[],i:number)=>!k.length&&all.keys[i].length);
  expect(changed).toBeGreaterThanOrEqual(0);
  await expect(page.locator(`#q-${changed+1} .q-key`)).not.toHaveClass(/is-empty/);
  await expect(page.locator(`#q-${changed+1} .q-key .tag`).first()).toContainText('ответьте');
});
