import { expect, test } from '@playwright/test';

test('/sitemap.xml serves valid XML and every listed route returns 200', async ({
	request,
}) => {
	const response = await request.get('/sitemap.xml');
	expect(response.status()).toBe(200);
	expect(response.headers()['content-type']).toContain('application/xml');
	expect(response.headers()['cache-control']).toBe(
		'public, max-age=3600, s-maxage=86400'
	);

	const xml = await response.text();
	expect(xml).toContain(
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
	);
	expect(xml).toContain('</urlset>');

	const locs = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1]);
	expect(locs.length).toBeGreaterThan(0);

	for (const loc of locs) {
		const url = new URL(loc);
		expect(url.origin).toBe('https://psychopompcomics.com');
		const routeResponse = await request.get(`${url.pathname}${url.search}`);
		expect(
			routeResponse.status(),
			`Expected 200 for sitemap route ${url.pathname}`
		).toBe(200);
	}
});
