# NFQA-001: исправление после независимого REOPENED

6 декабря 2026, Europe/Moscow. Ветка NewFeature-05-12.

## Версии и история

Независимый ретест: [REPORT.md](../independent-retest/REPORT.md), commit `83dac55522483024c8c970337bc5f22f2782acd7`. SHA-256 исходного отчёта: `a4990d2765c50ca2a9bc91884e232ba58177c3efc216ffddd3e3b6095e4195e5`. Отчёт, JSON, скрипты и снимки оставлены без изменений; добавлен только `.gitattributes` для архивирования точных байтов. Предыдущие developer-retest доказательства также не переписывались.

История NFQA-001: OPEN (d1181de) → READY_FOR_RETEST (4389d87) → REOPENED (независимый QA, 83dac55) → READY_FOR_RETEST.

Исправление: e71c8e040ff356a2916231cfb7a6d3928ea22404. NFQA-002/NFQA-003 остаются CLOSED **по решению независимого QA на 83dac55**. Отдельная CSP-проверка остаётся VERIFIED на той же независимо проверенной версии; разработчик не присваивает им новые статусы VERIFIED/CLOSED.

## Причина и изменение

Предыдущее правило включало общую прокрутку только до высоты400px. При401px и выше форма вновь распределяла остаток высоты сжимаемому списку. При увеличенном тексте несжимаемые элементы занимали всё место, список получал высоту0. Закрытый green suite проверял увеличенный текст только на320×320 и не покрывал эту границу.

Форма теперь всегда имеет одну прокручиваемую область. Список сохраняет естественную высоту, не конкурирует за остаток места и не имеет собственной вложенной прокрутки. Это не новый частный breakpoint. Заголовок, список и действия доступны через обычную вертикальную прокрутку при любых размерах текста и окна; footer больше не считается постоянно закреплённым.

Действия используют перенос строк по фактической ширине, flex-basis:max-content и нормальный перенос текста. При нехватке места кнопки могут перейти в отдельные строки. Подпись «Продолжить» не обрезается. Размеры текста для проверки НЕ уменьшались.

## Исходный независимый repro — BEFORE/AFTER

Запускался **тот же** `qa/2026-12-06/independent-retest/repro-nfqa001.cjs`, файл не изменялся, Node server9196.

- BEFORE на83dac55: exit1, `{height:0,scrollHeight:904}`, [before-repro.log](before-repro.log).
- AFTER наe71c8e040ff356a2916231cfb7a6d3928ea22404: exit0, `{height:904,scrollHeight:904}`, [after-repro.log](after-repro.log).

Исходные снимки и измерения: [границы](../independent-retest/picker-boundaries.json), [cross-engine](../independent-retest/independent-measurements.json), [320×480 с увеличенным текстом](../independent-retest/picker-320x480-large.png). Это предыдущие доказательства83dac55, а не результаты нового фикса.

## Новый regression gate

`tests/browser/nfqa-boundaries.spec.ts` — 144 комбинации:

- 320×320/400/401/480/500/501/568/640;
- 375×568,390×844,768×1024,1440×900;
- две темы × обычный/увеличенный текст × Chromium/Firefox/WebKit.

Увеличенный текст идентичен независимому repro: заголовок36px; описание,label,button24px; line-height1.5. Это CSS-эмуляция, не реальный zoom Android/iOS.

В каждой комбинации проверяются:

1. Ненулевой список и прокручиваемая форма, отсутствие горизонтального overflow диалога.
2. Tab от «ТДР» по всем13 checkbox: ожидаемый элемент фокуса, видимая обводка и полное попадание checkbox в прокручиваемую область.
3. Достижимость всех четырёх действий; scrollWidth/scrollHeight и границы каждого текстового Range подтверждают, что подписи не обрезаны.
4. Пустой выбор → достижимая ошибка, список по-прежнему ненулевой.
5. ТДР → ровно5 шкал → успешное подтверждение.

Существующий NFQA/preset набор сохраняет отдельные сценарии отмены кнопкой/Escape, произвольных сохранённых наборов, изоляции трёх опросников, defaults/ТДР и двойного нажатия «Выбрать все». Старые ожидания всегда видимой кнопки заменены проверкой её реальной достижимости прокруткой; пороги/размеры текста не ослаблены.

Результаты измерений и границы подписей всех144 случаев: `matrix.json`; снимки/actions.json/measurements.json в `proof/`; SHA-256 в `manifest.json`. Цвета, формулы, нормы, backend, CSP и зависимости не менялись.

## Результаты

Проверенный код и тесты: **e71c8e040ff356a2916231cfb7a6d3928ea22404**. Windows, Node24.19.0, Playwright1.64.1.

| Движок | PASS | FAIL | SKIP |
|---|---:|---:|---:|
| chromium | 158 | 0 | 0 |
| firefox | 157 | 0 | 1 |
| webkit | 158 | 0 | 0 |

**473 PASS,0 FAIL,1 SKIP /474**,10.4мин,3 workers без добавленных retries: [browser.log](browser.log). Единственный SKIP — неподдерживаемый isMobile Firefox; все обычные viewport/keyboard/NFQA/CSP проверки Firefox выполнены.

- Новая boundary-матрица: **144/144 PASS**, [matrix.json](matrix.json), [manifest.json](manifest.json).
- [unit.log](unit.log):142/142 PASS,16 файлов.
- [build.log](build.log):TypeScript,Node/client,headers,check-leaks PASS,22файла/105отпечатков.
- Исходный независимый repro: BEFORE exit1 → AFTER exit0.

NFQA-001: **READY_FOR_RETEST**, не VERIFIED/CLOSED. Для независимой проверки повторить критерии на этом commit или последующем docs-only commit с тем же исполняемым кодом.

## Воспроизведение

```powershell
npm run build:cloudflare
npx playwright test tests/browser/nfqa-boundaries.spec.ts
npx playwright test
# В отдельной консоли: $env:PORT='9196'; npm start
node qa/2026-12-06/independent-retest/repro-nfqa001.cjs
```

Исходный независимый report остаётся NOT READY FOR RELEASE для83dac55. Этот документ — передача исправления на независимый ретест, не разрешение на production release. Реальные телефоны/Telegram WebView, browser zoom, screen reader и полный WCAG NOT_RUN. Push и deploy в рамках этого исправления не выполнялись.
