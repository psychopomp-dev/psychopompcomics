import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { expectPageAxeClean, expectReadingSurfaceAxeClean } from './axe';

const LIVE_ROUTES = [
	'/',
	'/comics',
	'/curse-of-strahd',
	'/seed-of-cain',
	'/about',
	'/comics/seed-of-cain/issue1',
	'/comics/curse-of-strahd/issue0',
	'/comics/curse-of-strahd/issue1',
	'/comics/protocol-7/issue1',
] as const;

function isGtmConfigured(): boolean {
	if (process.env.NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID !== undefined) {
		return Boolean(process.env.NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID.trim());
	}
	const envPath = path.join(process.cwd(), '.env');
	if (!fs.existsSync(envPath)) return false;
	const envContent = fs.readFileSync(envPath, 'utf8');
	const match = envContent.match(/^NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID=(.*)$/m);
	return Boolean(match?.[1]?.trim());
}

for (const route of LIVE_ROUTES) {
	test(`${route} passes accessibility and document checks`, async ({
		page,
	}) => {
		const pageErrors: Error[] = [];
		const gtmRequests: string[] = [];

		page.on('pageerror', (error) => {
			pageErrors.push(error);
		});
		page.on('request', (request) => {
			const url = request.url();
			if (url.includes('googletagmanager.com/gtm.js')) {
				gtmRequests.push(url);
			}
		});

		const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
		expect(response?.status(), `Unexpected status on ${route}`).toBe(200);

		// Wait for main content and client hydration/dynamic components to settle
		await expect(page.locator('main')).toBeVisible();
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');

		// Allow dynamic imports (Footer, Radio, IntelReport, PsychoDescription) to mount
		await page.waitForLoadState('networkidle');

		await expectPageAxeClean(page);
		await expectReadingSurfaceAxeClean(page);

		const invalidGtmRequests = gtmRequests.filter(
			(url) => url.includes('id=undefined') || /[?&]id=(?:&|$)/.test(url)
		);
		expect(invalidGtmRequests).toEqual([]);

		if (!isGtmConfigured()) {
			expect(gtmRequests).toEqual([]);
			await expect(page.locator('#google-tag-manager')).toHaveCount(0);
		}

		expect(pageErrors).toEqual([]);
	});
}
