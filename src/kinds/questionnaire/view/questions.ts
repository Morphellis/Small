/*
 * Список вопросов: строка с кнопками ответа, строка ключа (видна при «Показать ключ») и строка
 * «что дал этот ответ». Вопросы строятся один раз, дальше обновляется только изменившийся вопрос.
 * Ключ приходит с сервера после показа вопросов — тогда его строки и подсветку дорисовывает applyKeys.
 */
import { escapeHtml } from "../../../app/html";
import { answerEffect } from "../model";
import type { LastAnswer } from "../model";
import type { Answer, MaybeAnswer } from "../types";
import { keyDirections } from '../training';
import { WORD, type ViewCtx } from "./context";

/** Направление ответа по прямому ключу выбранных шкал. */
function keyLineHtml(v: ViewCtx, i: number): string {
  if (!v.keysReady) return `<span class="key-label">Решебник:</span><span class="none">загружается…</span>`;
  const keys = v.keys[i].filter((k) => v.focus.has(k.scale));
  if (!keys.length) return `<span class="none">Нет подсказок для выбранных шкал.</span>`;
  const directions = keyDirections(keys,v.focus);
  const parts = (['raise','hold'] as const).flatMap(goal=>(['Y','N'] as const).flatMap(a=>{
    const list=directions.filter(k=>k.answer===a&&k.goal===goal).map(k=>k.scale);
    const action=goal==='hold'?'НЕ повышать':'повысить';
    return list.length?[`<span class="tag" data-answer="${a}" data-goal="${goal}">Чтобы ${action} ${list.length>1?'шкалы':'шкалу'} ${escapeHtml(list.map(s=>v.def.scaleInfo[s].name).join(', '))}, ответьте <b class="ans-${a}">«${WORD[a]}»</b>.</span>`]:[];
  }));
  const conflict=new Set(directions.map(k=>k.answer)).size>1?'<span class="key-conflict">Для этих шкал нужны разные ответы.</span>':'';
  return `<span class="key-label">Решебник:</span>${parts.join(`<span class="sep">·</span>`)}${conflict}`;
}

/** Подсветка следует учебным направлениям: L/F не повышаем, остальные повышаем. */
function keyAnswers(v: ViewCtx, i: number): Answer[] {
  return [...new Set(keyDirections(v.keys[i],v.focus).map(k=>k.answer))];
}

export function buildQuestions(v: ViewCtx, list: HTMLElement): void {
  const buttons = `<button type="button" data-a="Y">Да</button><button type="button" data-a="N">Нет</button>` +
    (v.dk ? `<button type="button" data-a="?">Не знаю</button>` : "");
  const html = v.def.questions.map((text, i) =>
    `<li class="q" id="q-${i + 1}" data-i="${i}">` +
    `<span class="q-num">${i + 1}</span>` +
    `<div class="q-body"><p class="q-text">${escapeHtml(text)}</p><div class="q-key" hidden>${keyLineHtml(v, i)}</div></div>` +
    `<div class="q-btns" role="group" aria-label="Ответ на вопрос ${i + 1}">${buttons}</div><div class="q-impact" hidden></div></li>`
  );
  // Одна вставка целиком быстрее, чем сотни отдельных (566 вопросов СМИЛ).
  list.innerHTML = html.join("");
}

/** Ключ пришёл: пояснения и подсветка ответов для выбранных учебных целей. */
export function applyKeys(v: ViewCtx, list: HTMLElement): void {
  for (const li of list.children) {
    const i = Number((li as HTMLElement).dataset.i);
    const key=li.querySelector(".q-key")!;
    key.innerHTML = keyLineHtml(v, i);
    key.classList.toggle("is-empty",v.keysReady&&!v.keys[i].some(k=>v.focus.has(k.scale)));
    li.querySelectorAll('.scores-key').forEach(b => b.classList.remove('scores-key'));
    for (const a of keyAnswers(v, i)) li.querySelector(`button[data-a="${a}"]`)!.classList.add("scores-key");
  }
}

/** Почему ответ не дал баллов (или что дал бы другой ответ). */
export function noScoreText(v: ViewCtx, i: number, a: Answer): string {
  if (a === "?") return "Ответ «Не знаю» не добавляет баллы";
  if (!v.keysReady) return "";
  const { other, alt } = answerEffect(v.keys[i], v.focus, a);
  return other.length
    ? `«${WORD[a]}» не добавляет баллы по выбранным шкалам. «${WORD[alt]}» добавляет баллы: ${escapeHtml(other.map(s => `${s}: ${v.def.scaleInfo[s].title}`).join(', '))}`
    : "Ответ не влияет на отслеживаемые шкалы";
}

/*
 * Влияние ответа по ключу теста (только шкалы из focus): в какие шкалы он засчитан, либо что баллов не даёт.
 * Не зависит от остальных ответов, поэтому строка остаётся под вопросом, пока ответ не сняли или не сменили.
 */
function impactHtml(v: ViewCtx, i: number, a: Answer): string {
  if (a !== "?") {
    const { mine } = answerEffect(v.keys[i], v.focus, a);
    if (mine.length) return `<span class="lead">Ответ «${WORD[a]}» добавляет баллы:</span>` + mine.map((s) => `<span class="chip plus"><b>${escapeHtml(s)}: ${escapeHtml(v.def.scaleInfo[s].title)}</b></span>`).join("");
  }
  return `<span class="quiet">${noScoreText(v, i, a)}</span>`;
}

export function renderQuestion(v: ViewCtx, li: HTMLElement, i: number, a: MaybeAnswer, state: { cur: boolean; last: boolean }, change: LastAnswer | null = null): void {
  for (const b of li.querySelectorAll<HTMLButtonElement>("button")) {
    const on = b.dataset.a === a;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  }
  const impact = li.querySelector<HTMLElement>(".q-impact")!;
  impact.hidden = a === null || !v.keysReady;
  if (!impact.hidden) impact.innerHTML = impactHtml(v, i, a!);
  if (change?.changed.length) {
    impact.hidden = false;
    impact.innerHTML = `<span class="lead">${a === null ? 'Ответ снят.' : `После ответа «${WORD[a]}»:`}</span>` + change.changed.map(s => `<span class="chip plus"><b>${escapeHtml(s)}: ${escapeHtml(v.def.scaleInfo[s].title)}</b><span>Т-балл: ${v.fmtT(change.before.t[s], change.before.extrapolated[s])} → ${v.fmtT(change.after.t[s], change.after.extrapolated[s])}</span></span>`).join('');
  }
  li.classList.toggle("last", state.last && a !== null);
  li.classList.toggle("cur", state.cur);
}
