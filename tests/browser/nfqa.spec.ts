import {test,expect} from '@playwright/test';

for(const colorScheme of ['light','dark'] as const) for(const largeText of [false,true]) test(`NFQA-001 320×320 ${colorScheme} text=${largeText?'200%':'100%'}`,async({page},info)=>{
  await page.setViewportSize({width:320,height:320});
  await page.emulateMedia({colorScheme,reducedMotion:'reduce'});
  await page.goto('/#smil');
  const dialog=page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  if(largeText) await page.addStyleTag({content:'.scale-picker h2{font-size:36px!important}.scale-picker p,.scale-picker label,.scale-picker button{font-size:24px!important;line-height:1.5!important}'});
  expect(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  expect(await dialog.locator('.scale-options').evaluate(e=>e.clientHeight)).toBeGreaterThan(0);
  await dialog.locator('[data-all]').focus();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button',{name:'ТДР',exact:true})).toBeFocused();
  for(const input of await dialog.getByRole('checkbox').all()) {
    await page.keyboard.press('Tab');
    await expect(input).toBeFocused();
    await expect(input).toBeInViewport({ratio:1});
    const focus=await input.evaluate(e=>{
      const r=e.getBoundingClientRect(),f=e.closest('form')!.getBoundingClientRect();
      return {inside:r.top>=f.top && r.bottom<=f.bottom,visible:e.matches(':focus-visible'),outline:getComputedStyle(e).outlineStyle};
    });
    expect(focus.inside).toBe(true);expect(focus.visible).toBe(true);expect(focus.outline).not.toBe('none');
  }
  await page.screenshot({path:info.outputPath('NFQA-001-focus.png')});
  for(const input of await dialog.getByRole('checkbox').all()) await input.uncheck();
  await dialog.getByRole('button',{name:'Продолжить'}).click();
  await expect(dialog.getByRole('alert')).toBeInViewport();
  await page.screenshot({path:info.outputPath('NFQA-001-empty-error.png')});
  await expect(dialog).toBeVisible();
  await dialog.locator('input[value="L"]').check();
  await dialog.getByRole('button',{name:'Продолжить'}).click();
  await expect(dialog).not.toBeVisible();
  const reopen=async()=>{
    await page.locator('#headerTools summary').click();
    await page.getByRole('button',{name:'Выбрать значимые шкалы',exact:true}).click();
  };
  await reopen();
  await dialog.locator('input[value="L"]').uncheck();
  await dialog.locator('input[value="3"]').check();
  await dialog.getByRole('button',{name:'Отмена',exact:true}).click();
  await expect(page.locator('#headerTools summary')).toBeFocused();
  await reopen();
  await expect(dialog.locator('input:checked')).toHaveCount(1);
  await expect(dialog.locator('input[value="L"]')).toBeChecked();
  await dialog.locator('input[value="3"]').check();
  await page.keyboard.press('Escape');
  await reopen();
  await expect(dialog.locator('input:checked')).toHaveCount(1);
  await page.screenshot({path:info.outputPath('NFQA-001-after.png')});
});

test('NFQA-001: выбор сохраняется отдельно для трёх опросников',async({page})=>{
  const saved={smol:'L',smil:'3',mmil:'9'};
  for(const [id,scale] of Object.entries(saved)) {
    await page.goto(`/#${id}`);
    const dialog=page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    for(const input of await dialog.getByRole('checkbox').all()) await input.uncheck();
    await dialog.locator(`input[value="${scale}"]`).check();
    await dialog.getByRole('button',{name:'Продолжить'}).click();
  }
  for(const [id,scale] of Object.entries(saved)) {
    await page.goto(`/#${id}`);
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await page.locator('#headerTools summary').click();
    await page.getByRole('button',{name:'Выбрать значимые шкалы',exact:true}).click();
    const dialog=page.getByRole('dialog');
    await expect(dialog.locator('input:checked')).toHaveCount(1);
    await expect(dialog.locator(`input[value="${scale}"]`)).toBeChecked();
    await dialog.getByRole('button',{name:'Отмена',exact:true}).click();
  }
});

for(const id of ['smol','smil','mmil']) for(const [width,height] of [[320,568],[390,844],[768,1024],[1440,900]]) test(`NFQA-002 regression ${id} ${width}×${height}`,async({page})=>{
  await page.setViewportSize({width,height});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(`/#${id}`);
  await page.getByRole('dialog').getByRole('button',{name:'Продолжить'}).click();
  await page.locator('#q-1 button[data-a="Y"]').click();
  await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
  if(width<=1000) await page.locator('#toggleProfile').click();
  for(const view of ['table','bars','chart']) {
    await page.locator(`#side [data-view="${view}"]`).click();
    await expect(page.locator(view==='table'?'#tableWrap':view==='bars'?'#bars':'#chart')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  if(width<=1000){
    await page.keyboard.press('Escape');
    await expect(page.locator('#toggleProfile')).toBeFocused();
    await page.locator('#toggleProfile').click();
    await page.locator('#q-1 button[data-a="N"]').focus();
    await expect(page.locator('#side')).not.toBeVisible();
  }
  await page.locator('#q-1 button[data-a="N"]').click();
  await expect(page.locator('#q-1 button[data-a="N"]')).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await expect(page.locator('#q-1 button[data-a="N"]')).toHaveAttribute('aria-pressed','true');
});

for(const id of ['smol','smil','mmil']) for(const view of ['table','bars','chart']) test(`NFQA-002 ${id} ${view}: ответ и результат доступны в landscape`,async({page},info)=>{
  await page.setViewportSize({width:844,height:390});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(`/#${id}`);
  await page.getByRole('dialog').getByRole('button',{name:'Продолжить'}).click();
  await page.locator('#toggleProfile').click();
  await expect(page.locator('#q-1 .q-text')).toBeInViewport({ratio:1});
  await expect(page.locator('#q-1 .q-btns')).toBeInViewport({ratio:1});
  await page.locator(`#side [data-view="${view}"]`).click();
  const q=page.locator('#q-11');
  await q.locator('button[data-a="N"]').click();
  await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
  await expect(page.locator('#layout')).toHaveClass(/comparison/);
  await q.locator('.q-text').scrollIntoViewIfNeeded();
  await expect(q.locator('.q-text')).toBeInViewport({ratio:1});
  const qr=(await q.boundingBox())!,sr=(await page.locator('#side').boundingBox())!;
  expect(qr.x+qr.width).toBeLessThanOrEqual(sr.x);
  await expect(page.locator('#side')).toBeInViewport();
  await page.screenshot({path:info.outputPath('NFQA-002-after-answer.png')});
  await q.locator('button[data-a="Y"]').focus();
  await q.locator('.q-btns').evaluate(e=>e.scrollIntoView({block:'center'}));
  await expect(q.locator('.q-btns')).toBeInViewport({ratio:1});
  await expect(page.locator('#side')).toBeVisible();
  await page.locator('#sideClose').click();
  await expect(page.locator('#toggleProfile')).toBeFocused();
  await page.locator('#toggleProfile').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#toggleProfile')).toBeFocused();
  await page.locator('#toggleProfile').click();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#layout')).not.toHaveClass(/comparison/);
  await page.setViewportSize({width:844,height:390});
  await expect(page.locator('#layout')).toHaveClass(/comparison/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(q.locator('.q-text')).toBeInViewport({ratio:1});
});
