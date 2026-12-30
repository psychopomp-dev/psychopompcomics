import type { GetServerSidePropsContext } from 'next';
import { render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { ThemeProvider } from 'styled-components';
import { themeDark } from '../components/themes/DefaultTheme';
import Comics from '../pages/comics';
import Series from '../pages/curse-of-strahd';
import { getServerSideProps } from '../pages/comics/curse-of-strahd/[issue]';
import { series } from '../data/curseOfStrahd';
import { Client } from '../components/comicReader/PsychoClient';
import '../__mocks__/intersection-observer';

jest.mock('next/dynamic', () => () => () => null);
jest.mock('../components/comicReader/IssueReader', () => () => null);

it('lists the campaign comic with ongoing comics only', () => {
	render(
		<ThemeProvider theme={themeDark}>
			<Comics />
		</ThemeProvider>
	);
	const section = (name: string) => {
		const container = screen.getByRole('heading', { name }).closest('section');
		if (!container) {
			throw new Error(`Expected section containing heading "${name}"`);
		}
		return within(container);
	};
	expect(
		section('Comics').getAllByRole('link', { name: series.title })[0]
	).toHaveAttribute('href', series.path);
	expect(section('Psycho Shorts').queryByText(series.title)).toBeNull();
});

it('links each issue to its permanent reader URL', () => {
	render(
		<ThemeProvider theme={themeDark}>
			<Series />
		</ThemeProvider>
	);
	expect(
		screen.getByRole('heading', { level: 1, name: 'The Mists Remember' })
	).toBeInTheDocument();
	expect(screen.getByText(/unofficial fan comic/i)).toHaveTextContent(
		'Curse of Strahd'
	);
	expect(
		screen
			.getAllByRole('link', { name: /^Read issue \d+ →$/ })
			.map((link) => link.getAttribute('href'))
	).toEqual([
		'/comics/curse-of-strahd/issue0',
		'/comics/curse-of-strahd/issue1',
		'/comics/curse-of-strahd/issue2',
	]);
});

it('renders the series and issue links visibly before JavaScript runs', () => {
	const markup = renderToString(
		<ThemeProvider theme={themeDark}>
			<Series />
		</ThemeProvider>
	);
	const page = document.createElement('div');
	page.innerHTML = markup;
	const main = within(page).getByRole('main');

	expect(Number(main.style.opacity || '1')).toBe(1);
	expect(
		within(main).getByRole('link', { name: 'Read issue 1 →' })
	).toHaveAttribute('href', '/comics/curse-of-strahd/issue1');
});

it('rejects unlisted issue paths', async () => {
	expect(
		await getServerSideProps({
			params: { issue: '../shoebox' },
		} as unknown as GetServerSidePropsContext<{ issue: string }>)
	).toEqual({ notFound: true });
});

it.each([
	{
		number: 0,
		panelCounts: [
			4, 5, 4, 6, 5, 1, 4, 1, 5, 5, 5, 1, 4, 1, 4, 1, 3, 4, 1, 7, 6, 4, 4, 3, 5,
			5,
		],
	},
	{ number: 1, panelCounts: [5, 7, 10, 5, 7, 4, 6, 5, 5, 5, 7, 5, 7, 5, 5] },
])(
	'opens issue $number with ordered, in-bounds panel artwork',
	async ({ number, panelCounts }) => {
		const result = await getServerSideProps({
			params: { issue: 'issue' + number },
		} as unknown as GetServerSidePropsContext<{ issue: string }>);
		if (!('props' in result)) {
			throw new Error('Expected props from getServerSideProps');
		}
		const { config } = await result.props;
		const { book } = Client(config);
		expect(book.pages.map((page) => page.panels.length)).toEqual(panelCounts);
		for (const [i, page] of book.pages.entries()) {
			const image = new URL(page.imageUrl);
			expect(image.origin).toBe(
				'https://psychopomp-comics-assets.sfo3.cdn.digitaloceanspaces.com'
			);
			expect(image.pathname.split('/').slice(0, 4)).toEqual([
				'',
				'comics',
				'curse-of-strahd',
				`issue-${number}`,
			]);
			expect(image.pathname.endsWith(`/${i}.jpg`)).toBe(true);
			const width = 1024;
			const height = number === 1 && i === 8 ? 824 : 1536;
			expect(page.pageDimensions).toEqual({ width, height });
			for (const [j, { center, panelDimensions }] of page.panels.entries()) {
				const { width: w, height: h } = panelDimensions;
				expect(w).toBeGreaterThan(0);
				expect(h).toBeGreaterThan(0);
				expect(center.x - w / 2).toBeGreaterThanOrEqual(0);
				expect(center.y - h / 2).toBeGreaterThanOrEqual(0);
				expect(center.x + w / 2).toBeLessThanOrEqual(width);
				expect(center.y + h / 2).toBeLessThanOrEqual(height);
				expect(config.pages[i].panels[j].imageUrl).toBe(
					new URL(`panels/${i}-${j}.jpg`, image).href
				);
				if (number === 1) {
					expect(config.pages[i].panels[j].fallbackImageUrl).toBe(
						new URL(`fallback/${i}-${j}.jpg`, image).href
					);
				}
			}
		}
	}
);
