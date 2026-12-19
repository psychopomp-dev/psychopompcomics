import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const LIVE_ROUTES = [
	'/',
	'/comics',
	'/curse-of-strahd',
	'/seed-of-cain',
	'/about',
	'/comics/seed-of-cain/issue1',
	'/comics/curse-of-strahd/issue0',
	'/comics/curse-of-strahd/issue1',
	'/comics/comes-an-upsr/issue1',
	'/comics/protocol-7/issue1',
	'/comics/shoebox/issue1',
	'/comics/the-pilgrim/issue1',
] as const;

function readProdCspPolicy(): string {
	const confPath = path.join(
		process.cwd(),
		'nginx',
		'conf.d',
		'psychopompcomics.prod.conf'
	);
	const conf = fs.readFileSync(confPath, 'utf8');
	const matches = Array.from(
		conf.matchAll(
			/add_header\s+Content-Security-Policy\s+"([^"]+)"\s+always;/g
		),
		(match) => match[1]
	);
	expect(
		matches.length,
		'Expected server and reboot-check Content-Security-Policy headers in nginx prod conf'
	).toBeGreaterThanOrEqual(2);
	expect(new Set(matches).size).toBe(1);
	return matches[0];
}

function toLocalHttpCsp(prodCsp: string): string {
	return prodCsp
		.split(';')
		.map((directive) => directive.trim())
		.filter(
			(directive) => directive && directive !== 'upgrade-insecure-requests'
		)
		.join('; ');
}

interface CspViolation {
	blockedURI: string;
	violatedDirective: string;
	effectiveDirective: string;
	disposition: string;
}

async function setupCspEnforcement(page: Page, localCsp: string) {
	const cspConsoleErrors: string[] = [];
	const pageErrors: Error[] = [];

	await page.addInitScript(() => {
		const recorded: CspViolation[] = [];
		(
			window as unknown as { __cspViolations?: CspViolation[] }
		).__cspViolations = recorded;
		document.addEventListener('securitypolicyviolation', (event) => {
			recorded.push({
				blockedURI: event.blockedURI,
				violatedDirective: event.violatedDirective,
				effectiveDirective: event.effectiveDirective,
				disposition: event.disposition,
			});
		});
	});

	page.on('console', (msg) => {
		if (msg.type() === 'error') {
			const text = msg.text();
			if (
				/Content Security Policy|Content-Security-Policy|Refused to/i.test(text)
			) {
				cspConsoleErrors.push(text);
			}
		}
	});

	page.on('pageerror', (error) => {
		pageErrors.push(error);
	});

	await page.route('**/*', async (route) => {
		const request = route.request();
		const url = new URL(request.url());
		if (
			url.hostname === '127.0.0.1' &&
			(request.isNavigationRequest() || request.resourceType() === 'document')
		) {
			const response = await route.fetch();
			const headers = {
				...response.headers(),
				'content-security-policy': localCsp,
			};
			await route.fulfill({ response, headers });
			return;
		}
		await route.continue();
	});

	return {
		async assertClean(contextLabel: string) {
			const violations = await page.evaluate(
				() =>
					(window as unknown as { __cspViolations?: CspViolation[] })
						.__cspViolations ?? []
			);
			expect(
				violations,
				`Unexpected CSP securitypolicyviolation events on ${contextLabel}`
			).toEqual([]);
			expect(
				cspConsoleErrors,
				`Unexpected CSP console errors on ${contextLabel}`
			).toEqual([]);
			expect(pageErrors, `Unexpected page errors on ${contextLabel}`).toEqual(
				[]
			);
		},
	};
}

test('prod nginx CSP enforces Observatory A+ directives without unsafe script tokens', () => {
	const prodCsp = readProdCspPolicy();
	const directives = new Map(
		prodCsp
			.split(';')
			.map((d) => d.trim())
			.filter(Boolean)
			.map((d) => {
				const [name, ...rest] = d.split(/\s+/);
				return [name, rest.join(' ')];
			})
	);

	expect(directives.get('default-src')).toBe("'self'");
	const scriptSrc = directives.get('script-src') ?? '';
	expect(scriptSrc).toContain("'self'");
	expect(scriptSrc).toContain('https://www.googletagmanager.com');
	expect(scriptSrc).not.toContain("'unsafe-inline'");
	expect(scriptSrc).not.toContain("'unsafe-eval'");
	expect(directives.get('object-src')).toBe("'none'");
	expect(directives.get('base-uri')).toBe("'self'");
	expect(directives.get('form-action')).toBe("'self'");
	expect(directives.get('frame-ancestors')).toBe("'self'");
	expect(directives.has('upgrade-insecure-requests')).toBe(true);
});

for (const route of LIVE_ROUTES) {
	test(`${route} renders cleanly under strict enforced CSP`, async ({
		page,
	}) => {
		const localCsp = toLocalHttpCsp(readProdCspPolicy());
		const csp = await setupCspEnforcement(page, localCsp);

		const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
		expect(response?.status(), `Unexpected status on ${route}`).toBe(200);
		await expect(page.locator('main')).toBeVisible();
		await page.waitForLoadState('networkidle');

		const inlineScriptCount = await page.evaluate(() => {
			return Array.from(document.querySelectorAll('script')).filter((el) => {
				if (el.src) return false;
				const type = el.getAttribute('type') ?? '';
				return (
					type === '' ||
					type === 'text/javascript' ||
					type === 'application/javascript' ||
					type === 'module'
				);
			}).length;
		});
		expect(
			inlineScriptCount,
			`Unexpected inline executable <script> on ${route}`
		).toBe(0);

		await csp.assertClean(route);
	});
}

test('interactive radio and comic reader work cleanly under strict enforced CSP', async ({
	page,
}) => {
	const localCsp = toLocalHttpCsp(readProdCspPolicy());
	const csp = await setupCspEnforcement(page, localCsp);

	await page.goto('/seed-of-cain', { waitUntil: 'domcontentloaded' });
	await page.waitForLoadState('networkidle');
	const radioPower = page.getByRole('button', { name: 'Turn radio on' });
	await expect(radioPower).toBeVisible();
	await radioPower.click();
	await expect(
		page.getByRole('button', { name: 'Turn radio off' })
	).toBeVisible();
	await csp.assertClean('/seed-of-cain interaction');

	await page.goto('/comics/seed-of-cain/issue1', {
		waitUntil: 'domcontentloaded',
	});
	await page.waitForLoadState('networkidle');
	const nextButton = page.getByRole('button', {
		name: /Next (page|panel) from right edge/i,
	});
	await expect(nextButton).toBeVisible();
	await nextButton.click();
	await csp.assertClean('/comics/seed-of-cain/issue1 interaction');
});
