import type { GetServerSidePropsContext } from 'next';
import { ThemeProvider } from 'styled-components';
import { themeDark } from '../components/themes/DefaultTheme';
import { GlobalStyle } from '../components/styles/GlobalStyles.styled';
import SeedOfCain from '../pages/seed-of-cain';
import { getServerSideProps as getSocTestRedirect } from '../pages/soc-test';
import { render, screen } from '@testing-library/react';
import '../__mocks__/intersection-observer';

jest.mock('next/dynamic', () => () => {
	const DynamicComponent = () => null;
	DynamicComponent.displayName = 'LoadableComponent';
	return DynamicComponent;
});

describe('Seed of Cain page', () => {
	it('redirects the old reader URL while keeping its query', async () => {
		expect(
			await getSocTestRedirect({
				resolvedUrl: '/soc-test?page=2&panel=3',
			} as GetServerSidePropsContext)
		).toEqual({
			redirect: {
				destination: '/comics/seed-of-cain/issue1?page=2&panel=3',
				permanent: false,
			},
		});
	});

	it('renders the Cain is coming hero image', () => {
		render(
			<>
				<GlobalStyle />
				<ThemeProvider theme={themeDark}>
					<SeedOfCain />
				</ThemeProvider>
			</>
		);

		expect(
			screen.getByRole('img', { name: /cain is coming/i })
		).toBeInTheDocument();
	});

	it('links to issue 1 while keeping the teaser on the series page', () => {
		render(
			<>
				<GlobalStyle />
				<ThemeProvider theme={themeDark}>
					<SeedOfCain />
				</ThemeProvider>
			</>
		);

		expect(
			screen.getByRole('link', { name: 'Read issue 1 →' })
		).toHaveAttribute('href', '/comics/seed-of-cain/issue1');
		expect(
			screen.getByRole('heading', { name: /something is here/i })
		).toBeInTheDocument();
	});

	it('renders the Something is Here section heading', () => {
		render(
			<>
				<GlobalStyle />
				<ThemeProvider theme={themeDark}>
					<SeedOfCain />
				</ThemeProvider>
			</>
		);

		expect(
			screen.getByRole('heading', { name: /something is here/i })
		).toBeInTheDocument();
	});
});
