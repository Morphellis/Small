import {smol} from '../../src/tests/smol/spec';
import {smil} from '../../src/tests/smil/spec';
import {mmil} from '../../src/tests/mmil/spec';
import {test,expect} from '@playwright/test';

for(const [width,height] of [[320,480],[360,640],[390,844],[640,320],[844,390]]) test(`окно шкал помещается на экране ${width}×${height}`,async({page})=>{
  await page.setViewportSize({width,height});
  await page.goto('/#smil');
  const dialog=page.getByRole('dialog');
  const assertFits=async()=>{
    await expect(dialog).toBeVisible();
    const r=(await dialog.boundingBox())!;
    expect(r.x).toBeGreaterThanOrEqual(8);
    expect(r.y).toBeGreaterThanOrEqual(8);
    expect(r.x+r.width).toBeLessThanOrEqual(width-8);
    expect(r.y+r.height).toBeLessThanOrEqual(height-8);
    expect(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
    const submit=dialog.getByRole('button',{name:'Продолжить'});
    await submit.scrollIntoViewIfNeeded();
    await expect(submit).toBeInViewport({ratio:1});
    const list=dialog.locator('.scale-options');
    expect((await list.boundingBox())!.height).toBeGreaterThan(40);
    await dialog.getByRole('checkbox').last().scrollIntoViewIfNeeded();
    await expect(dialog.getByRole('checkbox').last()).toBeInViewport();
    await submit.scrollIntoViewIfNeeded();
    await expect(submit).toBeInViewport({ratio:1});
  };
  await assertFits();
  await dialog.getByRole('button',{name:'Продолжить'}).click();
  await page.locator('#q-500').scrollIntoViewIfNeeded();
  await page.locator('#headerTools summary').click();
  await page.getByRole('button',{name:'Выбрать значимые шкалы',exact:true}).click();
  await assertFits();
  await page.screenshot({path:test.info().outputPath('picker-mobile.png')});
});

for (const id of ['smol','smil','mmil']) test(`${id}: ключи и подсветка адаптируются к значимым шкалам`,async({page,request})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(`/#${id}`);
  const dialog=page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const choose=async(scales:string[])=>{
    for(const box of await dialog.getByRole('checkbox').all()) await box.uncheck();
    for(const scale of scales) await dialog.locator(`input[value="${scale}"]`).check();
    const loaded=page.waitForResponse(r=>r.url().includes(`/api/questionnaire/${id}/keys?scales=`));
    await dialog.getByRole('button',{name:'Продолжить'}).click();
    await loaded;
    const data=await(await request.get(`/api/questionnaire/${id}/keys?scales=${scales.join(',')}`)).json();
    await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
    const names=(id==='smol'?smol:id==='smil'?smil:mmil).scaleInfo;
    const recommended=(k:{scale:string;answer:string})=>['L','F'].includes(k.scale)?(k.answer==='Y'?'N':'Y'):k.answer;
    await expect.poll(()=>page.locator('#questions .scores-key').count()).toBe(data.keys.reduce((n:number,k:{scale:string;answer:string}[])=>n+new Set(k.map(recommended)).size,0));
    const actual=await page.locator('#questions .q').evaluateAll(rows=>rows.map(row=>({
      answers:[...row.querySelectorAll<HTMLElement>('button.scores-key')].map(b=>b.dataset.a).sort(),
      tags:[...row.querySelectorAll('.q-key .tag')].map(e=>e.textContent),
      directions:[...row.querySelectorAll<HTMLElement>('.q-key .tag')].map(e=>({answer:e.dataset.answer,goal:e.dataset.goal,text:e.textContent})),
      standalone:row.querySelector('.q-key .key-label')?.textContent
    })));
    data.keys.forEach((keys:{scale:string;answer:string}[],i:number)=>{
      expect(actual[i].answers).toEqual([...new Set(keys.map(recommended))].sort());
      expect(actual[i].standalone).toBe(keys.length?'Решебник:':undefined);
      for(const tag of actual[i].tags) expect(scales.some(s=>tag!.includes(names[s].name))).toBe(true);
      if(!keys.length) expect(actual[i].tags).toHaveLength(0);
      for (const key of keys) {
        const hold=['L','F'].includes(key.scale);
        const direction=actual[i].directions.find(d=>d.answer===recommended(key)&&d.goal===(hold?'hold':'raise'));
        expect(direction?.text).toContain(names[key.scale].name);
        expect(direction?.text).toContain(hold?'Чтобы НЕ повышать':'Чтобы повысить');
        expect(direction?.text).toContain(`ответьте «${recommended(key)==='Y'?'Да':'Нет'}»`);
      }
    });
  };
  await choose(['2','6','7','9']);
  await page.getByRole('button',{name:'Решебник',exact:true}).click();
  await page.locator('#headerTools summary').click();
  await page.getByRole('button',{name:'Выбрать значимые шкалы',exact:true}).click();
  await choose(['L']);
  await expect(page.getByRole('button',{name:'Решебник',exact:true})).toBeVisible();
});

