import { expect, test } from '@playwright/test';

interface PerfSample {
  route: string;
  fcpMs: number;
  lcpMs: number;
  cls: number;
  tbtMs: number;
  inpMs: number;
  domLoadedMs: number;
  jsTransferKb: number;
}

test.describe('Browser Core Web Vitals & Bundle Budgets', () => {
  test('measures FCP, LCP, CLS, TBT, and JS transfer across key routes', async ({ page }) => {
    test.setTimeout(60000);

    // Install LCP, CLS, and TBT (longtask > 50ms) observers before each navigation
    await page.addInitScript(() => {
      (window as unknown as Record<string, number>).__lcpMs = 0;
      (window as unknown as Record<string, number>).__cls = 0;
      (window as unknown as Record<string, number>).__tbtMs = 0;
      (window as unknown as Record<string, number>).__inpMs = 0;
      try {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const last = entries[entries.length - 1];
          if (last) (window as unknown as Record<string, number>).__lcpMs = last.startTime;
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
            if (!entry.hadRecentInput && entry.value) {
              (window as unknown as Record<string, number>).__cls += entry.value;
            }
          }
        }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.duration > 50) {
              (window as unknown as Record<string, number>).__tbtMs += entry.duration - 50;
            }
          }
        }).observe({ type: 'longtask', buffered: true });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as Array<PerformanceEntry & { interactionId?: number }>) {
            if (entry.interactionId && entry.duration > (window as unknown as Record<string, number>).__inpMs) {
              (window as unknown as Record<string, number>).__inpMs = entry.duration;
            }
          }
        }).observe({ type: 'event', buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
      } catch {
        // Ignore if unsupported
      }
    });

    const measureRoute = async (route: string): Promise<PerfSample> => {
      await page.goto(route, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);
      return page.evaluate((r) => {
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
        const paint = performance.getEntriesByName('first-contentful-paint')[0];
        const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
        const jsBytes = resources
          .filter((res) => res.name.endsWith('.js') || res.initiatorType === 'script')
          .reduce((acc, res) => acc + (res.transferSize || res.encodedBodySize || 0), 0);
        return {
          route: r,
          fcpMs: Math.round((paint?.startTime ?? 0) * 100) / 100,
          lcpMs: Math.round(((window as unknown as Record<string, number>).__lcpMs || paint?.startTime || 0) * 100) / 100,
          cls: Math.round(((window as unknown as Record<string, number>).__cls || 0) * 10000) / 10000,
          tbtMs: Math.round(((window as unknown as Record<string, number>).__tbtMs || 0) * 100) / 100,
          inpMs: Math.round(((window as unknown as Record<string, number>).__inpMs || 0) * 100) / 100,
          domLoadedMs: Math.round((nav?.domContentLoadedEventEnd ?? 0) * 100) / 100,
          jsTransferKb: Math.round((jsBytes / 1024) * 100) / 100,
        };
      }, route);
    };

    const samples: PerfSample[] = [];
    samples.push(await measureRoute('/'));
    samples.push(await measureRoute('/login'));

    // Register once to measure authenticated routes
    const email = `perf_${Date.now()}@example.com`;
    await page.goto('/register');
    await page.getByLabel('Full Name').fill('Perf Tester');
    await page.getByLabel('Email Address').fill(email);
    await page.getByLabel(/^Password$/i).fill('StrongPass!2026');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    samples.push(await measureRoute('/dashboard'));
    samples.push(await measureRoute('/scanner'));

    await page
      .getByLabel('Message or Email Content')
      .fill('URGENT: Your SBI netbanking account will be blocked today. Share your OTP at http://sbi-kyc-online.xyz/auth');
    await page.getByRole('button', { name: 'Analyze Now' }).click();
    await expect(page).toHaveURL(/\/analysis\//, { timeout: 15000 });
    const analysisPath = new URL(page.url()).pathname;
    samples.push(await measureRoute(analysisPath));

    console.log('CORE_WEB_VITALS_JSON=' + JSON.stringify(samples));

    for (const s of samples) {
      expect(s.fcpMs).toBeLessThan(2500);
      expect(s.lcpMs).toBeLessThan(3500);
      expect(s.cls).toBeLessThan(0.1);
    }
  });
});
