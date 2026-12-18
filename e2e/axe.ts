import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

export const WCAG_AXE_TAGS = [
	'wcag2a',
	'wcag2aa',
	'wcag21a',
	'wcag21aa',
] as const;

async function assertAxeClean(builder: AxeBuilder): Promise<void> {
	const results = await builder.analyze();
	expect(
		results.violations,
		JSON.stringify(results.violations, null, 2)
	).toEqual([]);
}

/**
 * Reading surfaces include editorial and comic pages.
 * Runs all axe rules (including color-contrast and landmark region rules).
 */
export async function expectReadingSurfaceAxeClean(
	page: Page,
	selector?: string
): Promise<void> {
	const builder = new AxeBuilder({ page });
	await assertAxeClean(selector ? builder.include(selector) : builder);
}

/** Fail the test when axe reports any WCAG 2.0/2.1 A/AA violations (pretty-printed). */
export async function expectPageAxeClean(
	page: Page,
	selector?: string
): Promise<void> {
	const builder = new AxeBuilder({ page }).withTags([...WCAG_AXE_TAGS]);
	await assertAxeClean(selector ? builder.include(selector) : builder);
}
