import { render, screen } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { themeDark } from '../components/themes/DefaultTheme';
import LogoTextImage from '../components/LogoTextImage';
import LogoWithText from '../components/LogoWithText';

const routerEvents = {
	on: jest.fn(),
	off: jest.fn(),
};

const mockGtm: {
	GTM_ID: string | undefined;
	initGtm: jest.Mock;
	pageview: jest.Mock;
} = {
	GTM_ID: undefined,
	initGtm: jest.fn(),
	pageview: jest.fn(),
};

jest.mock('../lib/gtm', () => ({
	get GTM_ID() {
		return mockGtm.GTM_ID;
	},
	initGtm: () => mockGtm.initGtm(),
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
	return function MockScript({
		id,
		src,
		dangerouslySetInnerHTML,
	}: {
		id?: string;
		src?: string;
		dangerouslySetInnerHTML?: { __html: string };
	}) {
		return (
			<div
				data-testid='next-script'
				data-script-id={id}
				data-script-src={src}
				data-has-inline={String(Boolean(dangerouslySetInnerHTML))}
			/>
		);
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
		mockGtm.initGtm.mockClear();
		mockGtm.pageview.mockClear();
		routerEvents.on.mockClear();
		routerEvents.off.mockClear();
	});

	afterAll(() => {
		process.env = originalEnv;
	});

	it('no-ops lib/gtm initGtm and pageview when NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID is unset', () => {
		delete process.env.NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID;
		jest.isolateModules(() => {
			const gtm = jest.requireActual<typeof import('../lib/gtm')>('../lib/gtm');
			expect(gtm.GTM_ID).toBeUndefined();
			expect(() => gtm.initGtm()).not.toThrow();
			expect(window.dataLayer).toBeUndefined();
			expect(() => gtm.pageview('/comics')).not.toThrow();
		});
	});

	it('initializes dataLayer idempotently and pushes pageview when GTM_ID is set', () => {
		process.env.NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID = 'GTM-TEST123';
		jest.isolateModules(() => {
			const gtm = jest.requireActual<typeof import('../lib/gtm')>('../lib/gtm');
			expect(gtm.GTM_ID).toBe('GTM-TEST123');
			expect(() => gtm.pageview('/about')).not.toThrow();

			gtm.initGtm();
			gtm.initGtm();
			expect(window.dataLayer).toHaveLength(1);
			expect(window.dataLayer?.[0]).toEqual({
				'gtm.start': expect.any(Number),
				event: 'gtm.js',
			});

			gtm.pageview('/about');
			expect(window.dataLayer).toHaveLength(2);
			expect(window.dataLayer?.[1]).toEqual({
				event: 'pageview',
				page: '/about',
			});
		});
	});

	it('skips GTM Script, initGtm, and routeChangeComplete listener when GTM_ID is unset', () => {
		mockGtm.GTM_ID = undefined;
		const DummyPage = () => <main>Page content</main>;
		const { queryByTestId } = render(
			<App Component={DummyPage} pageProps={{}} />
		);

		expect(queryByTestId('next-script')).toBeNull();
		expect(mockGtm.initGtm).not.toHaveBeenCalled();
		expect(routerEvents.on).not.toHaveBeenCalled();
	});

	it('renders external GTM Script without inline JS and registers routeChangeComplete listener when GTM_ID is set', () => {
		mockGtm.GTM_ID = 'GTM-TEST123';
		const DummyPage = () => <main>Page content</main>;
		const { getByTestId } = render(
			<App Component={DummyPage} pageProps={{}} />
		);

		const script = getByTestId('next-script');
		expect(script).toHaveAttribute('data-script-id', 'google-tag-manager');
		expect(script).toHaveAttribute(
			'data-script-src',
			'https://www.googletagmanager.com/gtm.js?id=GTM-TEST123'
		);
		expect(script).toHaveAttribute('data-has-inline', 'false');
		expect(mockGtm.initGtm).toHaveBeenCalledTimes(1);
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
