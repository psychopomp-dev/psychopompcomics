import { getShareMetadata } from '../lib/shareMetadata';
import covers from '../data/comicCovers.json';
import articlePreviews from '../data/comicPageSharePreviews.json';
import pilgrim from '../public/the-pilgrim/issue1/config.json';

const reader = {
	pages: [
		{
			imageUrl: '/art/first.jpg',
			pageDimensions: { w: 800, h: 1200 },
			panels: [{ center: { x: 400, y: 300 }, dimensions: { w: 800, h: 600 } }],
		},
		{
			imageUrl: 'https://cdn.example.com/second.jpg',
			pageDimensions: { w: 1200, h: 800 },
			panels: [],
		},
	],
};
const path = '/comics/curse-of-strahd/[issue]';
const issue = { issue: 'issue1' };
const issueUrl = 'https://psychopompcomics.com/comics/curse-of-strahd/issue1';

it('shares an issue link with its existing cover and concrete URL', () => {
	expect(getShareMetadata(path, issue, reader)).toMatchObject({
		title: 'Five Hours Left | The Mists Remember #1',
		url: issueUrl,
		image: covers['curse-of-strahd'],
	});
});

it('shares a page link with that page’s art and only its reading position', () => {
	expect(
		getShareMetadata(
			path,
			{ ...issue, page: '1', panel: '9', source: 'social' },
			reader
		)
	).toMatchObject({
		title: 'Five Hours Left | The Mists Remember #1 · Page 2',
		url: `${issueUrl}?page=1`,
		image: {
			src: 'https://cdn.example.com/second.jpg',
			width: 1200,
			height: 800,
		},
	});
});

it('uses the first page art for a valid panel-only link', () => {
	expect(
		getShareMetadata(path, { ...issue, panel: '0' }, reader)
	).toMatchObject({
		url: `${issueUrl}?panel=0`,
		image: { src: 'https://psychopompcomics.com/art/first.jpg' },
	});
});

it.each(['-1', '2', 'junk', ['0', '1']])(
	'uses the cover when the page parameter is invalid (%s)',
	(page) => {
		expect(getShareMetadata(path, { ...issue, page }, reader)).toMatchObject({
			url: issueUrl,
			image: covers['curse-of-strahd'],
		});
	}
);

it('uses a compact share-only image for a large reader source', () => {
	const preview = new Map(Object.entries(articlePreviews)).get(
		pilgrim.pages[3].imageUrl
	);
	if (!preview) {
		throw new Error('Expected share preview for Pilgrim page 4');
	}
	expect(preview.src).toMatch(/^\/share\/comics\/the-pilgrim\//);
	expect(
		getShareMetadata('/comics/the-pilgrim/issue1', { page: '3' }, pilgrim)
	).toMatchObject({
		image: { ...preview, src: 'https://psychopompcomics.com' + preview.src },
	});
});

it('uses the dedicated Issue 2 cover for the series and issue, keeping page links on the art', () => {
	const image = {
		src: 'https://psychopompcomics.com/curse-of-strahd/issue2/covers/09ff8bf00ff3d732/cover-fb82038e6b16.webp',
		width: 640,
		height: 960,
	};
	expect(getShareMetadata(path, { issue: 'issue2' }, reader).image).toEqual(
		image
	);
	expect(getShareMetadata('/curse-of-strahd', {}).image).toEqual(image);
	expect(
		getShareMetadata(path, { issue: 'issue2', page: '0' }, reader).image.src
	).toBe('https://psychopompcomics.com/art/first.jpg');
});
