import { expect, test } from '@playwright/test';
import { gotoAndWaitForReady } from './ready';

test('the toolbar clears the closing line of Five Hours Left', async ({
	page,
}) => {
	await page.route('**/comics/curse-of-strahd/issue-1/**/*.jpg', (route) =>
		route.fulfill({
			path: 'public/curse-of-strahd/issue1/0.jpg',
			contentType: 'image/jpeg',
		})
	);
	await gotoAndWaitForReady(
		page,
		'/comics/curse-of-strahd/issue1?page=14&panel=4'
	);
	const controls = page.getByRole('group', { name: 'Reading controls' });
	const next = controls.getByRole('link', { name: 'Next issue' });
	await expect(next).toBeVisible();
	await expect(next).toHaveAttribute('href', '/comics/curse-of-strahd/issue2');
	const canvas = await page.locator('canvas').first().boundingBox();
	const toolbar = await controls.boundingBox();
	expect(toolbar!.y).toBeGreaterThan(
		canvas!.y + canvas!.height / 2 + (canvas!.width * 152) / 1018 / 2
	);
});

test('Care for a Dance returns to the comics archive at the end', async ({
	page,
}) => {
	await gotoAndWaitForReady(
		page,
		'/comics/curse-of-strahd/issue2?page=20&panel=5'
	);
	const controls = page.getByRole('group', { name: 'Reading controls' });
	const back = controls.getByRole('link', { name: 'Back to comics' });
	await expect(back).toBeVisible();
	await expect(back).toHaveAttribute('href', '/comics');
});
