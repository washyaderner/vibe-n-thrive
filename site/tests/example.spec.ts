import { test, expect } from '@playwright/test';

/**
 * E2E tests for the Vibe'N Thrive Vibro-Acoustic Therapy homepage.
 * Covers the 2026-06 lymphatic drainage section and the 2026-11 name change + address removal.
 */

test.describe('Homepage', () => {
  test('loads with the correct title', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Vibe'N Thrive Vibro-Acoustic Therapy/);
    await expect(page).toHaveTitle(/Portland, Oregon/);
  });

  test('renders without first-party console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      // Ignore third-party (Calendly/Datadog) noise; only fail on first-party errors.
      if (msg.type() === 'error' && !msg.location().url.includes('calendly.com')) {
        errors.push(msg.text());
      }
    });
    await page.goto('/');
    await page.waitForTimeout(1000);
    expect(errors).toEqual([]);
  });
});

test.describe('Lymphatic Drainage section', () => {
  test('exists with heading, two phases, and three benefits', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('#lymphatic-drainage');
    await expect(section).toHaveCount(1);
    await expect(section.getByRole('heading', { name: 'Lymphatic Drainage' })).toBeVisible();
    await expect(section.locator('.lymph__phase')).toHaveCount(2);
    await expect(section.locator('.lymph__benefit')).toHaveCount(3);
    await expect(section.getByText('Before VAT')).toBeVisible();
    await expect(section.getByText('After VAT')).toBeVisible();
  });

  test('appears below the Our Therapies (services) section', async ({ page }) => {
    await page.goto('/');
    const servicesY = await page.locator('#services').evaluate(
      (el) => el.getBoundingClientRect().top + window.scrollY,
    );
    const lymphY = await page.locator('#lymphatic-drainage').evaluate(
      (el) => el.getBoundingClientRect().top + window.scrollY,
    );
    expect(lymphY).toBeGreaterThan(servicesY);
  });
});

test.describe('Pricing (2026-12: session bundles and event rates by inquiry only, no prices)', () => {
  test('keeps the drop-in rate and lists no bundle or event prices', async ({ page }) => {
    await page.goto('/');
    const pricing = page.locator('#pricing');
    await expect(pricing.getByRole('heading', { name: 'Drop-In Alignment' })).toBeVisible();
    await expect(pricing).toContainText('$70 to $100');
    await expect(pricing).toContainText('sliding scale');
    for (const gone of ['The Reset', 'Harmony Deep Dive', 'Total Recalibration', '$240', '$440', '$600', '/session', 'Most Popular', '$350', '$500']) {
      await expect(pricing).not.toContainText(gone);
    }
    // The hidden event form's dropdown must not carry prices either.
    await expect(page.locator('#event-hours option[value*="$"]')).toHaveCount(0);
  });

  test('points event rate questions to a call or text with working links', async ({ page }) => {
    await page.goto('/');
    const events = page.locator('#event-rates');
    await expect(events.getByRole('heading', { name: 'Event Rates' })).toBeVisible();
    await expect(events).toContainText('By Inquiry');
    await expect(events).toContainText('Call or text Carson');
    await expect(events.getByRole('link', { name: /Call Carson about events/ })).toHaveAttribute('href', 'tel:+12083530597');
    await expect(events.getByRole('link', { name: /Text Carson about events/ })).toHaveAttribute('href', 'sms:+12083530597');
    await expect(events.getByRole('link', { name: '(208) 353-0597', exact: true })).toHaveAttribute('href', 'tel:+12083530597');
    // The email inquiry form still opens and closes.
    const toggle = events.getByRole('button', { name: /Send an event inquiry/ });
    await toggle.click();
    await expect(page.locator('#events-form')).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await toggle.click();
    await expect(page.locator('#events-form')).toBeHidden();
  });

  test('points bundle questions to a call or text with working links', async ({ page }) => {
    await page.goto('/');
    const bundles = page.locator('#session-bundles');
    await expect(bundles.getByRole('heading', { name: 'Session Bundles' })).toBeVisible();
    await expect(bundles).toContainText('By Inquiry');
    await expect(bundles).toContainText('Call or text Carson');
    await expect(bundles).toContainText('(208) 353-0597');
    await expect(bundles.getByRole('link', { name: /Call Carson/ })).toHaveAttribute('href', 'tel:+12083530597');
    await expect(bundles.getByRole('link', { name: /Text Carson/ })).toHaveAttribute('href', 'sms:+12083530597');
    await expect(bundles.getByRole('link', { name: '(208) 353-0597', exact: true })).toHaveAttribute('href', 'tel:+12083530597');
  });

  test('call and text buttons are big enough to tap on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    for (const id of ['#session-bundles', '#event-rates']) {
      const block = page.locator(id);
      await block.scrollIntoViewIfNeeded();
      for (const name of [/^Call Carson/, /^Text Carson/]) {
        const box = await block.getByRole('link', { name }).boundingBox();
        expect(box).not.toBeNull();
        expect(box!.height).toBeGreaterThanOrEqual(44);
        expect(box!.width).toBeGreaterThanOrEqual(44);
      }
    }
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(390);
  });
});

test.describe('Location (2026-11: Portland only, no street address or map)', () => {
  test('says Portland and shows no street address, map, or old locations', async ({ page }) => {
    await page.goto('/');
    const body = page.locator('body');
    await expect(page.locator('.booking__area-city')).toHaveText('Portland, Oregon');
    await expect(page.locator('.footer__contact')).toContainText('Portland, Oregon');
    for (const old of ['Beaverton', 'Tigard', 'Powell', 'McDonald', '105th', 'Suite', '97008', '97224', '97206']) {
      await expect(body).not.toContainText(old);
    }
    await expect(page.locator('iframe[src*="google.com/maps"], iframe[data-src*="google.com/maps"]')).toHaveCount(0);
    await expect(page.locator('a[href*="maps.google"]')).toHaveCount(0);
  });

  test('uses the new business name in the header, footer, and Open Graph', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.nav__logo')).toContainText("Vibe'N Thrive");
    await expect(page.locator('.nav__logo')).toContainText('Vibro-Acoustic Therapy');
    await expect(page.locator('.footer__bottom')).toContainText("Vibe'N Thrive Vibro-Acoustic Therapy");
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', "Vibe'N Thrive Vibro-Acoustic Therapy");
    await expect(page.locator('body')).not.toContainText('Vibe & Thrive');
  });
});
