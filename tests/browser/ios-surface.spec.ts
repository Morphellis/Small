import {test,expect,type Page} from './fixtures';

const phones=[[375,667],[375,812],[414,896],[390,844],[393,852],[430,932]] as const;
test.use({hasTouch:true});

async function surface(page:Page){
  return page.evaluate(()=>{
    const html=document.documentElement,panel=document.querySelector<HTMLElement>('.panel');
    const metas=[...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const sample=document.createElement('span');sample.style.backgroundColor='var(--surface)';
    document.body.append(sample);const expectedSurface=getComputedStyle(sample).backgroundColor;
    sample.style.backgroundColor=metas[0]?.content??'';
    const tint=getComputedStyle(sample).backgroundColor;sample.remove();
    return {theme:html.dataset.theme,html:getComputedStyle(html).backgroundColor,body:getComputedStyle(document.body).backgroundColor,panel:panel?getComputedStyle(panel).backgroundColor:null,expectedSurface,tint,metaCount:metas.length,media:metas[0]?.media,position:panel?getComputedStyle(panel).position:'none',top:panel?.getBoundingClientRect().top??0,overflow:html.scrollWidth>innerWidth,viewport:document.querySelector<HTMLMetaElement>('meta[name="viewport"]')!.content};
  });
}
async function expectSurface(page:Page,theme:string){
  await expect.poll(async()=>{
    const s=await surface(page);return s.theme===theme&&s.html===s.expectedSurface&&s.tint===s.expectedSurface&&(s.panel===null||s.panel===s.expectedSurface)&&s.metaCount===1&&!s.media&&!s.overflow;
  }).toBe(true);
  const s=await surface(page);
  expect(s.html).not.toBe('rgba(0, 0, 0, 0)');
  expect(s.body).not.toBe(s.html);
  expect(s.viewport).not.toMatch(/user-scalable\s*=\s*no|maximum-scale|viewport-fit=cover/);
  return s;
}
async function themeButton(page:Page){
  await page.locator('#headerTools summary').click();
  await page.locator('#themeBtn').click();
}

for(const [width,height] of phones)for(const theme of ['light','dark'] as const)for(const id of ['smol','smil','mmil','luscher8','luscher'])
test(`iPhone viewport ${width}x${height} ${theme} ${id}`,async({page},info)=>{
  await page.setViewportSize({width,height});
  const os=theme==='light'?'dark':'light';
  await page.emulateMedia({colorScheme:os,reducedMotion:'reduce'});
  await page.addInitScript(t=>{if(!localStorage.getItem('trainer-theme'))localStorage.setItem('trainer-theme',t);},theme);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/#'+id);
  await expect(page.locator('#keyBtn')).toBeVisible();
  await expectSurface(page,theme);
  if(['smol','smil','mmil'].includes(id)){
    await page.locator('#q-25').scrollIntoViewIfNeeded();
    for(const dy of [200,-80,600,-300])await page.evaluate(y=>scrollBy(0,y),dy);
    const state=await expectSurface(page,theme);
    if(state.position==='sticky')expect(Math.abs(state.top)).toBeLessThanOrEqual(1);
    await page.locator('#keyBtn').click();
    await page.locator('#toggleProfile').click();
    for(const view of ['table','bars','chart']){
      await page.locator('#view-'+view).click();await expectSurface(page,theme);
    }
    await page.locator('#sideClose').click();
  }else{
    await page.locator('.lu-stage [data-v]').first().click();
    await expectSurface(page,theme);
  }
  await page.evaluate(()=>scrollTo(0,0));
  await page.locator('.test-trigger').click();
  // The existing picker tests cover all popup geometries; exercise its real opening here.
  await expect(page.locator('.test-switch button[data-test="smil"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await themeButton(page);await expectSurface(page,os);
  await page.reload();await expect(page.locator('#keyBtn')).toBeVisible();await expectSurface(page,os);
  await themeButton(page);const after=await expectSurface(page,theme);
  await page.screenshot({path:info.outputPath('after.png')});
  await info.attach('surface',{body:JSON.stringify({width,height,os,theme,id,after},null,2),contentType:'application/json'});
  expect(errors).toEqual([]);
});

for(const theme of ['light','dark'] as const)test(`theme boot without saved preference ${theme}`,async({page})=>{
  await page.emulateMedia({colorScheme:theme});await page.goto('/#smol');
  await expect(page.locator('#keyBtn')).toBeVisible();await expectSurface(page,theme);
});

for(const [width,height] of phones)for(const theme of ['light','dark'] as const)
test(`iPhone study and landscape ${width}x${height} ${theme}`,async({page,request},info)=>{
  await page.setViewportSize({width,height});await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
  const study=await(await request.get('/api/questionnaire/smil/study/L')).json();
  await page.goto('/?tgWebAppStartParam=study_smil_L_'+study.questions[0].number);
  await expect(page.locator('.study-question-text')).toBeVisible();
  await expectSurface(page,theme);
  await page.setViewportSize({width:height,height:width});
  await expectSurface(page,theme);
  await page.goto('/#smil');await expect(page.locator('#q-1')).toBeVisible();
  await page.locator('#q-10 button[data-a=Y]').click();
  await page.locator('#toggleProfile').click();
  const s=await expectSurface(page,theme);
  expect(s.position).toBe('static');
  await page.locator('#view-bars').click();
  await page.screenshot({path:info.outputPath('landscape-after.png')});
});
