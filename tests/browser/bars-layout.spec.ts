import {test,expect} from './fixtures';

async function geometry(page:import('@playwright/test').Page){
 return page.locator('#bars').evaluate(root=>{
  const clip=document.querySelector('#sideContent')!.getBoundingClientRect();
  const rows=[...root.querySelectorAll<HTMLElement>('.bar-row')].map(row=>{
   const r=row.getBoundingClientRect(),track=row.querySelector('.bar-track')!.getBoundingClientRect(),value=row.querySelector('.bar-val')!;
   const range=document.createRange();range.selectNodeContents(value);
   const number=document.createRange();if(value.firstChild)number.selectNode(value.firstChild);
   return {scale:row.dataset.s,left:track.left,right:track.right,value:range.getBoundingClientRect().toJSON(),number:row.dataset.s?number.getBoundingClientRect().toJSON():null,row:r.toJSON(),next:row.nextElementSibling?.matches('.bar-row[data-s]')?row.nextElementSibling.getBoundingClientRect().top:null};
  });
  const ticks=[...root.querySelectorAll<HTMLElement>('.bar-axis b')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect().toJSON());
  return {rows,ticks,clip:clip.toJSON(),gap:Number.parseFloat(getComputedStyle(root).rowGap)};
 });
}
function aligned(data:Awaited<ReturnType<typeof geometry>>){
 const first=data.rows[0];
 for(const row of data.rows){
  expect(Math.abs(row.left-first.left)).toBeLessThan(.1);expect(Math.abs(row.right-first.right)).toBeLessThan(.1);
  if(row.number&&first.number)expect(Math.abs(row.number.right-first.number.right)).toBeLessThan(.1);
  if(row.value.width>0){expect(row.value.left).toBeGreaterThanOrEqual(data.clip.left-.1);expect(row.value.right).toBeLessThanOrEqual(data.clip.right+.1);}
  if(row.next!==null)expect(Math.abs(row.next-row.row.bottom-data.gap)).toBeLessThan(.1);
 }
 for(let i=1;i<data.ticks.length;i++)expect(data.ticks[i].left-data.ticks[i-1].right).toBeGreaterThanOrEqual(3);
}
for(const id of ['smol','smil','mmil'])for(const theme of ['light','dark'] as const)test(`${id} bars keep shared columns and separated ticks ${theme}`,async({page},info)=>{
 await page.setViewportSize({width:1920,height:1080});await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
 await page.goto(`/#${id}`);await page.locator('#q-11 button[data-a=N]').click();await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');await page.locator('#view-bars').click();
 const measurements=[];let wide=true;
 for(const[width,height]of[[1920,1080],[1536,864],[1280,720],[844,390],[390,844],[320,568]]){
  await page.setViewportSize({width,height});
  if(wide!==(width>1000))await expect(page.locator('#toggleProfile')).toHaveAttribute('aria-pressed',String(width>1000));
  wide=width>1000;
  if(width<=1000&&await page.locator('#toggleProfile').getAttribute('aria-pressed')==='false')await page.locator('#toggleProfile').click();
  await expect(page.locator('#bars')).toBeVisible();
  const normal=await geometry(page);aligned(normal);measurements.push({width,height,normal});
  if(width===1920&&id==='smol')await page.locator('#side').screenshot({path:info.outputPath(`bars-1920-${theme}.png`)});
  const value=page.locator('.bar-row[data-s] .bar-val').first(),original=await value.innerHTML();
  // Synthetic display stress: scoring is never changed.
  for(const delta of ['+99','−99']){await value.evaluate((e,delta)=>{e.innerHTML='≈−125<small>'+delta+'</small>';},delta);aligned(await geometry(page));}
  await value.evaluate((e,html)=>{e.innerHTML=html;},original);
 }
 await info.attach('geometry',{body:JSON.stringify(measurements,null,2),contentType:'application/json'});
});

test('desktop feedback text has safe insets and wraps long explanations',async({page},info)=>{
 await page.setViewportSize({width:1920,height:1080});await page.goto('/#smol');await page.locator('#q-1 button[data-a=Y]').click();await expect(page.locator('#panel')).toHaveAttribute('aria-busy','false');
 const box=page.locator('#impact');await expect(box).toHaveClass(/miss/);
 const measure=()=>box.evaluate(e=>{const r=e.getBoundingClientRect(),note=e.querySelector('.imp-note')!.getBoundingClientRect();return {box:r.toJSON(),note:note.toJSON(),scroll:e.scrollWidth,client:e.clientWidth};});
 const normal=await measure();expect(normal.note.left-normal.box.left).toBeGreaterThanOrEqual(14);expect(normal.note.right).toBeLessThanOrEqual(normal.box.right-14);
 await page.locator('.imp-note').evaluate(e=>e.textContent='Длинное пояснение для проверки границ блока. '.repeat(20));
 const long=await measure();expect(long.scroll).toBeLessThanOrEqual(long.client);expect(long.note.right).toBeLessThanOrEqual(long.box.right-14);expect(long.note.bottom).toBeLessThanOrEqual(long.box.bottom-10);
 await page.screenshot({path:info.outputPath('feedback-insets.png')});await info.attach('feedback',{body:JSON.stringify({normal,long},null,2),contentType:'application/json'});
});
