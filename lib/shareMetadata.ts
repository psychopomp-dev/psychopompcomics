import type { IConfig } from '../components/comicReader/IConfig';
import aboutImage from '../images/pages/about.png';
import homeImage from '../images/pages/index.jpg';
import covers from '../data/comicCovers.json';
import pageSharePreviews from '../data/comicPageSharePreviews.json';
import { issuePath, series, seriesCover } from '../data/curseOfStrahd';

export const siteName = 'Psychopomp Comics';
export const siteOrigin = 'https://psychopompcomics.com';

type Image = { src: string; width: number; height: number };
type ShareInfo = {
	title: string;
	description: string;
	image: Image;
	imageAlt: string;
};
type ReaderQuery = Record<string, string | string[] | undefined>;

const sharePreviewLookup = new Map<string, Image>(
	Object.entries(pageSharePreviews)
);

const site: ShareInfo = {
	title: siteName,
	description:
		'Read independent comics from Psychopomp Comics, including The Seed of Cain, The Mists Remember, and Psycho Shorts.',
	image: homeImage,
	imageAlt: 'Psychopomp Comics artwork',
};

function comicShare(
	title: string,
	description: string,
	image: Image
): ShareInfo {
	return { title, description, image, imageAlt: `Cover art for ${title}` };
}

const seed = comicShare(
	'The Seed of Cain',
	'A late-night radio broadcast may be the only clue after something goes wrong with Levitron’s Cogs.',
	covers['seed-of-cain']
);

const shorts = {
	'comes-an-upsr': 'Comes an Upsr',
	'protocol-7': 'Protocol 7',
	shoebox: 'Shoebox',
	'the-pilgrim': 'The Pilgrim',
} as const;

const publishedIssues = new Map<string, ShareInfo>([
	['/comics/seed-of-cain/issue1', { ...seed, title: `${seed.title} #1` }],
	...series.issues.map(
		({ number, title, summary, cover }): [string, ShareInfo] => [
			issuePath(number),
			comicShare(`${title} | ${series.title} #${number}`, summary, cover),
		]
	),
	...Object.entries(shorts).map(([slug, title]): [string, ShareInfo] => [
		`/comics/${slug}/issue1`,
		comicShare(
			title,
			`Read ${title}, a standalone Psycho Shorts comic from Psychopomp Comics.`,
			covers[slug as keyof typeof shorts]
		),
	]),
]);

export const publishedIssuePaths: readonly string[] = Array.from(
	publishedIssues.keys()
);

const pageShares = new Map<string, ShareInfo>([
	[
		'/about',
		{
			title: 'About Psychopomp Comics',
			description:
				'Psychopomp Comics started with a few friends making comics together.',
			image: aboutImage,
			imageAlt: 'Psychopomp Comics logo',
		},
	],
	['/comics', { ...site, title: 'Comics' }],
	['/seed-of-cain', seed],
	[
		series.path,
		comicShare(
			series.title,
			`A comic based on our Curse of Strahd campaign. Start with ${series.issues[0].title}.`,
			seriesCover
		),
	],
]);

function readIndex(value: string | string[] | undefined) {
	return typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : -1;
}

export function getShareMetadata(
	pathname: string,
	query: ReaderQuery,
	reader?: IConfig
) {
	const issue =
		pathname === `/comics${series.path}/[issue]`
			? series.issues.find(({ number }) => query.issue === `issue${number}`)
			: undefined;
	const path = issue ? issuePath(issue.number) : pathname;
	const published = publishedIssues.get(path);
	const url = new URL(path, siteOrigin);
	const share = published ?? pageShares.get(path) ?? site;

	if (published && reader) {
		const index = query.page === undefined ? 0 : readIndex(query.page);
		const page = reader.pages[index];
		const panelIndex = readIndex(query.panel);
		const hasPanel = !!page?.panels[panelIndex];
		if (page && (query.page !== undefined || hasPanel)) {
			if (query.page !== undefined) url.searchParams.set('page', String(index));
			if (hasPanel) url.searchParams.set('panel', String(panelIndex));
			const image = sharePreviewLookup.get(page.imageUrl) ?? {
				src: page.imageUrl,
				width: page.pageDimensions.w,
				height: page.pageDimensions.h,
			};
			return {
				...share,
				title: `${share.title} · Page ${index + 1}`,
				image: { ...image, src: new URL(image.src, siteOrigin).href },
				imageAlt: `Page ${index + 1} of ${share.title}`,
				url: url.href,
			};
		}
	}

	return {
		...share,
		image: { ...share.image, src: new URL(share.image.src, siteOrigin).href },
		url: url.href,
	};
}
