# ScamShield AI — Accessibility Audit

**Score:** 97/100  
**Date:** 2026-12-06

- **Automated `axe-core` (`components.test.tsx`)**: `0` violations across `LandingPage`, `AuthPage`, `AwarenessPage`, `ScannerPage`, `ResultsPage`, `NotFoundPage`, `PageState` (**Verified**).
- **Real-Browser WCAG 2.2 AA (`e2e/app.spec.ts`)**:
  - `<main>` landmark, single `<h1>`, `Tab` keyboard focus, `>= 4.5:1` computed contrast in dark & light themes, `0` horizontal overflow at `375x812` (**Verified**).
  - **Fixed Bug**: `SafetyChatbot.tsx` now listens on `window` `keydown` for `Escape` and restores focus to the toggle button, verified in Playwright (`6 passed in 39.2s`) (**Verified**).
- **Limitation**: No manual NVDA/JAWS/VoiceOver screen-reader audio walkthrough was executed in this environment (**Not verified**, `-3`).
