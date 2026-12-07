import { readString, writeString } from "./storage";

const KEY = "trainer-shortcuts";
let enabled = readString(KEY) === "on";
export const shortcutsEnabled = () => enabled;

export function bindShortcuts(button: HTMLElement, signal: AbortSignal, luscher = false): void {
  let help: HTMLElement | null = null;
  let timer: number | undefined;
  const hide = () => {
    window.clearTimeout(timer);
    if (help?.contains(document.activeElement)) {
      const target = button.getClientRects().length ? button : button.closest('details')?.querySelector('summary');
      target?.focus({ preventScroll: true });
    }
    help?.remove();
    help = null;
  };
  const show = () => {
    hide();
    help = document.createElement('aside');
    help.className = 'shortcut-help';
    help.setAttribute('aria-label', 'Подсказка о горячих клавишах');
    help.innerHTML = `<div class="shortcut-help-head"><h2>Горячие клавиши</h2><button type="button" aria-label="Закрыть подсказку о горячих клавишах"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><div role="status" aria-live="polite">${luscher
      ? '<p><kbd>1</kbd>–<kbd>9</kbd> — выбрать карточку по её месту в ряду.</p><p><kbd>Backspace</kbd> — отменить выбор.</p><p><kbd>Enter</kbd> — продолжить после паузы.</p>'
      : '<p><kbd>1</kbd> — Да · <kbd>2</kbd> — Нет · <kbd>3</kbd> — Не знаю.</p><p><kbd>0</kbd>, <kbd>Backspace</kbd> или <kbd>Delete</kbd> — снять ответ.</p><p><kbd>↑</kbd> <kbd>↓</kbd> — перейти к другому вопросу.</p>'}</div>`;
    help.querySelector('button')!.addEventListener('click', hide, { signal });
    document.body.append(help);
    timer = window.setTimeout(hide, 7000);
  };
  const render = () => {
    button.setAttribute("aria-pressed", String(enabled));
    button.setAttribute("aria-label", `Горячие клавиши: ${enabled ? "включены" : "выключены"}`);
    button.title = `Горячие клавиши ${enabled ? "включены — отключить" : "выключены — включить"}`;
    button.querySelector('.shortcut-state')!.textContent = enabled ? 'Вкл' : 'Выкл';
  };
  button.addEventListener("click", () => {
    enabled = !enabled;
    writeString(KEY, enabled ? "on" : "off");
    render();
    if (enabled) show(); else hide();
  }, { signal });
  signal.addEventListener('abort', () => { window.clearTimeout(timer); help?.remove(); help = null; }, { once: true });
  render();
  if (enabled) show();
}

export function isTyping(target: EventTarget | null): boolean {
  return target instanceof Element && !!target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="tablist"], .test-switch, .shortcut-help');
}
