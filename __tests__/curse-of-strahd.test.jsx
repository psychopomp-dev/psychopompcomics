import { render, screen, within } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { themeDark } from '../components/themes/DefaultTheme';
import Comics from '../pages/comics';
import Series from '../pages/curse-of-strahd';
import { getServerSideProps } from '../pages/comics/curse-of-strahd/[issue]';
import { series, issuePath } from '../data/curseOfStrahd';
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
	const section = (name) =>
		within(screen.getByRole('heading', { name }).closest('section'));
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
	expect(issuePath(1)).toBe('/comics/curse-of-strahd/issue1');
	for (const issue of series.issues) {
		expect(
			screen.getByRole('link', { name: `Read issue ${issue.number} →` })
		).toHaveAttribute('href', issuePath(issue.number));
	}
});

it('rejects unlisted issue paths', async () => {
	expect(await getServerSideProps({ params: { issue: '../shoebox' } })).toEqual(
		{ notFound: true }
	);
});

it.each(series.issues)(
	'opens $title with ordered, in-bounds panel artwork',
	async ({ number }) => {
		const {
			props: { config },
		} = await getServerSideProps({ params: { issue: 'issue' + number } });
		const { book } = Client(config);
		expect(book.pages.map((page) => page.panels.length)).toEqual([
			5, 7, 10, 5, 7, 4, 6, 5, 5, 5, 7, 5, 7, 5, 5,
		]);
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
			const height = i === 8 ? 824 : 1536;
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
			}
		}
	}
);
