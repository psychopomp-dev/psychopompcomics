import { expect, type Page } from '@playwright/test';

/**
 * Navigates to `route` and waits for deterministic DOM, stylesheet/font,
 * dynamic-chunk, and React hydration readiness without waiting for
 * PsychoReader's sequential Spaces CDN preloader.
 */
export async function gotoAndWaitForReady(
	page: Page,
	route: string
): Promise<number | undefined> {
	const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
	expect(response?.status(), `Unexpected status on ${route}`).toBe(200);

	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(page.locator('main')).toBeVisible();

	// Wait for HTML-referenced stylesheets, deferred Next.js bundles, and window.load.
	await page.waitForLoadState('load');

	// Wait for React hydration, afterInteractive effects, MotionMain settle, and fonts.
	await page.waitForFunction(async () => {
		const main = document.querySelector('main');
		if (!main) return false;
		const hydrated = Object.keys(main).some((key) =>
			key.startsWith('__react')
		);
		if (!hydrated) return false;
		if (getComputedStyle(main).opacity !== '1') return false;
		await document.fonts.ready;
		return true;
	});

	if (route.startsWith('/comics/')) {
		await expect(page.locator('main[data-comic-reader]')).toBeVisible();
		await expect(
			page.locator('main[data-comic-reader] canvas[role="img"]')
		).toBeVisible();
		await expect(
			page.getByRole('button', {
				name: /Next (page|panel) from right edge/i,
			})
		).toBeVisible();
	} else {
		await expect(page.locator('footer')).toBeVisible();
	}

	if (route === '/') {
		await expect(
			page.getByRole('heading', { name: 'The Seed of Cain' })
		).toBeVisible();
	} else if (route === '/seed-of-cain') {
		await expect(page.locator('#radio')).toBeVisible();
		await expect(
			page.getByRole('button', { name: 'Turn radio on' })
		).toBeVisible();
		await expect(
			page.locator('.intel-swiper.swiper-initialized')
		).toBeVisible();
	}

	return response?.status();
}
