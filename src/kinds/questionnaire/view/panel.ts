/*
 * Липкая панель опросника: плашка достоверности, «что изменил последний ответ» и полоска шкал.
 */
import { escapeHtml, plural } from "../../../app/html";
import type { LastAnswer } from "../model";
import type { MaybeAnswer, Profile } from "../types";
import { signed, WORD, type ViewCtx } from "./context";
import { noScoreText } from "./questions";

/*
 * Изменение Т-баллов после последнего ответа, включая влияние поправки K.
 */
export function renderImpact(v: ViewCtx, box: HTMLElement, last: LastAnswer | null, answer: MaybeAnswer): void {
  if (!last) {
    box.className = "impact is-empty";
    box.innerHTML = `<span class="impact-empty">Ответьте на вопрос. Здесь появятся изменения шкал.</span>`;
    return;
  }
  const { q: i, before, after } = last;
  const badge = answer === null ? `<span class="ans none">снят</span>` : `<span class="ans ${answer === "?" ? "dk" : answer}">${WORD[answer]}</span>`;
  const chips = last.changed.map((s) => {
    const dT = after.t[s] - before.t[s];
    const down = dT < 0;
    return `<span class="imp-chip${down ? " minus" : ""}" title="${escapeHtml(v.scaleLabel(s))}"><b>${escapeHtml(s)}</b><span class="imp-scale-name">${escapeHtml(v.def.scaleInfo[s].title)}</span>` +
      `<span class="t">Т-балл: ${v.fmtT(before.t[s], before.extrapolated[s])} → ${v.fmtT(after.t[s], after.extrapolated[s])}</span></span>`;
  });
  const others = last.changedAll.filter((s) => !v.focus.has(s));
  const more = others.length ? `<span class="imp-more">Изменились шкалы вне выбранного списка: ${escapeHtml(others.map(s => `${s}: ${v.def.scaleInfo[s].title}`).join(', '))}</span>` : "";
  const body = chips.length
    ? `<span class="imp-label">Изменились:</span>${chips.join("")}${more}`
    : `<span class="imp-note">${others.length ? "Выбранные шкалы не изменились." : answer === null ? "Ответ снят. Шкалы не изменились." : noScoreText(v, i, answer)}</span>${more}`;
  box.className = "impact " + (chips.length ? "hit" : "miss");
  const first = last.changed[0];
  const preview = first ? `${escapeHtml(v.def.scaleInfo[first].title)}: Т ${v.fmtT(before.t[first], before.extrapolated[first])} → ${v.fmtT(after.t[first], after.extrapolated[first])}${last.changed.length > 1 ? ` · ещё ${last.changed.length - 1}` : ''}` : (others.length ? 'Изменились шкалы вне выбранного списка' : 'Выбранные шкалы без изменений');
  box.innerHTML = `<details class="impact-details"${matchMedia('(min-width:1001px)').matches ? ' open' : ''}><summary>Вопрос ${i + 1} · ${preview}<span class="impact-expand">Подробнее</span></summary>` +
    `<div class="imp-q"><div class="imp-q-head">Вопрос ${i + 1} ${badge}</div><div class="imp-q-text">${escapeHtml(v.def.questions[i])}</div></div>` +
    `<div class="imp-body">${body}</div></details>`;
}

/** Полоска шкал. Неотслеживаемые свёрнуты в кнопку «ещё N шкал» (кроме только что изменившихся). */
export function renderStrip(v: ViewCtx, box: HTMLElement, profile: Profile, last: LastAnswer | null, showAll: boolean): void {
  const changed = new Set(last ? last.changed : []);
  const exceeded = new Set(profile.validity.checks.filter((c) => c.exceeded).map((c) => c.scale));
  let hidden = 0;
  const cells: string[] = [];
  for (const s of v.order) {
    if (!showAll && !v.focus.has(s) && !changed.has(s)) { hidden++; continue; }
    const g = v.def.scaleInfo[s].group === "control" ? "ctrl" : "clin";
    const t = (profile.extrapolated[s] ? "≈" : "") + Math.round(profile.t[s]);
    // Сдвиг Т после последнего ответа: красный — вверх, синий — вниз.
    let dt = "", dn = "";
    if (changed.has(s)) {
      const diff = profile.t[s] - last!.before.t[s];
      dt = `<em>${signed(diff, Math.min(v.def.tDigits, 1))}</em>`;
      if (diff < 0) dn = "dn";
    }
    const cls = ["sc", g, profile.level[s] ? "lv-" + profile.level[s] : "", exceeded.has(s) ? "invalid" : "", dn,
      changed.has(s) ? "changed" : "", v.focus.has(s) ? "" : "other"].filter(Boolean).join(" ");
    cells.push(`<div class="${cls}" title="${v.scaleLabel(s)}: Т ${t}, сырые с поправкой ${profile.corrected[s]}"><b>${s}</b>${dt}<span>${t}</span><small>${profile.corrected[s]}</small></div>`);
  }
  if (v.dk) {
    if (showAll) cells.push(`<div class="sc other" title="Ответов «Не знаю»"><b>?</b><span>${profile.dontKnow}</span><small>&nbsp;</small></div>`);
    else hidden++;
  }
  if (hidden) cells.push(`<button type="button" class="more-chip" data-more aria-expanded="false">ещё ${hidden} ${plural(hidden, "шкала", "шкалы", "шкал")} ▾</button>`);
  else if (showAll && v.order.some((s) => !v.focus.has(s))) cells.push(`<button type="button" class="more-chip" data-more aria-expanded="true">свернуть ▴</button>`);
  box.innerHTML = cells.join("");
}

export interface ValidityEls {
  root: HTMLElement;
  summary: HTMLElement;
}

export function renderValidity(v: ViewCtx, els: ValidityEls, profile: Profile): void {
  const { valid, checks } = profile.validity;
  const unit = (c: { unit: string }) => (c.unit ? " " + c.unit : "");
  const incomplete = profile.answered < v.n;
  els.root.classList.toggle("pending", incomplete && valid);
  els.root.classList.toggle("bad", !valid);
  if (valid) {
    // По сырым баллам: «L 2 из 4»; по Т-баллам: «L 49 Т, до 70».
    const counts = checks.map((c) => (c.unit ? `${c.scale} ${c.value}${unit(c)}, до ${c.limit}` : `${c.scale} ${c.value} из ${c.limit}`)).join(" · ");
    els.summary.innerHTML = incomplete
      ? `<b><span class="vt">Тест не завершён</span></b><span class="v-counts">${profile.answered} из ${v.n}</span>`
      : `<b>${v.def.id==='smol'?'':'✓'}<span class="vt"> Достоверен</span></b><span class="v-counts">${counts}</span>`;
    return;
  }
  const bad = checks.filter((c) => c.exceeded);
  els.summary.innerHTML = incomplete
    ? `<b><span class="vt">Тест не завершён</span></b><span class="v-counts">${profile.answered} из ${v.n}</span>`
    : `<b>${v.def.id==='smol'?'':'✗'}<span class="vt"> Недостоверен</span></b><span class="v-counts">${bad.map((c) => `${c.scale} = ${c.value}${unit(c)}, допустимо до ${c.limit}`).join(" · ")}</span>`;

}
