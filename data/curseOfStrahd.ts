import comicCovers from './comicCovers.json';

export const series = {
	title: 'The Mists Remember',
	path: '/curse-of-strahd',
	issues: [
		{
			number: 0,
			title: 'The Hollow Farm Rescue',
			cover: {
				src: 'https://psychopomp-comics-assets.sfo3.cdn.digitaloceanspaces.com/comics/curse-of-strahd/issue-0/covers/d0a66de37031ba0e/cover-d0a66de37031.webp',
				width: 640,
				height: 960,
			},
			summary:
				'When a boy disappears into a sinkhole at Hollow Farm, six travelers follow him underground. They find him alive on a ledge, with something moving in the dark.',
		},
		{
			number: 1,
			title: 'Five Hours Left',
			cover: comicCovers['curse-of-strahd'],
			summary:
				'Every room in Daggerford is taken. Six travelers settle for a dry hayloft. Then the mist rolls in, and a gust of wind carries Ru’s scarf all the way to a stranger’s door.',
		},
	],
};

export const issuePath = (number: number) =>
	`/comics${series.path}/issue${number}`;
