import {test,expect} from './fixtures';

for(const width of [320,390,768,1280]) for(const id of ['smol','smil','mmil']) test(`${id}: ключи всех шкал не выходят за карточки при ширине ${width}`,async({page})=>{
  await page.setViewportSize({width,height:844});
  await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
  await page.goto(`/#${id}`);
  await page.removeLocatorHandler(page.getByRole('dialog',{name:'Выберите значимые шкалы'}));
  await page.getByRole('dialog').getByRole('button',{name:'Выбрать все',exact:true}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Продолжить'}).click();
  await page.getByRole('button',{name:'Решебник',exact:true}).click();
  await expect(page.locator('#q-1 .q-key')).not.toContainText('загружается');
  const overflow=await page.locator('.q').evaluateAll(cards=>cards.flatMap(card=>{
    const box=card.getBoundingClientRect();
    return [...card.querySelectorAll('.q-body,.q-text,.q-key,.q-key .tag,.q-btns')].filter(el=>{
      const r=el.getBoundingClientRect();
      return r.width>0 && (r.left<box.left-1 || r.right>box.right+1 || el.scrollWidth>el.clientWidth+1);
    }).map(el=>`${card.id}: ${el.className}`);
  }));
  expect(overflow).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('#q-37 button[data-a="N"]').click();
  await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
  const effect=page.locator('#q-37 .q-impact');
  expect(await effect.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(width===390 && id==='smol') await page.screenshot({path:test.info().outputPath('mobile-keys.png')});
});

test.describe('мобильный браузер с сенсорным экраном',()=>{
  test.skip(({browserName})=>browserName==='firefox','Playwright Firefox does not support isMobile; viewport coverage runs above for every engine.');
  test.use({isMobile:true,hasTouch:true,deviceScaleFactor:3,viewport:{width:390,height:844}});
  test('ключи, окно выбора и поворот без уменьшения масштаба',async({page})=>{
    await page.goto('/#smil');
    await page.getByRole('button',{name:'Решебник',exact:true}).click();
    await expect(page.locator('#q-1 .q-key')).not.toContainText('загружается');
    const fits=async()=>expect(await page.evaluate(()=>({
      noOverflow:document.documentElement.scrollWidth<=innerWidth,
      scale:visualViewport?.scale
    }))).toEqual({noOverflow:true,scale:1});
    await fits();
    await page.removeLocatorHandler(page.getByRole('dialog',{name:'Выберите значимые шкалы'}));
    await page.locator('#q-37').scrollIntoViewIfNeeded();
    await page.locator('#headerTools summary').click();
    await page.getByRole('button',{name:'Выбрать значимые шкалы',exact:true}).click();
    const dialog=page.getByRole('dialog');
    await dialog.getByRole('button',{name:'Продолжить'}).scrollIntoViewIfNeeded();
    await expect(dialog.getByRole('button',{name:'Продолжить'})).toBeInViewport({ratio:1});
    await fits();
    await page.setViewportSize({width:844,height:390});
    // Short-height mode uses one reachable scroll area, including its actions.
    await dialog.getByRole('button',{name:'Продолжить'}).scrollIntoViewIfNeeded();
    await expect(dialog.getByRole('button',{name:'Продолжить'})).toBeInViewport({ratio:1});
    await fits();
    await dialog.getByRole('button',{name:'Продолжить'}).click();
    await page.setViewportSize({width:390,height:844});
    await page.getByRole('button',{name:'Результаты',exact:true}).click();
    await page.locator('#sideExpand').click();
    await expect(page.locator('#scoreBody tr').last()).toBeInViewport();
    await fits();
  });
});
