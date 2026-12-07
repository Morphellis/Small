import {test,expect} from './fixtures';

for(const theme of ['light','dark'] as const) for(const [width,height] of [[360,800],[375,667],[390,844],[412,915],[430,932]]) {
  for(const id of ['smol','smil','mmil']) test(`NFQA-004/005 stable question ${id} ${width} ${theme}`,async({page},info)=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
    const measurements=[];
    await page.goto(`/#${id}`);
    await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
    for(const all of [false,true]) {
      if(all) {
        await page.locator('#headerTools summary').click();
        await page.removeLocatorHandler(page.getByRole('dialog',{name:'Выберите значимые шкалы'}));
        await page.locator('#chooseScales').click();
        await page.getByRole('button',{name:'Выбрать все',exact:true}).click();
        await page.getByRole('button',{name:'Продолжить',exact:true}).click();
      }
      await page.locator('#keyBtn').click();
      for(const n of [11,37]) {
        const q=page.locator(`#q-${n}`);
        await q.locator('button[data-a="Y"]').scrollIntoViewIfNeeded();
        const geometry=()=>q.evaluate(e=>{
          const r=e.getBoundingClientRect(),text=e.querySelector('.q-text')!.getBoundingClientRect(),buttons=e.querySelector('.q-btns')!.getBoundingClientRect();
          return {buttonOffset:buttons.top-r.top,textTop:text.top,textBottom:text.bottom,panelBottom:document.querySelector('#panel')!.getBoundingClientRect().bottom};
        });
        const before=await geometry();
        // Includes answer/change/removal, and delayed server feedback.
        await page.route(`**/api/questionnaire/${id}/score`,async route=>{await new Promise(r=>setTimeout(r,150));await route.continue();});
        for(const answer of ['N','Y','Y']) {
          await q.locator(`button[data-a="${answer}"]`).click();
          await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
          const after=await geometry();
          expect(Math.abs(after.buttonOffset-before.buttonOffset)).toBeLessThan(1);
          expect(after.textTop).toBeGreaterThanOrEqual(after.panelBottom-1);
          expect(after.textBottom).toBeLessThan(height);
          measurements.push({id,all,n,answer,before,after});
        }
        await page.unroute(`**/api/questionnaire/${id}/score`);
      }
    }
    await info.attach('geometry',{body:JSON.stringify(measurements,null,2),contentType:'application/json'});
    if(width===375) await page.screenshot({path:info.outputPath(`AFTER-${theme}.png`)});
  });
  test(`NFQA-006/007 bars ${width} ${theme}`,async({page},info)=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
    const measurements=[];
    for(const id of ['smol','smil','mmil']) {
      await page.goto(`/#${id}`);
      await page.locator('#q-11 button[data-a="N"]').click();
      await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
      await page.locator('#toggleProfile').click();
      await page.locator('#view-bars').click();
      for(const expanded of [false,true]) {
        if(expanded) await page.locator('#sideExpand').click();
        const result=await page.locator('#bars').evaluate(root=>{
          const clip=document.querySelector('#sideContent')!.getBoundingClientRect();
          const rgb=(s:string)=>s.match(/[\d.]+/g)!.map(Number).slice(0,3);
          const lum=(c:number[])=>c.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
          const bg=rgb(getComputedStyle(document.querySelector('#side')!).backgroundColor);
          return [...root.querySelectorAll<HTMLElement>('.bar-row[data-s]')].map(row=>{
            const label=row.querySelector<HTMLElement>('.bar-name')!,val=row.querySelector<HTMLElement>('.bar-val')!;
            const range=document.createRange();range.selectNodeContents(val);
            const rect=range.getBoundingClientRect();
            let opacity=1;for(let el:HTMLElement|null=label;el;el=el.parentElement)opacity*=Number(getComputedStyle(el).opacity);
            const color=rgb(getComputedStyle(label).color).map((v,i)=>v*opacity+bg[i]*(1-opacity));
            const a=lum(color),b=lum(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
            return {scale:row.dataset.s,ratio,left:rect.left,right:rect.right,clipLeft:clip.left,clipRight:clip.right};
          });
        });
        for(const row of result){expect(Number(row.right.toFixed(3))).toBeLessThanOrEqual(Number(row.clipRight.toFixed(3)));expect(Number(row.left.toFixed(3))).toBeGreaterThanOrEqual(Number(row.clipLeft.toFixed(3)));expect(row.ratio).toBeGreaterThanOrEqual(4.5);}
        measurements.push({id,expanded,result});
      }
    }
    const stressResults=[];
    // Layout stress only: synthetic signed two-digit deltas do not enter scoring.
    for(const delta of ['+99','−99']) {
      await page.locator('.bar-val').first().evaluate((e,delta)=>{e.innerHTML='≈−125<small>'+delta+'</small>';},delta);
      const stress=await page.locator('.bar-val').first().evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);return {right:r.getBoundingClientRect().right,clip:e.closest('.side-content')!.getBoundingClientRect().right};});
      stressResults.push({delta,...stress});
      expect(Number(stress.right.toFixed(3))).toBeLessThanOrEqual(Number(stress.clip.toFixed(3)));
    }
    await page.locator('#side').evaluate(e=>e.setAttribute('data-stale','true'));
    expect(await page.locator('#chartWrap').evaluate(e=>getComputedStyle(e).opacity)).toBe('1');
    await info.attach('bars',{body:JSON.stringify({measurements,stressResults},null,2),contentType:'application/json'});
    if(width===390) await page.screenshot({path:info.outputPath(`bars-${theme}.png`)});
  });
}

test('test dropdown: keyboard, dismissal, short viewport, all tests and independent progress',async({page})=>{
  await page.setViewportSize({width:375,height:667});
  await page.goto('/#smol');
  await page.locator('#q-11 button[data-a="N"]').click();
  const trigger=page.locator('.test-trigger');
  await trigger.focus();await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-test="smol"]')).toBeFocused();
  await page.keyboard.press('End');await expect(page.locator('[data-test="luscher"]')).toBeFocused();
  await page.keyboard.press('Home');await expect(page.locator('[data-test="smol"]')).toBeFocused();
  await page.keyboard.press('Escape');await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  await trigger.click();await page.locator('.q-text').first().click();
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  await page.setViewportSize({width:320,height:320});
  for(const id of ['smil','mmil','luscher8','luscher','smol']) {
    await trigger.click();
    const option=page.locator(`[data-test="${id}"]`);await option.scrollIntoViewIfNeeded();
    await expect(option).toBeInViewport({ratio:1});
    await option.focus();await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    if(['smil','mmil'].includes(id)) await page.locator('#q-1 button[data-a="Y"]').click();
    else if(id.startsWith('luscher')) await expect(page.locator('.q')).toHaveCount(0);
  }
  await expect(page.locator('#q-11 button[data-a="N"]')).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await expect(page.locator('#q-11 button[data-a="N"]')).toHaveAttribute('aria-pressed','true');
});
