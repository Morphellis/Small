import {test,expect} from './fixtures';

async function toggle(page:import('@playwright/test').Page) {
  const tools=page.locator('#headerTools');
  if(!await tools.evaluate(e=>(e as HTMLDetailsElement).open)) await tools.locator('summary').click();
  await page.locator('#shortcutsBtn').click();
  await tools.locator('summary').click();
}
for(const id of ['smol','smil','mmil','luscher8','luscher']) test(`${id}: shortcuts start off without permanent help`,async({page})=>{
  await page.goto(`/#${id}`);
  await expect(page.locator('#shortcutsBtn')).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('.keys-hint,.shortcut-help')).toHaveCount(0);
  if(!id.startsWith('luscher')) await page.locator('#q-1 button[data-a="Y"]').focus();
  await page.keyboard.press('1');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator(id.startsWith('luscher')?'.lu-chosen .lu-chip':'.q button.on')).toHaveCount(0);
});

test('help lasts seven seconds, can close early, and disabling cancels its timer',async({page})=>{
  await page.clock.install();
  await page.goto('/#smol');
  await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
  await page.clock.pauseAt(await page.evaluate(() => new Date(Date.now() + 1000)));
  await toggle(page);
  await expect(page.locator('#shortcutsBtn')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.shortcut-help')).toContainText('снять ответ');
  await page.clock.fastForward(6999);
  await expect(page.locator('.shortcut-help')).toBeVisible();
  await page.clock.fastForward(1);
  await expect(page.locator('.shortcut-help')).toHaveCount(0);
  await expect(page.locator('#shortcutsBtn')).toHaveAttribute('aria-pressed','true');
  await toggle(page);await toggle(page);
  await page.getByRole('button',{name:'Закрыть подсказку о горячих клавишах'}).click();
  await expect(page.locator('.shortcut-help')).toHaveCount(0);
  await expect(page.locator('#shortcutsBtn')).toHaveAttribute('aria-pressed','true');
  await toggle(page);await toggle(page);await toggle(page);
  await expect(page.locator('.shortcut-help')).toHaveCount(0);
  await page.clock.fastForward(7000);
  await expect(page.locator('.shortcut-help')).toHaveCount(0);
});

test('answer shortcuts require opt-in and persist their state across reload and tests',async({page})=>{
  await page.goto('/#smol');
  await toggle(page);
  await page.getByRole('button',{name:'Закрыть подсказку о горячих клавишах'}).click();
  await page.locator('#q-1 button[data-a="Y"]').focus();await page.keyboard.press('1');
  await expect(page.locator('#q-1 button[data-a="Y"]')).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await expect(page.locator('#shortcutsBtn')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.shortcut-help')).toBeVisible();
  await toggle(page);
  await page.locator('#q-2 button[data-a="Y"]').focus();await page.keyboard.press('2');
  await expect(page.locator('#q-2 button.on')).toHaveCount(0);
  await page.goto('/#luscher8');
  await expect(page.locator('#shortcutsBtn')).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('.shortcut-help')).toHaveCount(0);
  await page.locator('.lu-card').first().click();
  await expect(page.locator('.lu-chosen .lu-chip')).toHaveCount(1);
  // With shortcuts off, Backspace retains WebKit's native browser-history action.
  // Check an application shortcut without intercepting native browser controls.
  await page.keyboard.press('1');
  await expect(page.locator('.lu-chosen .lu-chip')).toHaveCount(1);
  await toggle(page);
  await expect(page.locator('.shortcut-help')).toContainText('карточку');
  await page.locator('#luStage').focus();await page.keyboard.press('Backspace');
  await expect(page.locator('.lu-chosen .lu-chip')).toHaveCount(0);
  await page.goto('/#smil');
  await expect(page.locator('#shortcutsBtn')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.shortcut-help')).toHaveCount(1);
  await expect(page.locator('.shortcut-help')).toContainText('снять ответ');
});

for(const theme of ['light','dark'] as const) test(`header padding, SVG and popup fit narrow screens: ${theme}`,async({page},info)=>{
  await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
  for(const [width,height] of [[320,320],[375,667],[390,844],[430,932],[844,390],[1440,900]]) {
    await page.setViewportSize({width,height});await page.goto('/#smil');
    await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
    await expect(page.locator('.test-trigger svg')).toHaveCount(1);
    // Synthetic longest progress label: only stresses layout, never scoring.
    await page.locator('.v-counts').evaluate(e=>e.textContent='565 из 566');
    const status=await page.locator('#validitySum').evaluate(e=>{
      const r=e.getBoundingClientRect(),label=e.querySelector('b')!.getBoundingClientRect();
      return {padding:label.left-r.left,inside:label.right<=r.right,scroll:e.scrollWidth<=e.clientWidth};
    });
    expect(status.padding).toBeGreaterThanOrEqual(8);expect(status.inside).toBe(true);expect(status.scroll).toBe(true);
    if(await page.locator('#shortcutsBtn').getAttribute('aria-pressed')==='false') await toggle(page);
    await expect(page.locator('.shortcut-help')).toBeVisible();
    const fits=await page.locator('.shortcut-help').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth;});
    expect(fits).toBe(true);
    if(width===390) await page.screenshot({path:info.outputPath(`header-shortcuts-${theme}.png`)});
  }
});

for(const id of ['smol','smil','mmil','luscher8','luscher']) test(`${id}: Решебник retains its name while toggling key guidance`,async({page})=>{
  await page.goto(`/#${id}`);
  const button=page.getByRole('button',{name:'Решебник',exact:true});
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute('aria-pressed','false');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed','true');
  await expect(button).toBeVisible();
  if(!id.startsWith('luscher')) await expect(page.locator('#q-1 .q-key')).toBeVisible();
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed','false');
  if(!id.startsWith('luscher')) await expect(page.locator('#q-1 .q-key')).toBeHidden();
});
