# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ios-surface.spec.ts >> iPhone study and landscape 375x667 light
- Location: tests\browser\ios-surface.spec.ts:74:1

# Error details

```
Error: page.evaluate: TypeError: Argument 1 ('element') to Window.getComputedStyle must be an instance of Element
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e3]:
    - generic [ref=e4]:
      - generic [ref=e5]:
        - paragraph [ref=e6]: Изучение шкал
        - heading "СМИЛ" [level=1] [ref=e7]
      - button "Полный тест" [ref=e8] [cursor=pointer]
    - generic [ref=e9]:
      - generic [ref=e10]:
        - text: Шкала
        - combobox "Шкала" [ref=e11]:
          - 'option "L: Ложь" [selected]'
          - 'option "F: Достоверность"'
          - 'option "K: Коррекция"'
          - 'option "1: Сверхконтроль"'
          - 'option "2: Пессимистичность"'
          - 'option "3: Эмоц. лабильность"'
          - 'option "4: Импульсивность"'
          - 'option "5: Муж.-жен."'
          - 'option "6: Ригидность"'
          - 'option "7: Тревожность"'
          - 'option "8: Индивидуалистичность"'
          - 'option "9: Оптимистичность"'
          - 'option "0: Интроверсия"'
      - generic [ref=e12]:
        - text: Вопрос
        - combobox "Вопрос" [ref=e13]:
          - option "1 из 15 · № 15" [selected]
          - option "2 из 15 · № 30"
          - option "3 из 15 · № 45"
          - option "4 из 15 · № 60"
          - option "5 из 15 · № 75"
          - option "6 из 15 · № 90"
          - option "7 из 15 · № 105"
          - option "8 из 15 · № 120"
          - option "9 из 15 · № 135"
          - option "10 из 15 · № 150"
          - option "11 из 15 · № 165"
          - option "12 из 15 · № 195"
          - option "13 из 15 · № 225"
          - option "14 из 15 · № 255"
          - option "15 из 15 · № 285"
    - group "Режим изучения" [ref=e14]:
      - button "Изучение" [pressed] [ref=e15] [cursor=pointer]
      - button "Самопроверка" [ref=e16] [cursor=pointer]
    - paragraph [ref=e17]: Сравнивайте вопросы с ответами по ключу. Здесь собраны только вопросы выбранной шкалы.
    - article [ref=e18]:
      - paragraph [ref=e19]: "L: Ложь · 1 из 15"
      - heading "Пункт № 15" [level=2] [ref=e20]
      - paragraph [ref=e21]: Временами мне в голову приходят такие нехорошие мысли, что о них лучше не рассказывать.
      - generic [ref=e22]:
        - strong [ref=e23]: "Ответ по ключу: «Нет»."
        - paragraph [ref=e24]: Такой ответ добавляет 1 сырой балл к выбранной шкале.
    - navigation "Вопросы шкалы" [ref=e25]:
      - button "← Назад" [disabled] [ref=e26]
      - generic [ref=e27]: 1 / 15
      - button "Далее →" [ref=e28] [cursor=pointer]
  - contentinfo [ref=e29]:
    - group [ref=e30]:
      - generic "Перенести прогресс на другое устройство" [ref=e31] [cursor=pointer]
    - text: © 2026 «Одиночная палата». Все права защищены. Копирование кода, оформления и текстов сайта без письменного разрешения запрещено.
```

# Test source

