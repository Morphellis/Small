import {test,expect} from './fixtures';

test.use({viewport:{width:390,height:844},hasTouch:true});

test('панель: прокручивается содержимое, размер меняется кнопкой и перетаскиванием',async({page})=>{
  await page.goto('/#smil');
  await page.getByRole('button',{name:'Открыть шкалы',exact:true}).click();
  const side=page.locator('#side');
  const content=page.locator('#sideContent');
  const tabs=page.locator('#side .view-switch');
  await side.evaluate(async e=>{await Promise.all(e.getAnimations().map(a=>a.finished));});
  const initial=await side.boundingBox();
  const top=(await tabs.boundingBox())!.y;
  await content.evaluate(e=>e.scrollTop=e.scrollHeight);
  expect(await content.evaluate(e=>e.scrollTop)).toBeGreaterThan(0);
  expect(Math.abs((await tabs.boundingBox())!.y-top)).toBeLessThan(2);
  await page.locator('#sideExpand').click();
  expect((await side.boundingBox())!.height).toBeGreaterThan(initial!.height+200);
  await content.evaluate(e=>e.scrollTop=0);
  await expect(page.locator('#scoreBody tr').last()).toBeInViewport();
  await page.screenshot({path:test.info().outputPath('expanded-scales.png')});
  const handle=(await page.locator('#sheetHandle').boundingBox())!;
  await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);
  await page.mouse.down();
  await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2+250,{steps:12});
  await page.mouse.up();
  expect((await side.boundingBox())!.height).toBeLessThan(700);
  await page.getByRole('button',{name:'Закрыть шкалы',exact:true}).click();
  await expect(page.getByRole('button',{name:'Открыть шкалы',exact:true})).toBeVisible();
});

test('на телефоне видна полная подпись ключа и выключенный переключатель клавиш',async({page})=>{
  await page.goto('/#smol');
  const key=page.getByRole('button',{name:'Решебник',exact:true});
  await expect(key).toBeVisible();
  await expect(key.locator('.short')).toHaveText('Решебник');
  await key.click();
  await expect(page.locator('#q-1 .q-key')).toBeVisible();
  await expect(page.getByRole('button',{name:'Решебник',exact:true})).toBeVisible();
  await page.locator('#headerTools summary').click();
  await expect(page.locator('#shortcutsBtn')).toBeVisible();
  await expect(page.locator('#shortcutsBtn')).toHaveAttribute('aria-pressed','false');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
