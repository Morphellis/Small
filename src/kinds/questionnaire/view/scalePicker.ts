import { readJson, writeJson } from '../../../app/storage';
import type { Scope } from '../../../app/scope';
import type { ViewCtx } from './context';

export function bindScalePicker(v:ViewCtx, root:HTMLElement, scope:Scope, apply:()=>void):HTMLDialogElement {
  const storageKey = `${v.def.storageKey}-scales`;
  const saved = readJson<unknown>(storageKey);
  const selected = Array.isArray(saved) ? saved.filter((s):s is string => typeof s === 'string' && v.order.includes(s)) : [];
  const defaults = v.order.filter(s => ['2','7','L','F','K'].includes(s));
  v.focus = new Set(selected.length ? selected : defaults);
  const dialog = document.createElement('dialog');
  dialog.className = 'scale-picker';
  dialog.setAttribute('aria-labelledby','scalePickerTitle');
  dialog.innerHTML = `<form><h2 id="scalePickerTitle">Выберите значимые шкалы</h2><p>Решебник показывает подсказки и выделяет ответы только для выбранных шкал. Их изменения вы увидите после ответа. Остальные шкалы также рассчитываются.</p><div class="scale-presets" role="group" aria-label="Быстрый выбор шкал"><button type="button" class="btn" data-all aria-pressed="false">Выбрать все</button><button type="button" class="btn" data-tdr aria-pressed="false" title="Выбрать шкалы 2, 7, L, F и K">ТДР</button></div><div class="scale-options"></div><p role="alert" class="scale-error" hidden>Выберите хотя бы одну шкалу.</p><div class="scale-actions"><button type="button" class="btn" data-cancel>Отмена</button><button type="submit" class="btn">Продолжить</button></div></form>`;
  const list = dialog.querySelector('.scale-options')!;
  for (const s of v.order) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox'; input.value = s; input.name = 'scale';
    label.append(input, document.createTextNode(`${v.def.scaleInfo[s].code}: ${v.def.scaleInfo[s].title}`));
    list.append(label);
  }
  root.append(dialog);
  const inputs = [...list.querySelectorAll<HTMLInputElement>('input')];
  const allButton=dialog.querySelector<HTMLButtonElement>('[data-all]')!;
  const tdrButton=dialog.querySelector<HTMLButtonElement>('[data-tdr]')!;
  const updateButtons=()=>{
    const all=inputs.every(i=>i.checked);
    allButton.setAttribute('aria-pressed',String(all));
    allButton.title=all?'Снять все отметки':'Выбрать все шкалы';
    tdrButton.setAttribute('aria-pressed',String(inputs.every(i=>i.checked===defaults.includes(i.value))));
    if(inputs.some(i=>i.checked)) dialog.querySelector<HTMLElement>('.scale-error')!.hidden=true;
  };
  scope.on(list,'change',updateButtons);
  scope.on(dialog,'focusin',event=>{
    const input=event.target as HTMLElement;
    if(input.matches('input[type="checkbox"]')) scope.timeout(()=>{
      if(document.activeElement===input) input.closest('label')?.scrollIntoView({block:'nearest'});
    },0);
  });
  const fit = () => {
    const viewport = window.visualViewport;
    const width = viewport?.width ?? innerWidth;
    const height = viewport?.height ?? innerHeight;
    dialog.style.setProperty('--picker-width',`${width}px`);
    dialog.style.setProperty('--picker-height',`${height}px`);
    dialog.style.setProperty('--picker-left',`${(viewport?.offsetLeft ?? 0) + width / 2}px`);
    dialog.style.setProperty('--picker-top',`${(viewport?.offsetTop ?? 0) + height / 2}px`);
  };
  scope.on(window,'resize',fit);
  if (window.visualViewport) {
    scope.on(window.visualViewport,'resize',fit);
    scope.on(window.visualViewport,'scroll',fit);
  }
  const open = () => {
    fit();
    inputs.forEach(i => i.checked = v.focus.has(i.value));
    updateButtons();
    dialog.querySelector<HTMLElement>('.scale-error')!.hidden = true;
    if (!dialog.open) dialog.showModal();
  };
  let fromMenu = false;
  scope.on(root.querySelector<HTMLElement>('#chooseScales')!, 'click', () => {
    fromMenu = true;
    root.querySelector<HTMLDetailsElement>('#headerTools')!.open = false;
    open();
  });
  scope.on(dialog, 'close', () => {
    if (fromMenu) root.querySelector<HTMLElement>('#headerTools summary')?.focus();
    fromMenu = false;
  });
  scope.on(allButton,'click',()=>{
    const checked=!inputs.every(i=>i.checked);
    inputs.forEach(i=>i.checked=checked);
    updateButtons();
  });
  scope.on(tdrButton,'click',()=>{
    inputs.forEach(i=>i.checked=defaults.includes(i.value));
    updateButtons();
  });
  scope.on(dialog.querySelector<HTMLElement>('[data-cancel]')!, 'click', () => dialog.close());
  scope.on(dialog.querySelector('form')!, 'submit', e => {
    e.preventDefault();
    const values = inputs.filter(i => i.checked).map(i => i.value);
    if (!values.length) {
      const error = dialog.querySelector<HTMLElement>('.scale-error')!;
      error.hidden = false;
      error.scrollIntoView({block:'nearest'});
      return;
    }
    v.focus = new Set(values);
    writeJson(storageKey,values);
    dialog.close(); apply();
  });
  scope.add(() => { dialog.close(); dialog.remove(); });
  if (!selected.length) scope.timeout(open,0);
  return dialog;
}
