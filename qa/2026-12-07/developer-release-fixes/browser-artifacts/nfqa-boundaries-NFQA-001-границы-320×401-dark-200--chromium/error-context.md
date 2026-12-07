# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: nfqa-boundaries.spec.ts >> NFQA-001 границы 320×401 dark 200%
- Location: tests\browser\nfqa-boundaries.spec.ts:8:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('dialog')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('dialog') with timeout 5000ms
  - waiting for getByRole('dialog')

```

```yaml
- contentinfo:
  - group: Перенести прогресс на другое устройство
  - text: © 2026 «Одиночная палата». Все права защищены. Копирование кода, оформления и текстов сайта без письменного разрешения запрещено.
- alert:
  - paragraph: Не удалось открыть СМИЛ. Проверьте соединение и попробуйте ещё раз.
  - button "Повторить"
  - button "Обновить страницу"
```

# Test source

```ts
  1  | import {test,expect} from '@playwright/test';
  2  | import {writeFile} from 'node:fs/promises';
  3  | 
  4  | const sizes=[...[320,400,401,480,500,501,568,640].map(height=>[320,height]),[375,568],[390,844],[768,1024],[1440,900]];
  5  | const enlarged='.scale-picker h2{font-size:36px!important}.scale-picker p,.scale-picker label,.scale-picker button{font-size:24px!important;line-height:1.5!important}';
  6  | 
  7  | for(const [width,height] of sizes) for(const theme of ['light','dark'] as const) for(const large of [false,true]) {
  8  |   test(`NFQA-001 границы ${width}×${height} ${theme} ${large?'200%':'100%'}`,async({page},info)=>{
  9  |     await page.setViewportSize({width,height});
  10 |     await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
  11 |     await page.goto('/#smil');
  12 |     const dialog=page.getByRole('dialog');
> 13 |     await expect(dialog).toBeVisible();
     |                          ^ Error: expect(locator).toBeVisible() failed
  14 |     if(large)await page.addStyleTag({content:enlarged});
  15 |     const measurements=await dialog.evaluate(d=>{
  16 |       const list=d.querySelector<HTMLElement>('.scale-options')!,form=d.querySelector('form')!;
  17 |       return {listHeight:list.clientHeight,scrollHeight:list.scrollHeight,formOverflow:getComputedStyle(form).overflowY,dialog:d.getBoundingClientRect().toJSON(),form:form.getBoundingClientRect().toJSON()};
  18 |     });
  19 |     await writeFile(info.outputPath('measurements.json'),JSON.stringify({width,height,theme,large,measurements},null,2));
  20 |     expect(measurements.listHeight).toBeGreaterThan(0);
  21 |     expect(measurements.formOverflow).toBe('auto');
  22 |     expect(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth)).toBe(true);
  23 |     await dialog.locator('[data-tdr]').focus();
  24 |     const values=await dialog.getByRole('checkbox').evaluateAll(inputs=>inputs.map(i=>(i as HTMLInputElement).value));
  25 |     for(const value of values){
  26 |       await page.keyboard.press('Tab');
  27 |       await expect.poll(()=>page.evaluate(value=>{
  28 |         const input=document.activeElement as HTMLInputElement;
  29 |         if(input?.type!=='checkbox'||input.value!==value)return false;
  30 |         const r=input.getBoundingClientRect(),f=input.closest('form')!.getBoundingClientRect();
  31 |         return input.matches(':focus-visible') && getComputedStyle(input).outlineStyle!=='none' && r.top>=f.top && r.bottom<=f.bottom && r.left>=f.left && r.right<=f.right;
  32 |       },value)).toBe(true);
  33 |     }
  34 |     const actions=[];
  35 |     for(const selector of ['[data-all]','[data-tdr]','[data-cancel]','[type="submit"]']){
  36 |       const button=dialog.locator(selector);
  37 |       await button.evaluate(e=>e.scrollIntoView({block:'center'}));
  38 |       await expect(button).toBeInViewport({ratio:1});
  39 |       const label=await button.evaluate(e=>{
  40 |         const range=document.createRange();range.selectNodeContents(e);
  41 |         const b=e.getBoundingClientRect();
  42 |         return {fits:e.scrollWidth<=e.clientWidth && e.scrollHeight<=e.clientHeight,textFits:[...range.getClientRects()].every(r=>r.left>=b.left && r.right<=b.right && r.top>=b.top && r.bottom<=b.bottom)};
  43 |       });
  44 |       expect(label).toEqual({fits:true,textFits:true});
  45 |       actions.push({selector,rect:await button.boundingBox(),label});
  46 |     }
  47 |     await writeFile(info.outputPath('actions.json'),JSON.stringify(actions,null,2));
  48 |     if(width===320 && height===480 && large) await page.screenshot({path:info.outputPath('NFQA-001-actions.png')});
  49 |     const all=dialog.locator('[data-all]');
  50 |     await all.click();await all.click();
  51 |     await dialog.getByRole('button',{name:'Продолжить'}).click();
  52 |     await expect(dialog.getByRole('alert')).toBeInViewport();
  53 |     expect(await dialog.locator('.scale-options').evaluate(e=>e.clientHeight)).toBeGreaterThan(0);
  54 |     if(width===320 && [400,401,480,501,568].includes(height) && large) await page.screenshot({path:info.outputPath('NFQA-001-boundary.png')});
  55 |     await dialog.locator('[data-tdr]').click();
  56 |     await expect(dialog.locator('input:checked')).toHaveCount(5);
  57 |     await dialog.getByRole('button',{name:'Продолжить'}).click();
  58 |     await expect(dialog).not.toBeVisible();
  59 |   });
  60 | }
  61 | 
```