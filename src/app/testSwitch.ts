import { escapeHtml } from './html';
import type { AppContext } from './types';

export function testSwitchHtml(ctx: AppContext): string {
  const current = ctx.tests.find(t => t.id === ctx.currentId)!;
  return `<div class="test-switch"><button type="button" class="test-trigger" id="test-trigger" aria-label="Выбрать тест: ${escapeHtml(current.title)}" aria-haspopup="listbox" aria-expanded="false" aria-controls="test-options"><b>${escapeHtml(current.title)}</b><svg class="test-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
    <div id="test-options" class="test-options" role="listbox" aria-label="Тесты" hidden>${ctx.tests.map(t => `<button type="button" role="option" id="test-tab-${t.id}" data-test="${t.id}" tabindex="-1" aria-selected="${t.id === ctx.currentId}" class="${t.id === ctx.currentId ? 'on' : ''}"><span><b>${escapeHtml(t.title)}</b><small>${escapeHtml(t.subtitle)}</small></span><span aria-hidden="true">${t.id === ctx.currentId ? '✓' : ''}</span></button>`).join('')}</div></div>`;
}

export function bindTestSwitch(container: ParentNode, ctx: AppContext, signal: AbortSignal): void {
  const root = container.querySelector<HTMLElement>('.test-switch')!;
  const trigger = root.querySelector<HTMLButtonElement>('.test-trigger')!;
  const list = root.querySelector<HTMLElement>('.test-options')!;
  const options = [...list.querySelectorAll<HTMLButtonElement>('[role="option"]')];
  const place = () => {
    if (list.hidden) return;
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop ?? 0, left = viewport?.offsetLeft ?? 0;
    const width = viewport?.width ?? innerWidth, height = viewport?.height ?? innerHeight;
    const r = trigger.getBoundingClientRect();
    const below = Math.max(0, top + height - r.bottom - 12);
    const above = Math.max(0, r.top - top - 12);
    const down = below >= Math.min(300, above);
    list.style.width = `${Math.min(320, width - 24)}px`;
    list.style.maxHeight = `${down ? below : above}px`;
    list.style.left = `${Math.max(left + 12, Math.min(r.left, left + width - list.offsetWidth - 12))}px`;
    list.style.top = `${down ? r.bottom + 4 : r.top - list.offsetHeight - 4}px`;
  };
  const close = (restore = false) => {
    list.hidden = true; trigger.setAttribute('aria-expanded', 'false');
    if (restore) trigger.focus({ preventScroll: true });
  };
  const open = (last = false) => {
    list.hidden = false; trigger.setAttribute('aria-expanded', 'true'); place();
    (last ? options.at(-1)! : options.find(b => b.dataset.test === ctx.currentId)!).focus({ preventScroll: true });
    (document.activeElement as HTMLElement).scrollIntoView({ block: 'nearest' });
  };
  trigger.addEventListener('click', () => list.hidden ? open() : close(true), { signal });
  trigger.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(e.key === 'ArrowUp'); }
  }, { signal });
  list.addEventListener('keydown', e => {
    let index = options.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') index = (index + 1) % options.length;
    else if (e.key === 'ArrowUp') index = (index - 1 + options.length) % options.length;
    else if (e.key === 'Home') index = 0;
    else if (e.key === 'End') index = options.length - 1;
    else if (e.key === 'Tab') { close(true); return; }
    else return;
    e.preventDefault(); options[index].focus({ preventScroll: true }); options[index].scrollIntoView({ block: 'nearest' });
  }, { signal });
  for (const option of options) option.addEventListener('click', () => { close(true); ctx.switchTo(option.dataset.test!); }, { signal });
  document.addEventListener('pointerdown', e => { if (!root.contains(e.target as Node)) close(); }, { signal });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); close(true); } }, { signal });
  window.addEventListener('resize', place, { signal });
  window.addEventListener('scroll', place, { signal, capture: true });
  window.visualViewport?.addEventListener('resize', place, { signal });
  window.visualViewport?.addEventListener('scroll', place, { signal });
}
