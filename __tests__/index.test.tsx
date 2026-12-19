import { ThemeProvider } from 'styled-components';
import { themeDark } from '../components/themes/DefaultTheme';
import { GlobalStyle } from '../components/styles/GlobalStyles.styled';
import Home from '../pages/index';
import { render, screen } from '@testing-library/react';
import '../__mocks__/intersection-observer';

describe('Home Page', () => {
	const renderHomePage = async () => {
		const view = render(
			<>
				<GlobalStyle />
				<ThemeProvider theme={themeDark}>
					<Home />
				</ThemeProvider>
			</>
		);
		await screen.findByRole('heading', { name: 'The Seed of Cain' });
		await screen.findByRole('heading', { name: 'More to read' });
		return view;
	};

	it('should render the hero banner', async () => {
		await renderHomePage();
		const heroImg = screen.getByRole('img', {
			name: /Colonel Frost holding a pistol and standing in a pile of dead robots, second image layer/i,
		});
		expect(heroImg).toBeInTheDocument();
	});

	it('should render a comic logo bar', async () => {
		await renderHomePage();
		const socLogo = screen.getByRole('img', {
			name: /seed of cain logo/i,
		});
		expect(socLogo).toBeInTheDocument();
	});

	it('links readers to the first issue and more comics', async () => {
		await renderHomePage();
		expect(
			screen.getByRole('link', { name: 'Read issue 1 →' })
		).toHaveAttribute('href', '/comics/seed-of-cain/issue1');
		expect(
			screen
				.getAllByRole('link', { name: 'The Mists Remember' })
				.some((link) => link.getAttribute('href') === '/curse-of-strahd')
		).toBe(true);
		expect(
			screen
				.getAllByRole('link', { name: 'Psycho Shorts' })
				.some((link) => link.getAttribute('href') === '/comics#psycho-shorts')
		).toBe(true);
	});

	it('renders zero form or input elements', async () => {
		const { container } = await renderHomePage();
		expect(container.querySelectorAll('form')).toHaveLength(0);
		expect(container.querySelectorAll('input')).toHaveLength(0);
	});
});