test('изменение и замена ответа показывают серверные Т-баллы', async ({page}) => {
  await page.setViewportSize({width:360,height:740});
  await page.goto('/#smol');
  await page.getByRole('dialog').getByRole('button',{name:'Продолжить'}).click();
  await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
  for (const answer of ['N','Y','N','N']) {
    const response = page.waitForResponse(r=>r.url().endsWith('/api/questionnaire/smol/score') && r.request().method()==='POST');
    await page.locator(`#q-11 button[data-a="${answer}"]`).click();
    const data=await (await response).json();
    const expected=`Т-балл: ${Math.round(data.beforeProfile.t.L)} → ${Math.round(data.profile.t.L)}`;
    await expect(page.locator('#q-11 .q-impact')).toContainText(expected);
    await page.locator('#toggleProfile').click();
    await expect(page.locator('#impact summary')).toContainText('Ложь');
    await expect(page.locator('#impact details')).not.toHaveAttribute('open','');
    await page.locator('#impact summary').click();
    await expect(page.locator('#impact .imp-chip').filter({has:page.locator('b', {hasText:/^L$/})})).toContainText(expected);
    await expect(page.locator('#impact')).not.toContainText('сырых');
    await page.locator('#sideClose').click();
  }
  await page.getByRole('button',{name:'Результаты',exact:true}).click();
  await expect(page.locator('#resultStrip #strip')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('настольный экран и доступность меню настроек',async ({page}) => {
  await page.emulateMedia({colorScheme:'light'});
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/#smol');
  await page.getByRole('dialog').getByRole('button',{name:'Продолжить'}).click();
  await expect(page.locator('#questions .q')).toHaveCount(71);
  await page.locator('#headerTools summary').click();
  await expect(page.locator('#themeBtn')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#headerTools')).not.toHaveAttribute('open','');
  await page.locator('#q-11 button[data-a="N"]').click();
  await expect(page.locator('#impact .imp-scale-name')).toContainText(['Ложь']);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:test.info().outputPath('training-desktop.png')});
});

test('состояние загрузки шкалы не выдаёт заглушки за результат',async ({page}) => {
  let release!:()=>void;
  const gate=new Promise<void>(r=>release=r);
  await page.route('**/api/questionnaire/smol/study/L',async route=>{await gate;await route.continue();});
  try {
    await page.goto('/#study/smol/L/5');
    await expect(page.locator('.study-loading')).toBeVisible();
    await expect(page.locator('.study-loading')).toHaveAttribute('aria-hidden','true');
    await expect(page.getByRole('status')).toContainText('Загрузка вопросов');
  } finally { release(); }
  await expect(page.locator('.study-card h2')).toHaveText('Пункт № 5');
  await expect(page.locator('.study-loading')).toHaveCount(0);
});

test('учебные подсказки и названия шкал доступны на телефоне',async ({page}) => {
  await page.emulateMedia({colorScheme:'light'});
  await page.setViewportSize({width:360,height:740});
  await page.goto('/#smol');
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await page.getByRole('dialog').getByRole('button',{name:'Продолжить'}).click();
  await page.getByText('Инструкция',{exact:true}).click();
  await expect(page.locator('.trainer-help p')).toHaveCount(2);
  await expect(page.locator('.trainer-help')).not.toContainText('Сырой балл');
  await page.getByText('Инструкция',{exact:true}).click();
  await page.getByRole('button',{name:'Решебник',exact:true}).click();
  await expect(page.getByRole('button',{name:'Решебник',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Решебник',exact:true}).click();
  await page.locator('#q-11 button[data-a="N"]').click();
  await page.locator('#toggleProfile').click();
  await expect(page.locator('#impact summary')).toContainText('Ложь');
  await expect(page.locator('#panel #strip')).toHaveCount(0);
  await expect(page.locator('#resultStrip #strip')).toHaveCount(1);
  await page.locator('#impact summary').click();
  await expect(page.locator('#impact .imp-scale-name')).toContainText(['Ложь']);
  await expect(page.locator('#q-11 .q-impact')).toContainText('L: Ложь');
  await expect(page.locator('#q-11 .q-impact')).toContainText('Т-балл: 40 → 47');
  await page.locator('#impact summary').click();
  await page.locator('#sideClose').click();
  expect(await page.locator('#q-11').evaluate(e=>getComputedStyle(e).backgroundImage)).toBe('none');
  expect(await page.locator('#panel').evaluate(e=>getComputedStyle(e).boxShadow)).toBe('none');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:test.info().outputPath('training-mobile.png')});
  await page.locator('#headerTools summary').click(); await page.locator('#themeBtn').click(); await page.locator('#headerTools summary').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:test.info().outputPath('training-mobile-dark.png')});
});

test('выбор шкал на телефоне, сохранение и смена без потери ответов',async ({page,request}) => {
  await page.setViewportSize({width:360,height:740});
  await page.goto('/#smil');
  const dialog=page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('input:checked')).toHaveCount(5);
  await dialog.getByRole('button',{name:'Продолжить'}).scrollIntoViewIfNeeded();
  await expect(dialog.getByRole('button',{name:'Продолжить'})).toBeInViewport();
  await page.screenshot({path:test.info().outputPath('scale-picker.png')});
  expect(await dialog.evaluate(e => e.scrollWidth <= e.clientWidth)).toBe(true);
  await page.keyboard.press('1');
  await expect(page.locator('#q-1 button.on')).toHaveCount(0);
  for(const box of await dialog.getByRole('checkbox').all()) await box.uncheck();
  await dialog.getByRole('button',{name:'Продолжить'}).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await dialog.locator('input[value="3"]').check();
  await dialog.getByRole('button',{name:'Продолжить'}).click();
  await expect(dialog).not.toBeVisible();
  const keys=await (await request.get('/api/questionnaire/smil/keys?scales=3')).json();
  const q=keys.keys.findIndex((k:{scale:string;answer:string}[])=>k.some(x=>x.scale==='3'));
  const answer=keys.keys[q][0].answer;
  await page.locator(`#q-${q+1} button[data-a="${answer}"]`).click();
  await expect(page.locator('#impact .imp-chip b')).toContainText(['3']);
  await page.locator('#headerTools summary').click();
  await page.getByRole('button',{name:'Выбрать значимые шкалы',exact:true}).click();
  await expect(dialog.locator('input:checked')).toHaveCount(1);
  await dialog.getByRole('button',{name:'Выбрать все'}).click();
  await dialog.getByRole('button',{name:'Продолжить'}).click();
  await expect(page.locator(`#q-${q+1} button.on`)).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#headerTools summary')).toBeVisible();
  await expect(dialog).not.toBeVisible();
  await page.locator('#headerTools summary').click();
  await page.getByRole('button',{name:'Выбрать значимые шкалы',exact:true}).click();
  await expect(dialog.locator('input:checked')).toHaveCount(13);
});

test('изменение вне выбранных шкал обозначается явно',async ({page,request}) => {
  await page.goto('/#smil');
  const dialog=page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  for(const box of await dialog.getByRole('checkbox').all()) await box.uncheck();
  await dialog.locator('input[value="L"]').check();
  await dialog.getByRole('button',{name:'Продолжить'}).click();
  const all=await (await request.get('/api/questionnaire/smil/keys?scales=3,L')).json();
  const q=all.keys.findIndex((k:{scale:string}[])=>k.some(x=>x.scale==='3')&&!k.some(x=>x.scale==='L'));
  const a=all.keys[q].find((x:{scale:string})=>x.scale==='3').answer;
  await page.locator(`#q-${q+1} button[data-a="${a}"]`).click();
  await expect(page.locator('#impact')).toContainText('Изменились шкалы вне выбранного списка');
});
