# Developer retest — release review 2026-12-07

Source baseline: `14a354f0bf15d9cad5147a944ea169f89dbe804a`, branch `NewFeature-05-12`.
Product fixes: `0ba4bc6` (NFQA-008, NFQA-009, UX-R01 and initial NFQA-010 corrections). Follow-up `ec6e9aa` waits for the asynchronously loaded test before accepting its scale dialog. Test-only follow-up `200b2e4` explicitly asserts the recovered server profile, taps all three mark colors, and changes/restores/removes a genuinely scoring L/F answer (L 73→70→73→70, F 76→73→76→73).

## Changes

- **NFQA-009:** retained the agreed educational L/F boundaries (green 0–50, yellow >50–75, red >75). Replaced all validity conclusions in these marks with educational-range descriptions. The header and its details still use the existing server validity rules, without changing norms, formulas, answers or thresholds. Actual 566-answer F=76 (valid) and L=73 (invalid) fixtures are checked against the real server in table/bars, both themes and 375×667 / 390×844. Replacement and removal of an answer are recalculated through the API.
- **NFQA-008:** marks are keyboard-focusable buttons. A tap or Enter opens a visible, non-modal explanation constrained to the viewport. Close and Escape return focus to the mark; Escape does not also close the results panel. Explanations are removed on a view/profile rerender and on leaving the questionnaire. Hover titles and accessible names remain available.
- **NFQA-010:** smoke now opens the test dropdown and actions menu, confirms initial scale selection, dismisses the enabled keyboard-help popup with its actual close button, opens mobile results before interacting with the result strip, and waits for an asynchronous test mount. Click hit-testing, numerical checks, downstream effects, real calculations, progress persistence and recovery checks are retained. The pending-initial-score scenario no longer demands that the deliberately held request finish before the recovery action.
- **UX-R01:** an empty key is compact neutral text without a separate colored background or repeated “Ключ:” label. Substantive directions/conflicts remain unchanged. The neutral class is recalculated after scale selection; pending keys keep the loading state.

## Boundary coverage

Unit tests call the existing SMIL validity rule at L=70/71 and F=75/76/80/81 and separately verify educational wording. These are exact rule-input boundaries, not claims that every integer can be produced by questionnaire answers. With current integer raw scores, L moves 70→73; F moves 73→76→80→84. Real completed fixtures cover the two demonstrated contradictions without mocked profile data. Existing synthetic UI boundary/rollback tests remain a separate rendering check, not evidence for real scoring.

## Evidence before and after

The baseline remains the independent report `../release-review/REPORT.md`, with original evidence and defect history intact. Copies `F-bars-before.png`, `L-header-before.png`, `tap-before.png`, `empty-guidance-before.png` retain selected BEFORE examples; their originals are in the supplied QA reports.

AFTER: real-profile screenshots and JSON response attachments in `browser-final-artifacts/release-review-*`; `*-empty-after.png` / `*-hint-after.png` show all three questionnaires in both themes at both requested widths. `empty-guidance-after.json` records transparent empty backgrounds and retained substantive text. `initial-recovery.cjs/json/log` independently verifies a successful second server response with one answered question in all three engines. `key-loading.cjs/json/log` verifies that held keys are not rendered as empty guidance, in all three questionnaires and engines.

Initial failed diagnostic attempts are retained: `new-tests-first-attempt.log` exposed Escape bubbling to the results panel (fixed); its MMIL fixture query incorrectly requested default rather than all selected keys (corrected). `smoke-first-attempt.log` records remaining old navigation assumptions. `smoke-race-attempt.log` records the subsequent asynchronous-mount race. These failures are not silently counted as passing scenarios.

The first full browser attempt (`browser-full.log`, `browser-artifacts/`) was interrupted, not counted as a completed run. Concurrent smoke builds briefly removed client chunks: the retained NFQA-001 Chromium trace contains three HTTP 404 responses for JS assets. A Firefox import timeout also occurred; its individual root cause is not proven. Both scenarios are retained and repeated in the clean full run. The final run uses stable build files, whose hashes are recorded before and after. Temporary unpacked Playwright trace directories from the interrupted process are retained locally and excluded from Git; failure trace ZIPs and their error contexts are retained.

## Results

- Cloudflare build (TypeScript, server/client Vite, leak and header checks): PASS; see build.log.
- Unit: **172 PASS / 17 files**, unit.log.
- Complete stable-build Playwright run: **738 scenarios: 737 PASS, 0 FAIL, 1 SKIP, 0 flaky**, 22.7 minutes. Chromium/Firefox/WebKit; browser-final.json/log and browser-summary.json. The existing Firefox isMobile skip remains; ordinary viewport coverage runs.
- Final smoke: **1104 PASS, 0 FAIL, 0 pageerror**, widths 320/390/1440, smoke-final.log and smoke-shots-final/.
- After the full run, only two existing test scenarios were strengthened (no runtime changes): **30 PASS**, all three engines, strengthened.json/log/artifacts. This is a separate run, not added to the 738 full-run total. The full run used product revision ec6e9aa; the stricter CI assertions are at 200b2e4.
- All **25 built files** have identical before/after SHA-256; build-integrity.json.
- Additional key-loading checks: 9 PASS. Independent real-server initial recovery: 3 PASS.

**NFQA-008, NFQA-009, NFQA-010: READY_FOR_RETEST. UX-R01: implemented, READY_FOR_RETEST.** Source fix: 0ba4bc6; NFQA-010 follow-ups: ec6e9aa / 200b2e4. See results.json. No issue is declared VERIFIED or CLOSED by this developer retest.

## Release gate

No push or deploy. No independent VERIFIED/CLOSED decision. Physical Android/iOS, native Telegram WebView, screen readers, system zoom, load testing, full security/clinical validation and production Worker runtime remain NOT_RUN in this developer retest. The historical independent NOT READY verdict is not overwritten. Independent QA must retest the fixes before a release decision.
