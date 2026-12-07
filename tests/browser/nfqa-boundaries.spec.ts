import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';

const sizes=[...[320,400,401,480,500,501,568,640].map(height=>[320,height]),[375,568],[390,844],[768,1024],[1440,900]];
const enlarged='.scale-picker h2{font-size:36px!important}.scale-picker p,.scale-picker label,.scale-picker button{font-size:24px!important;line-height:1.5!important}';

for(const [width,height] of sizes) for(const theme of ['light','dark'] as const) for(const large of [false,true]) {
  test(`NFQA-001 границы ${width}×${height} ${theme} ${large?'200%':'100%'}`,async({page},info)=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
    await page.goto('/#smil');
    const dialog=page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    if(large)await page.addStyleTag({content:enlarged});
    const measurements=await dialog.evaluate(d=>{
      const list=d.querySelector<HTMLElement>('.scale-options')!,form=d.querySelector('form')!;
      return {listHeight:list.clientHeight,scrollHeight:list.scrollHeight,formOverflow:getComputedStyle(form).overflowY,dialog:d.getBoundingClientRect().toJSON(),form:form.getBoundingClientRect().toJSON()};
    });
    await writeFile(info.outputPath('measurements.json'),JSON.stringify({width,height,theme,large,measurements},null,2));
    expect(measurements.listHeight).toBeGreaterThan(0);
    expect(measurements.formOverflow).toBe('auto');
    expect(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth)).toBe(true);
    await dialog.locator('[data-tdr]').focus();
    const values=await dialog.getByRole('checkbox').evaluateAll(inputs=>inputs.map(i=>(i as HTMLInputElement).value));
    for(const value of values){
      await page.keyboard.press('Tab');
      await expect.poll(()=>page.evaluate(value=>{
        const input=document.activeElement as HTMLInputElement;
        if(input?.type!=='checkbox'||input.value!==value)return false;
        const r=input.getBoundingClientRect(),f=input.closest('form')!.getBoundingClientRect();
        return input.matches(':focus-visible') && getComputedStyle(input).outlineStyle!=='none' && r.top>=f.top && r.bottom<=f.bottom && r.left>=f.left && r.right<=f.right;
      },value)).toBe(true);
    }
    const actions=[];
    for(const selector of ['[data-all]','[data-tdr]','[data-cancel]','[type="submit"]']){
      const button=dialog.locator(selector);
      await button.evaluate(e=>e.scrollIntoView({block:'center'}));
      await expect(button).toBeInViewport({ratio:1});
      const label=await button.evaluate(e=>{
        const range=document.createRange();range.selectNodeContents(e);
        const b=e.getBoundingClientRect();
        return {fits:e.scrollWidth<=e.clientWidth && e.scrollHeight<=e.clientHeight,textFits:[...range.getClientRects()].every(r=>r.left>=b.left && r.right<=b.right && r.top>=b.top && r.bottom<=b.bottom)};
      });
      expect(label).toEqual({fits:true,textFits:true});
      actions.push({selector,rect:await button.boundingBox(),label});
    }
    await writeFile(info.outputPath('actions.json'),JSON.stringify(actions,null,2));
    if(width===320 && height===480 && large) await page.screenshot({path:info.outputPath('NFQA-001-actions.png')});
    const all=dialog.locator('[data-all]');
    await all.click();await all.click();
    await dialog.getByRole('button',{name:'Продолжить'}).click();
    await expect(dialog.getByRole('alert')).toBeInViewport();
    expect(await dialog.locator('.scale-options').evaluate(e=>e.clientHeight)).toBeGreaterThan(0);
    if(width===320 && [400,401,480,501,568].includes(height) && large) await page.screenshot({path:info.outputPath('NFQA-001-boundary.png')});
    await dialog.locator('[data-tdr]').click();
    await expect(dialog.locator('input:checked')).toHaveCount(5);
    await dialog.getByRole('button',{name:'Продолжить'}).click();
    await expect(dialog).not.toBeVisible();
  });
}
