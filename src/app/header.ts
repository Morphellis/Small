/*
 * Шапка любого теста: переключатель тестов, свои кнопки теста, тема и «Сбросить». Одинаковая разметка
 * и одинаковые id кнопок (keyBtn, themeBtn, resetBtn) у всех видов тестов — новый тест получает шапку одной строкой.
 */
import { bindShortcuts } from "./shortcuts";
import { escapeHtml } from "./html";
import type { Scope } from "./scope";
import { bindTestSwitch, testSwitchHtml } from "./testSwitch";
import { bindThemeButton } from "./theme";
import type { AppContext } from "./types";

export interface ButtonSpec {
  id: string;
  /** Подпись на широком экране. */
  label: string;
  /** Подпись на телефоне (по умолчанию та же). */
  short?: string;
  /** Доп. классы: btn-key, btn-ghost, btn-reset. */
  cls?: string;
  title?: string;
  /** Кнопка-переключатель: начальное aria-pressed. */
  pressed?: boolean;
}

export function buttonHtml(b: ButtonSpec): string {
  const pressed = b.pressed === undefined ? "" : ` aria-pressed="${b.pressed}"`;
  const title = b.title ? ` title="${escapeHtml(b.title)}" aria-label="${escapeHtml(b.title)}"` : "";
  return `<button type="button" class="btn ${b.cls ?? ""}" id="${b.id}"${pressed}${title}>` +
    `<span class="long">${escapeHtml(b.label)}</span><span class="short">${escapeHtml(b.short ?? b.label)}</span></button>`;
}

/** «Решебник» включает подсказки по ключу; состояние отражается в aria-pressed. */
export const keyButton = (pressed = false): ButtonSpec => ({ id: "keyBtn", label: "Решебник", cls: "btn-key", pressed });

export interface HeaderOptions {
  id?: string;
  /** Подпись панели для чтения с экрана. */
  label?: string;
  cls?: string;
  /** Сразу за переключателем тестов (например, плашка достоверности). */
  afterSwitch?: string;
  /** Кнопки теста перед темой и «Сбросить». */
  actions?: string[];
  extraActions?: string[];
  /** Строки под шапкой внутри липкой панели. */
  below?: string;
  resetTitle?: string;
}

export function headerHtml(ctx: AppContext, o: HeaderOptions = {}): string {
  return `
  <header class="panel ${o.cls ?? ""}"${o.id ? ` id="${o.id}"` : ""}${o.label ? ` aria-label="${escapeHtml(o.label)}"` : ""}>
    <div class="wrap">
      <div class="panel-head">
        ${testSwitchHtml(ctx)}
        ${o.afterSwitch ?? ""}
        <span class="spacer"></span>
        <div class="header-actions">
        ${(o.actions ?? []).join("\n        ")}
        <details class="header-tools" id="headerTools"><summary aria-label="Настройки" title="Настройки">···</summary><div class="header-tools-menu">
        ${(o.extraActions ?? []).join('\n')}
        <button type="button" class="btn btn-shortcuts" id="shortcutsBtn" aria-label="Горячие клавиши: выключены" aria-pressed="false"><span>Горячие клавиши</span><span class="shortcut-state" aria-hidden="true">Выкл</span></button>
        <button type="button" class="btn btn-theme" id="themeBtn" aria-label="Переключить тему"></button>
        ${buttonHtml({ id: "resetBtn", label: "Сбросить", short: "↺", cls: "btn-reset", title: o.resetTitle ?? "Сбросить результаты" })}
        </div></details>
        </div>
      </div>
      ${o.below ?? ""}
    </div>
  </header>`;
}

/** Оживить общую часть шапки: переключатель тестов и кнопку темы. */
export function bindHeader(root: ParentNode, ctx: AppContext, scope: Scope): void {
  bindTestSwitch(root, ctx, scope.signal);
  bindShortcuts(root.querySelector<HTMLElement>("#shortcutsBtn")!, scope.signal, ctx.currentId.startsWith('luscher'));
  bindThemeButton(root.querySelector<HTMLElement>("#themeBtn")!, scope.signal);
  const tools = root.querySelector<HTMLDetailsElement>('#headerTools')!;
  scope.on(document,'click',e => { if(!tools.contains(e.target as Node)) tools.open=false; });
  scope.on(document,'keydown',e => { if(e.key==='Escape' && tools.open){ tools.open=false; tools.querySelector('summary')?.focus(); } });
}

/** Показать состояние кнопки-переключателя. */
export function setPressed(btn: HTMLElement, on: boolean, labels?: { on: string; off: string }): void {
  btn.setAttribute("aria-pressed", String(on));
  if (labels) btn.querySelector(".long")!.textContent = on ? labels.on : labels.off;
}
