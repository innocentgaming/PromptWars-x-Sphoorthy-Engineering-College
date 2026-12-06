# ScamShield AI — Improvement Log

**Date:** 2026-12-06

1. **ESLint Hygiene (`frontend/eslint.config.js`)**: Added `coverage`, `playwright-report`, and `test-results` to `ignores` → eliminated 2 warnings (`0 errors, 0 warnings`).
2. **Component Modularization**:
   - Extracted [ScanComparisonPanel.tsx](file:///d:/today%20challenage/scamshield-ai/frontend/src/components/ScanComparisonPanel.tsx) from `HistoryPage.tsx`.
   - Extracted [SessionManagementCard.tsx](file:///d:/today%20challenage/scamshield-ai/frontend/src/components/SessionManagementCard.tsx) from `SettingsPage.tsx`.
3. **Accessibility Fix (`frontend/src/components/SafetyChatbot.tsx`)**: Replaced `<section onKeyDown>` with a `window` `keydown` listener when `open === true` and restored focus to the toggle button on `Escape` close (verified by Playwright E2E).
4. **Performance Instrumentation**:
   - Added `INP` (`event` PerformanceObserver) alongside `TBT`, `FCP`, `LCP`, and `CLS` in [perf.spec.ts](file:///d:/today%20challenage/scamshield-ai/frontend/e2e/perf.spec.ts).
   - Added `test_ml_inference_latency_budget` (`p95 < 100ms` over 50 warmed predictions) in [test_ml_evaluation.py](file:///d:/today%20challenage/scamshield-ai/backend/app/tests/test_ml_evaluation.py).
5. **E2E Chatbot Coverage**: Expanded [app.spec.ts](file:///d:/today%20challenage/scamshield-ai/frontend/e2e/app.spec.ts) to test **AI Safety Assistant** opening, `1930` response, and `Escape` dismissal.
