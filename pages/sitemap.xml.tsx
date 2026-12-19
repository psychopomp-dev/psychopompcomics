import type { GetServerSideProps } from 'next';
import { series } from '../data/curseOfStrahd';
import { publishedIssuePaths, siteOrigin } from '../lib/shareMetadata';

const PUBLIC_PAGE_PATHS = [
	'/',
	'/comics',
	series.path,
	'/seed-of-cain',
	'/about',
] as const;

export function getSitemapPaths(): string[] {
	return [...PUBLIC_PAGE_PATHS, ...publishedIssuePaths];
}

function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

export function buildSitemapXml(
	paths: readonly string[] = getSitemapPaths()
): string {
	const urls = paths
		.map((route) => {
			const loc = escapeXml(new URL(route, siteOrigin).href);
			return `\t<url>\n\t\t<loc>${loc}</loc>\n\t</url>`;
		})
		.join('\n');

	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
	res.statusCode = 200;
	res.setHeader('Content-Type', 'application/xml; charset=utf-8');
	res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
	res.write(buildSitemapXml());
	res.end();

	return { props: {} };
};

export default function SitemapXml() {
	return null;
}