```ts
  1  | import {test,expect,type Page} from './fixtures';
  2  | 
  3  | const phones=[[375,667],[375,812],[414,896],[390,844],[393,852],[430,932]] as const;
  4  | test.use({hasTouch:true});
  5  | 
  6  | async function surface(page:Page){
> 7  |   return page.evaluate(()=>{
     |               ^ Error: page.evaluate: TypeError: Argument 1 ('element') to Window.getComputedStyle must be an instance of Element
  8  |     const html=document.documentElement,panel=document.querySelector<HTMLElement>('.panel')!;
  9  |     const metas=[...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
  10 |     const sample=document.createElement('span');sample.style.backgroundColor=metas[0]?.content??'';
  11 |     document.body.append(sample);const tint=getComputedStyle(sample).backgroundColor;sample.remove();
  12 |     return {theme:html.dataset.theme,html:getComputedStyle(html).backgroundColor,body:getComputedStyle(document.body).backgroundColor,panel:getComputedStyle(panel).backgroundColor,tint,metaCount:metas.length,media:metas[0]?.media,position:getComputedStyle(panel).position,top:panel.getBoundingClientRect().top,overflow:html.scrollWidth>innerWidth,viewport:document.querySelector<HTMLMetaElement>('meta[name="viewport"]')!.content};
  13 |   });
  14 | }
  15 | async function expectSurface(page:Page,theme:string){
  16 |   await expect.poll(async()=>{
  17 |     const s=await surface(page);return s.theme===theme&&s.html===s.panel&&s.tint===s.panel&&s.metaCount===1&&!s.media&&!s.overflow;
  18 |   }).toBe(true);
  19 |   const s=await surface(page);
  20 |   expect(s.html).not.toBe('rgba(0, 0, 0, 0)');
  21 |   expect(s.body).not.toBe(s.html);
  22 |   expect(s.viewport).not.toMatch(/user-scalable\s*=\s*no|maximum-scale|viewport-fit=cover/);
  23 |   return s;
  24 | }
  25 | async function themeButton(page:Page){
  26 |   await page.locator('#headerTools summary').click();
  27 |   await page.locator('#themeBtn').click();
  28 | }
  29 | 
  30 | for(const [width,height] of phones)for(const theme of ['light','dark'] as const)for(const id of ['smol','smil','mmil','luscher8','luscher'])
  31 | test(`iPhone viewport ${width}x${height} ${theme} ${id}`,async({page},info)=>{
  32 |   await page.setViewportSize({width,height});
  33 |   const os=theme==='light'?'dark':'light';
  34 |   await page.emulateMedia({colorScheme:os,reducedMotion:'reduce'});
  35 |   await page.addInitScript(t=>{if(!localStorage.getItem('trainer-theme'))localStorage.setItem('trainer-theme',t);},theme);
  36 |   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  37 |   await page.goto('/#'+id);
  38 |   await expect(page.locator('#keyBtn')).toBeVisible();
  39 |   await expectSurface(page,theme);
  40 |   if(['smol','smil','mmil'].includes(id)){
  41 |     await page.locator('#q-25').scrollIntoViewIfNeeded();
  42 |     for(const dy of [200,-80,600,-300])await page.evaluate(y=>scrollBy(0,y),dy);
  43 |     const state=await expectSurface(page,theme);
  44 |     if(state.position==='sticky')expect(Math.abs(state.top)).toBeLessThanOrEqual(1);
  45 |     await page.locator('#keyBtn').click();
  46 |     await page.locator('#toggleProfile').click();
  47 |     for(const view of ['table','bars','chart']){
  48 |       await page.locator('#view-'+view).click();await expectSurface(page,theme);
  49 |     }
  50 |     await page.locator('#sideClose').click();
  51 |   }else{
  52 |     await page.locator('.lu-stage [data-v]').first().click();
  53 |     await expectSurface(page,theme);
  54 |   }
  55 |   await page.evaluate(()=>scrollTo(0,0));
  56 |   await page.locator('.test-trigger').click();
  57 |   // The existing picker tests cover all popup geometries; exercise its real opening here.
  58 |   await expect(page.locator('.test-switch button[data-test="smil"]')).toBeVisible();
  59 |   await page.keyboard.press('Escape');
  60 |   await themeButton(page);await expectSurface(page,os);
  61 |   await page.reload();await expect(page.locator('#keyBtn')).toBeVisible();await expectSurface(page,os);
  62 |   await themeButton(page);const after=await expectSurface(page,theme);
  63 |   await page.screenshot({path:info.outputPath('after.png')});
  64 |   await info.attach('surface',{body:JSON.stringify({width,height,os,theme,id,after},null,2),contentType:'application/json'});
  65 |   expect(errors).toEqual([]);
  66 | });
  67 | 
  68 | for(const theme of ['light','dark'] as const)test(`theme boot without saved preference ${theme}`,async({page})=>{
  69 |   await page.emulateMedia({colorScheme:theme});await page.goto('/#smol');
  70 |   await expect(page.locator('#keyBtn')).toBeVisible();await expectSurface(page,theme);
  71 | });
  72 | 
  73 | for(const [width,height] of phones)for(const theme of ['light','dark'] as const)
  74 | test(`iPhone study and landscape ${width}x${height} ${theme}`,async({page,request},info)=>{
  75 |   await page.setViewportSize({width,height});await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
  76 |   const study=await(await request.get('/api/questionnaire/smil/study/L')).json();
  77 |   await page.goto('/?tgWebAppStartParam=study_smil_L_'+study.questions[0].number);
  78 |   await expect(page.locator('.study-question-text')).toBeVisible();
  79 |   await expectSurface(page,theme);
  80 |   await page.setViewportSize({width:height,height:width});
  81 |   await expectSurface(page,theme);
  82 |   await page.goto('/#smil');await expect(page.locator('#q-1')).toBeVisible();
  83 |   await page.locator('#q-10 button[data-a=Y]').click();
  84 |   await page.locator('#toggleProfile').click();
  85 |   const s=await expectSurface(page,theme);
  86 |   expect(s.position).toBe('static');
  87 |   await page.locator('#view-bars').click();
  88 |   await page.screenshot({path:info.outputPath('landscape-after.png')});
  89 | });
  90 | 
```