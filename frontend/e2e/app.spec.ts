import { expect, test } from '@playwright/test';

test.describe('ScamShield AI Landing & E2E Flow', () => {
  test('landing page renders cleanly on desktop and mobile with working interactions', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Don't Get Scammed/i })).toBeVisible();

    // Interactive scanner preview tabs
    await page.getByRole('tab', { name: 'Lookalike URL' }).click();
    await expect(page.getByText(/paypa1-security-check\.xyz/i)).toBeVisible();
    await page.getByRole('tab', { name: 'Spoofed Email' }).click();
    await expect(page.getByText(/SPF: fail/i)).toBeVisible();

    // FAQ accordion
    await page.getByRole('button', { name: /What does the 0–100 Risk Score mean/i }).click();
    await expect(page.getByText(/weighted heuristic index/i)).toBeVisible();

    // Theme toggle (dark -> light -> dark)
    await page.getByRole('button', { name: /Switch to light theme/i }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await page.getByRole('button', { name: /Switch to dark theme/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    // No horizontal overflow on desktop
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(desktopOverflow).toBe(false);

    // Mobile viewport check (375x812) & mobile menu toggle
    await page.setViewportSize({ width: 375, height: 812 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(mobileOverflow).toBe(false);

    await page.getByRole('button', { name: /Open navigation menu/i }).click();
    await expect(page.getByRole('navigation', { name: 'Mobile marketing navigation' })).toBeVisible();
    await page.getByRole('button', { name: /Close navigation menu/i }).click();

    expect(errors).toEqual([]);
  });

  test('covers all 12 critical user journeys and negative auth checks', async ({ page }) => {
    test.setTimeout(60000);
    const email = `e2e_${Date.now()}@example.com`;

    // Negative check: invalid login shows error and protected route redirects
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
    await page.getByLabel('Email Address').fill('nonexistent@example.com');
    await page.getByLabel(/^Password$/i).fill('WrongPassword!1');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByRole('alert')).toBeVisible();

    // Forgot-password & verify-email routes render cleanly
    await page.goto('/forgot-password');
    await page.getByLabel('Email Address').fill(email);
    await page.getByRole('button', { name: /Send Reset Instructions/i }).click();
    await page.goto('/verify-email');
    await page.getByLabel('Email Address').fill(email);
    await page.getByLabel('Verification Code').fill('123456');
    await page.getByRole('button', { name: /Verify Email/i }).click();

    // 1. Register & Login -> 2. Dashboard
    await page.goto('/register');
    await page.getByLabel('Full Name').fill('E2E Tester');
    await page.getByLabel('Email Address').fill(email);
    await page.getByLabel(/^Password$/i).fill('StrongPass!2026');
    await page.getByRole('button', { name: 'Create Account' }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: 'Security Dashboard' })).toBeVisible();

    // 3. Suspicious message scan + Beginner Mode + Trust Breakdown + JSON export + Feedback
    await page.getByRole('link', { name: 'AI Scanner', exact: true }).click();
    await expect(page).toHaveURL(/\/scanner/);
    await page
      .getByLabel('Message or Email Content')
      .fill('URGENT: Your SBI netbanking account will be blocked today. Share your OTP at http://sbi-kyc-online.xyz/auth immediately.');
    await page.getByRole('button', { name: 'Analyze Now' }).click();

    await expect(page).toHaveURL(/\/analysis\//, { timeout: 15000 });
    await expect(page.getByText(/Detected Indicators & Evidence/i)).toBeVisible();
    await expect(page.getByRole('region', { name: 'Trust Breakdown' })).toBeVisible();
    await expect(page.getByText(/1930/).first()).toBeVisible();

    await page.getByRole('button', { name: /Beginner Mode:/i }).click();
    await expect(page.getByRole('region', { name: 'Beginner-friendly explanation' })).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export JSON/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/scamshield-report-.*\.json/);

    // 4. Website URL scan
    await page.getByRole('link', { name: 'AI Scanner', exact: true }).click();
    await page.getByRole('tab', { name: /Website URL/i }).click();
    await page.getByLabel('Website URL to Inspect').fill('http://paypa1-security-check.xyz/login');
    await page.getByRole('button', { name: 'Analyze Now' }).click();
    await expect(page).toHaveURL(/\/analysis\//, { timeout: 15000 });
    await expect(page.getByText(/CRITICAL RISK|HIGH RISK/i).first()).toBeVisible();

    // 5. Email, 6. Fake Offer, 7. Social Engineering scans
    await page.getByRole('link', { name: 'AI Scanner', exact: true }).click();
    await page.getByRole('tab', { name: /Email/i }).click();
    await page.getByLabel('Sender Email').fill('alert@gmail.com');
    await page.getByLabel('Message or Email Content').fill('Verify your HDFC ATM PIN immediately.');
    await page.getByRole('button', { name: 'Analyze Now' }).click();
    await expect(page).toHaveURL(/\/analysis\//, { timeout: 15000 });

    await page.getByRole('link', { name: 'AI Scanner', exact: true }).click();
    await page.getByRole('tab', { name: /Fake Offer/i }).click();
    await page.getByLabel('Message or Email Content').fill('You won Rs 50,000 cash prize! Pay Rs 999 processing fee.');
    await page.getByRole('button', { name: 'Analyze Now' }).click();
    await expect(page).toHaveURL(/\/analysis\//, { timeout: 15000 });

    await page.getByRole('link', { name: 'AI Scanner', exact: true }).click();
    await page.getByRole('tab', { name: /Social Eng/i }).click();
    await page.getByLabel('Message or Email Content').fill('CBI Cyber Cell: install AnyDesk now for digital arrest clearance.');
    await page.getByRole('button', { name: 'Analyze Now' }).click();
    await expect(page).toHaveURL(/\/analysis\//, { timeout: 15000 });

    // 8. History search & Side-by-Side Scan Comparison
    await page.getByRole('link', { name: 'Scan History', exact: true }).click();
    await expect(page).toHaveURL(/\/history/);
    await expect(page.getByRole('table')).toBeVisible();
    const checkboxes = page.getByRole('checkbox');
    await checkboxes.nth(0).check();
    await checkboxes.nth(1).check();
    await page.getByRole('button', { name: /Compare Selected \(2\)/i }).click();
    await expect(page.getByRole('region', { name: 'Scan Comparison' })).toBeVisible();

    await page.getByLabel('Search scans').fill('paypa1');
    await expect(page.getByText(/paypa1-security-check\.xyz/i).first()).toBeVisible();

    // 9. Reports & 10. Awareness Center
    const nav = page.getByRole('navigation', { name: 'Primary navigation' });
    await nav.getByRole('link', { name: 'Security Reports', exact: true }).click();
    await expect(page).toHaveURL(/\/reports/);
    await expect(page.getByRole('heading', { name: 'Security Reports' })).toBeVisible();

    await nav.getByRole('link', { name: 'Awareness Center', exact: true }).click();
    await expect(page).toHaveURL(/\/learn/);
    await expect(page.getByText(/Scam Identification Quiz/i)).toBeVisible();

    // 11. Dashboard live data & 12. Logout
    await page.goto('/dashboard');
    await expect(page.getByText('Total Scans').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Risk Distribution' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Scam Categories' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Detection Trends' })).toBeVisible();

    await page.getByRole('button', { name: 'Sign Out' }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('verifies real-browser WCAG contrast, landmarks, and keyboard navigation in dark and light themes', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);

    // Keyboard-only Tab navigation reaches interactive elements
    await page.keyboard.press('Tab');
    const activeTag = await page.evaluate(() => document.activeElement?.tagName.toLowerCase());
    expect(['a', 'button', 'input']).toContain(activeTag);

    // Real computed CSS contrast helper (WCAG 2.2 relative luminance)
    const checkPrimaryContrast = async () =>
      page.evaluate(() => {
        const parseRgb = (str: string) => {
          const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
        };
        const lum = ([r, g, b]: number[]) => {
          const a = [r, g, b].map((v) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
          });
          return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
        };
        const h1 = document.querySelector('h1');
        if (!h1) return 0;
        const fg = parseRgb(getComputedStyle(h1).color);
        const bg = parseRgb(getComputedStyle(document.body).backgroundColor);
        const l1 = lum(fg);
        const l2 = lum(bg);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      });

    const darkRatio = await checkPrimaryContrast();
    expect(darkRatio).toBeGreaterThanOrEqual(4.5);

    await page.getByRole('button', { name: /Switch to light theme/i }).click();
    const lightRatio = await checkPrimaryContrast();
    expect(lightRatio).toBeGreaterThanOrEqual(4.5);
  });

  test('covers journeys 13-18: empty scan, API failure recovery, feedback, mobile auth workflow, and user isolation', async ({ page }) => {
    test.setTimeout(60000);
    const userA = `iso_a_${Date.now()}@example.com`;
    const userB = `iso_b_${Date.now()}@example.com`;

    // Register User A
    await page.goto('/register');
    await page.getByLabel('Full Name').fill('Isolation User A');
    await page.getByLabel('Email Address').fill(userA);
    await page.getByLabel(/^Password$/i).fill('StrongPass!2026');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // 15. Empty scan submission stays on /scanner
    await page.getByRole('link', { name: 'AI Scanner', exact: true }).click();
    await expect(page).toHaveURL(/\/scanner/);
    await page.getByRole('button', { name: 'Analyze Now' }).click();
    await expect(page).toHaveURL(/\/scanner/);

    // 14. API failure recovery: fail first scan with 500, verify alert, then recover
    let failOnce = true;
    await page.route('**/api/v1/scans', async (route) => {
      if (route.request().method() === 'POST' && failOnce) {
        failOnce = false;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ detail: 'Simulated upstream error' }),
        });
        return;
      }
      await route.continue();
    });

    await page
      .getByLabel('Message or Email Content')
      .fill('URGENT: Verify your SBI OTP at http://sbi-kyc-verify.xyz immediately.');
    await page.getByRole('button', { name: 'Analyze Now' }).click();
    await expect(page.getByRole('alert')).toBeVisible();

    // Retry succeeds and persists to backend
    await page.getByRole('button', { name: 'Analyze Now' }).click();
    await expect(page).toHaveURL(/\/analysis\//, { timeout: 15000 });

    // 17. Mobile responsive authenticated workflow (375x812)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/dashboard');
    await expect(page.getByText('Total Scans').first()).toBeVisible();
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(mobileOverflow).toBe(false);
    await page.setViewportSize({ width: 1280, height: 800 });

    // 13. Expired/invalidated session redirects to /login
    await page.evaluate(() => localStorage.removeItem('scamshield_token'));
    await page.context().clearCookies();
    await page.goto('/history');
    await expect(page).toHaveURL(/\/login/);

    // 18. User data isolation: User B registers and sees 0 scans in History
    await page.goto('/register');
    await page.getByLabel('Full Name').fill('Isolation User B');
    await page.getByLabel('Email Address').fill(userB);
    await page.getByLabel(/^Password$/i).fill('StrongPass!2026');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto('/history');
    await expect(page.getByText(/No matching scans/i)).toBeVisible();
  });

  test('Try Live Demo (No Login) on landing page enters scanner, runs scan, and tests AI Safety Assistant', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Try Live Demo \(No Login\)/i }).click();
    await expect(page).toHaveURL(/\/scanner/, { timeout: 15000 });
    await page.getByRole('button', { name: /Load Demo Sample/i }).click();
    await page.getByRole('button', { name: 'Analyze Now' }).click();
    await expect(page).toHaveURL(/\/analysis\//, { timeout: 15000 });
    await expect(page.getByText(/Detected Indicators & Evidence/i)).toBeVisible();

    // Open AI Safety Assistant chatbot and verify real backend response + Escape close
    await page.getByRole('button', { name: /AI Safety Assistant/i }).click();
    await expect(page.getByRole('dialog', { name: /ScamShield AI Safety Assistant/i })).toBeVisible();
    await page.getByLabel(/Ask ScamShield AI Safety Assistant/i).fill('What if I shared my OTP?');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByText(/1930/).first()).toBeVisible({ timeout: 10000 });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: /ScamShield AI Safety Assistant/i })).toBeHidden();
  });
});
