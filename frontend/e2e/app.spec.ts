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

  test('registers user, runs scan, views analysis, history, reports, and learn center', async ({ page }) => {
    const email = `e2e_${Date.now()}@example.com`;
    await page.goto('/register');
    await page.getByLabel('Full Name').fill('E2E Tester');
    await page.getByLabel('Email Address').fill(email);
    await page.getByLabel(/^Password$/i).fill('StrongPass!2026');
    await page.getByRole('button', { name: 'Create Account' }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: 'Security Dashboard' })).toBeVisible();

    await page.getByRole('link', { name: 'AI Scanner', exact: true }).click();
    await expect(page).toHaveURL(/\/scanner/);

    await page.getByRole('button', { name: 'Load Safe Synthetic Sample' }).click();
    await page.getByRole('button', { name: 'Analyze Now' }).click();

    await expect(page).toHaveURL(/\/analysis\//, { timeout: 15000 });
    await expect(page.getByText(/Detected Indicators & Evidence/i)).toBeVisible();
    await expect(page.getByText(/1930/).first()).toBeVisible();

    // Verify JSON export button triggers download cleanly
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export JSON/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/scamshield-report-.*\.json/);

    // Run a Website URL scan as well
    await page.getByRole('link', { name: 'AI Scanner', exact: true }).click();
    await page.getByRole('tab', { name: /Website URL/i }).click();
    await page.getByLabel('Website URL to Inspect').fill('http://paypa1-security-check.xyz/login');
    await page.getByRole('button', { name: 'Analyze Now' }).click();
    await expect(page).toHaveURL(/\/analysis\//, { timeout: 15000 });
    await expect(page.getByText(/CRITICAL RISK|HIGH RISK/i).first()).toBeVisible();

    await page.getByRole('link', { name: 'Scan History', exact: true }).click();
    await expect(page).toHaveURL(/\/history/);
    await expect(page.getByRole('table')).toBeVisible();
    await page.getByLabel('Search scans').fill('paypa1');
    await expect(page.getByText(/paypa1-security-check\.xyz/i).first()).toBeVisible();

    const nav = page.getByRole('navigation', { name: 'Primary navigation' });
    await nav.getByRole('link', { name: 'Security Reports', exact: true }).click();
    await expect(page).toHaveURL(/\/reports/);
    await expect(page.getByRole('heading', { name: 'Security Reports' })).toBeVisible();

    await nav.getByRole('link', { name: 'Awareness Center', exact: true }).click();
    await expect(page).toHaveURL(/\/learn/);
    await expect(page.getByText(/Scam Identification Quiz/i)).toBeVisible();

    // Return to Dashboard and verify live cards & charts, then sign out and verify protected route redirect
    await page.goto('/dashboard');
    await expect(page.getByText('Total Scans')).toBeVisible();
    await expect(page.getByText('Risk Distribution')).toBeVisible();
    await expect(page.getByText('Scam Categories')).toBeVisible();
    await expect(page.getByText('Detection Trends')).toBeVisible();

    await page.getByRole('button', { name: 'Sign Out' }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });
});
