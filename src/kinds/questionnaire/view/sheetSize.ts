import type { Scope } from '../../../app/scope';

/** Height belongs to the sheet; only its content scrolls. */
export function bindSheetSize(root: HTMLElement, side: HTMLElement, scope: Scope): void {
  const handle = root.querySelector<HTMLButtonElement>('#sheetHandle')!;
  const expand = root.querySelector<HTMLButtonElement>('#sideExpand')!;
  let expanded = false;
  let start: { id:number; y:number; height:number } | null = null;
  let dragged = false;
  const maximum = () => Math.max(120, (window.visualViewport?.height ?? innerHeight) - 12);
  function resize(height: number) {
    const value = Math.min(maximum(), Math.max(220, height));
    side.style.setProperty('--profile-height', `${value}px`);
    expanded = value >= maximum() - 24;
    for (const button of [handle, expand]) {
      button.setAttribute('aria-expanded', String(expanded));
      button.setAttribute('aria-label', expanded ? 'Свернуть панель шкал' : 'Развернуть панель шкал');
    }
    expand.textContent = expanded ? 'Свернуть' : 'Развернуть';
  }
  function toggle() { resize(expanded ? innerHeight * .52 : maximum()); }
  scope.on(expand, 'click', toggle);
  scope.on(handle, 'click', () => { if (!dragged) toggle(); });
  scope.on(handle, 'pointerdown', e => {
    if (e.button !== 0) return;
    start = {id:e.pointerId, y:e.clientY, height:side.getBoundingClientRect().height};
    dragged = false;
    handle.setPointerCapture(e.pointerId);
  });
  scope.on(handle, 'pointermove', e => {
    if (!start || start.id !== e.pointerId) return;
    if (Math.abs(e.clientY - start.y) > 5) dragged = true;
    if (dragged) resize(start.height + start.y - e.clientY);
  });
  const stop = () => { start = null; scope.timeout(() => { dragged = false; }, 0); };
  scope.on(handle, 'pointerup', stop);
  scope.on(handle, 'pointercancel', stop);
  scope.on(handle, 'lostpointercapture', () => { start = null; });
  scope.on(handle, 'keydown', e => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault(); e.stopPropagation();
    resize(side.getBoundingClientRect().height + (e.key === 'ArrowUp' ? 64 : -64));
  });
  scope.on(window, 'resize', () => {
    if (side.style.getPropertyValue('--profile-height')) resize(expanded ? maximum() : side.getBoundingClientRect().height);
  });
}
