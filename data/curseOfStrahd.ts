import firstCover from '../images/comics/curse-of-strahd/issue1/cover.jpg';

export const series = {
	title: 'The Mists Remember',
	path: '/curse-of-strahd',
	issues: [
		{
			number: 1,
			title: 'Five Hours Left',
			cover: firstCover,
			summary:
				'Every room in Daggerford is taken. Six travelers settle for a dry hayloft. Then the mist rolls in, and a gust of wind carries Ru’s scarf all the way to a stranger’s door.',
		},
	],
};

export const issuePath = (number: number) =>
	`/comics${series.path}/issue${number}`;
