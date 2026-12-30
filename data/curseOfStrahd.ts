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
		{
			number: 2,
			title: 'Care for a Dance',
			cover: {
				src: '/curse-of-strahd/issue2/covers/09ff8bf00ff3d732/cover-fb82038e6b16.webp',
				width: 640,
				height: 960,
			},
			summary:
				'In a dusty music room, Ru sits down at a harpsichord. She chooses the first few notes of a waltz. The rest come on their own.',
		},
	],
};

export const seriesCover = series.issues[series.issues.length - 1].cover;

export const issuePath = (number: number) =>
	`/comics${series.path}/issue${number}`;
