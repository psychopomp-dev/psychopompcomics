import { render, screen } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { themeDark } from '../components/themes/DefaultTheme';
import LogoTextImage from '../components/LogoTextImage';
import LogoWithText from '../components/LogoWithText';

const routerEvents = {
	on: jest.fn(),
	off: jest.fn(),
};

const mockGtm: { GTM_ID: string | undefined; pageview: jest.Mock } = {
	GTM_ID: undefined,
	pageview: jest.fn(),
};

jest.mock('../lib/gtm', () => ({
	get GTM_ID() {
		return mockGtm.GTM_ID;
	},
	pageview: (...args: Parameters<typeof import('../lib/gtm').pageview>) =>
		mockGtm.pageview(...args),
}));

jest.mock('next/router', () => ({
	useRouter: () => ({
		route: '/about',
		events: routerEvents,
	}),
}));

jest.mock('next/script', () => {
	return function MockScript({ id }: { id?: string }) {
		return <div data-testid='next-script' data-script-id={id} />;
	};
});

jest.mock('../components/Navbar', () => ({
	MotionNavbar: () => <nav aria-label='Mock navigation' />,
}));

jest.mock('../components/HeadTag', () => {
	return function MockHeadTag() {
		return null;
	};
});

import App from '../pages/_app';

describe('GTM guards and brand logo alt text', () => {
	const originalEnv = process.env;

	beforeEach(() => {
		process.env = { ...originalEnv };
		delete window.dataLayer;
		mockGtm.GTM_ID = undefined;
		mockGtm.pageview.mockClear();
		routerEvents.on.mockClear();
		routerEvents.off.mockClear();
	});

	afterAll(() => {
		process.env = originalEnv;
	});

	it('no-ops lib/gtm pageview when NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID is unset or dataLayer is missing', () => {
		delete process.env.NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID;
		jest.isolateModules(() => {
			const gtm = jest.requireActual<typeof import('../lib/gtm')>('../lib/gtm');
			expect(gtm.GTM_ID).toBeUndefined();
			expect(() => gtm.pageview('/comics')).not.toThrow();
		});

		process.env.NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID = 'GTM-TEST123';
		jest.isolateModules(() => {
			const gtm = jest.requireActual<typeof import('../lib/gtm')>('../lib/gtm');
			expect(gtm.GTM_ID).toBe('GTM-TEST123');
			expect(() => gtm.pageview('/about')).not.toThrow();

			window.dataLayer = [];
			gtm.pageview('/about');
			expect(window.dataLayer).toEqual([{ event: 'pageview', page: '/about' }]);
		});
	});

	it('skips GTM Script and routeChangeComplete listener when GTM_ID is unset', () => {
		mockGtm.GTM_ID = undefined;
		const DummyPage = () => <main>Page content</main>;
		const { queryByTestId } = render(
			<App Component={DummyPage} pageProps={{}} />
		);

		expect(queryByTestId('next-script')).toBeNull();
		expect(routerEvents.on).not.toHaveBeenCalled();
	});

	it('renders GTM Script and registers routeChangeComplete listener when GTM_ID is set', () => {
		mockGtm.GTM_ID = 'GTM-TEST123';
		const DummyPage = () => <main>Page content</main>;
		const { getByTestId } = render(<App Component={DummyPage} pageProps={{}} />);

		expect(getByTestId('next-script')).toHaveAttribute(
			'data-script-id',
			'google-tag-manager'
		);
		expect(routerEvents.on).toHaveBeenCalledWith(
			'routeChangeComplete',
			expect.any(Function)
		);
	});

	it('renders corrected Psychopomp Comics alt text on logo components', () => {
		render(
			<ThemeProvider theme={themeDark}>
				<LogoTextImage />
				<LogoWithText />
			</ThemeProvider>
		);

		expect(screen.getAllByAltText('Psychopomp Comics')).toHaveLength(2);
	});
});
