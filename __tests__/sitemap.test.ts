import fs from 'node:fs';
import path from 'node:path';
import type { GetServerSidePropsContext } from 'next';
import {
	buildSitemapXml,
	getServerSideProps,
	getSitemapPaths,
} from '../pages/sitemap.xml';

describe('sitemap.xml', () => {
	it('includes all published public routes and excludes dev/error/redirect routes', () => {
		const paths = getSitemapPaths();
		expect(paths).toEqual([
			'/',
			'/comics',
			'/curse-of-strahd',
			'/seed-of-cain',
			'/about',
			'/comics/seed-of-cain/issue1',
			'/comics/curse-of-strahd/issue0',
			'/comics/curse-of-strahd/issue1',
			'/comics/curse-of-strahd/issue2',
			'/comics/comes-an-upsr/issue1',
			'/comics/protocol-7/issue1',
			'/comics/shoebox/issue1',
			'/comics/the-pilgrim/issue1',
		]);

		for (const excluded of [
			'/404',
			'/500',
			'/soc-test',
			'/artists',
			'/characters',
			'/merch',
			'/news',
		]) {
			expect(paths).not.toContain(excluded);
		}
	});

	it('renders valid sitemap XML for psychopompcomics.com', () => {
		const xml = buildSitemapXml();
		expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
		expect(xml).toContain(
			'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
		);
		expect(xml).toContain('<loc>https://psychopompcomics.com/</loc>');
		expect(xml).toContain(
			'<loc>https://psychopompcomics.com/comics/curse-of-strahd/issue0</loc>'
		);
		expect(xml).toContain(
			'<loc>https://psychopompcomics.com/comics/the-pilgrim/issue1</loc>'
		);
		expect(xml).toContain('</urlset>');
	});

	it('writes HTTP 200 XML response with cache headers from getServerSideProps', async () => {
		const headers = new Map<string, string>();
		let body = '';
		const res = {
			statusCode: 0,
			setHeader(name: string, value: string) {
				headers.set(name.toLowerCase(), value);
			},
			write(chunk: string) {
				body += chunk;
				return true;
			},
			end: jest.fn(),
		};

		const result = await getServerSideProps({
			res,
		} as unknown as GetServerSidePropsContext);

		expect(result).toEqual({ props: {} });
		expect(res.statusCode).toBe(200);
		expect(headers.get('content-type')).toBe('application/xml; charset=utf-8');
		expect(headers.get('cache-control')).toBe(
			'public, max-age=3600, s-maxage=86400'
		);
		expect(body).toBe(buildSitemapXml());
		expect(res.end).toHaveBeenCalledTimes(1);
	});

	it('is referenced by public/robots.txt', () => {
		const robots = fs.readFileSync(
			path.join(process.cwd(), 'public', 'robots.txt'),
			'utf8'
		);
		expect(robots).toContain(
			'Sitemap: https://psychopompcomics.com/sitemap.xml'
		);
	});
});
