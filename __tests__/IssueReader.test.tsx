import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
} from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { themeDark } from '../components/themes/DefaultTheme';
import IssueReader from '../components/comicReader/IssueReader';
import { drawCanvas } from '../utils/CanvasHelper';
import { loadImageAndCache } from '../utils/imageCache';
import type { IConfig } from '../components/comicReader/IConfig';
import minimalConfig from './fixtures/minimal-reader-config.json';

const mockRouter: { query: Record<string, string>; replace: jest.Mock } = {
	query: {},
	replace: jest.fn(),
};

jest.mock('next/router', () => ({ useRouter: () => mockRouter }));
jest.mock('../utils/CanvasHelper', () => ({
	...jest.requireActual<typeof import('../utils/CanvasHelper')>(
		'../utils/CanvasHelper'
	),
	drawCanvas: jest.fn(),
}));
jest.mock('../utils/imageCache', () => ({ loadImageAndCache: jest.fn() }));
jest.mock('../components/styles/MotionLogo.styled', () => ({
	__esModule: true,
	default: ({ loop }: { loop?: boolean }) => (
		<div data-testid='motion-logo' data-loop={String(loop)} />
	),
}));

const mockedDrawCanvas = jest.mocked(drawCanvas);
const mockedLoadImageAndCache = jest.mocked(loadImageAndCache);

const firstPage = minimalConfig.pages[0];
const config: IConfig = {
	pages: [
		{ ...firstPage, panels: [firstPage.panels[0], firstPage.panels[0]] },
		{ ...firstPage, imageUrl: '/images/test/page-2.jpg', panels: [] },
	],
};

function renderReader(psychoReaderConfig: IConfig = config) {
	return render(
		<ThemeProvider theme={themeDark}>
			<IssueReader psychoReaderConfig={psychoReaderConfig} path='/comic' />
		</ThemeProvider>
	);
}

function expectLocation(path: string) {
	expect(mockRouter.replace).toHaveBeenLastCalledWith(path, undefined, {
		shallow: true,
		scroll: false,
	});
}

beforeEach(() => {
	mockRouter.query = {};
	mockRouter.replace.mockReset();
	mockedDrawCanvas.mockReset().mockResolvedValue(undefined);
	mockedLoadImageAndCache
		.mockReset()
		.mockResolvedValue(document.createElement('img'));
});

it('advances whole pages by default and offers the catalog at the end', async () => {
	renderReader();
	expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
	fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
	expectLocation('/comic?page=1');
	expect(screen.getByRole('img', { name: /page 2 of 2/i })).toBeInTheDocument();
	expect(screen.getByRole('link', { name: 'Back to comics' })).toHaveAttribute(
		'href',
		'/comics'
	);

	fireEvent.keyDown(window, { key: 'ArrowUp' });
	expectLocation('/comic');
	expect(screen.getByRole('img', { name: /page 1 of 2/i })).toBeInTheDocument();
	await waitFor(() => expect(screen.queryByTestId('motion-logo')).toBeNull());
});

it('opens a panel link in guided view and advances by panel', async () => {
	mockRouter.query = { panel: '0' };
	renderReader();
	expect(
		screen.getByRole('img', { name: /page 1 of 2.*panel 1 of 2/i })
	).toBeInTheDocument();

	fireEvent.keyDown(window, { key: 'ArrowRight' });
	expectLocation('/comic?panel=1');
	expect(
		screen.getByRole('img', { name: /page 1 of 2.*panel 2 of 2/i })
	).toBeInTheDocument();

	fireEvent.click(screen.getByRole('button', { name: 'Next panel' }));
	expectLocation('/comic?page=1');
	expect(screen.getByRole('img', { name: /page 2 of 2/i })).toBeInTheDocument();
	await waitFor(() => expect(screen.queryByTestId('motion-logo')).toBeNull());
});

it('opens the chosen whole page and keeps the select usable with arrow keys', async () => {
	renderReader();
	const pageSelect = screen.getByRole('combobox', { name: 'Jump to page' });
	fireEvent.keyDown(pageSelect, { key: 'ArrowRight' });
	expect(mockRouter.replace).not.toHaveBeenCalled();

	fireEvent.change(pageSelect, {
		target: {
			value: screen.getAllByRole<HTMLOptionElement>('option')[1].value,
		},
	});
	expectLocation('/comic?page=1');
	expect(screen.getByRole('img', { name: /page 2 of 2/i })).toBeInTheDocument();
	await waitFor(() => expect(screen.queryByTestId('motion-logo')).toBeNull());
});

it('keeps the big loader for the first draw and retries a later failed page in place', async () => {
	let finishFirstDraw: () => void = () => {};
	const firstDraw = new Promise<void>((resolve) => {
		finishFirstDraw = resolve;
	});
	mockedDrawCanvas.mockImplementation((_canvas, page) => {
		if (page.imageUrl === firstPage.imageUrl) return firstDraw;
		return Promise.reject(new Error('Image download failed'));
	});

	renderReader();
	expect(screen.getByTestId('motion-logo')).toHaveAttribute(
		'data-loop',
		'true'
	);
	await act(async () => finishFirstDraw());
	await waitFor(() => expect(screen.queryByTestId('motion-logo')).toBeNull());

	fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
	const retry = await screen.findByRole('button', { name: 'Retry page' });
	expect(screen.queryByTestId('motion-logo')).toBeNull();
	expectLocation('/comic?page=1');

	mockedDrawCanvas.mockResolvedValue(undefined);
	fireEvent.click(retry);
	await waitFor(() =>
		expect(screen.queryByRole('button', { name: 'Retry page' })).toBeNull()
	);
	expectLocation('/comic?page=1');
	expect(screen.getByRole('img', { name: /page 2 of 2/i })).toBeInTheDocument();
});

it('offers page navigation alone when an issue has no mapped panels', async () => {
	renderReader({ pages: [config.pages[1]] });
	fireEvent.click(screen.getByRole('button', { name: 'Reading options' }));
	expect(screen.queryByRole('button', { name: 'Guided view' })).toBeNull();
	expect(screen.getByRole('img', { name: /page 1 of 1/i })).toBeInTheDocument();
	expect(
		screen.getByRole('link', { name: 'Back to comics' })
	).toBeInTheDocument();
	await waitFor(() => expect(screen.queryByTestId('motion-logo')).toBeNull());
});

it('lets fullscreen reopen after the browser exits it', async () => {
	let fullscreenElement: Element | null = null;
	const request = jest.fn(function (this: HTMLElement) {
		fullscreenElement = this;
		document.dispatchEvent(new Event('fullscreenchange'));
		return Promise.resolve();
	});
	const exit = jest.fn(() => {
		fullscreenElement = null;
		document.dispatchEvent(new Event('fullscreenchange'));
		return Promise.resolve();
	});
	const fullscreenExit = Object.getOwnPropertyDescriptor(
		document,
		'exitFullscreen'
	);
	const fullscreenGetter = Object.getOwnPropertyDescriptor(
		document,
		'fullscreenElement'
	);
	const fullscreenRequest = Object.getOwnPropertyDescriptor(
		HTMLElement.prototype,
		'requestFullscreen'
	);
	const restore = (
		object: object,
		key: PropertyKey,
		descriptor: PropertyDescriptor | undefined
	) => {
		if (descriptor) Object.defineProperty(object, key, descriptor);
		else delete (object as Record<PropertyKey, unknown>)[key];
	};

	Object.defineProperty(document, 'fullscreenElement', {
		configurable: true,
		get: () => fullscreenElement,
	});
	Object.defineProperty(document, 'exitFullscreen', {
		configurable: true,
		value: exit,
	});
	Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
		configurable: true,
		value: request,
	});

	try {
		renderReader();
		fireEvent.click(screen.getByRole('button', { name: 'Enter fullscreen' }));
		expect(
			screen.queryByRole('group', { name: 'Reading controls' })
		).toBeNull();
		fireEvent.click(
			screen.getByRole('button', { name: 'Next panel from right edge' })
		);
		expectLocation('/comic?panel=0');
		expect(
			screen.queryByRole('group', { name: 'Reading controls' })
		).toBeNull();
		fireEvent.click(screen.getByRole('img', { name: /panel 1 of 2/i }));
		expect(exit).toHaveBeenCalledTimes(1);
		expect(
			screen.getByRole('button', { name: 'Enter fullscreen' })
		).toBeInTheDocument();
		fireEvent.click(screen.getByRole('button', { name: 'Enter fullscreen' }));
		act(() => {
			fullscreenElement = null;
			document.dispatchEvent(new Event('fullscreenchange'));
		});
		fireEvent.click(screen.getByRole('button', { name: 'Enter fullscreen' }));
		expect(request).toHaveBeenCalledTimes(3);
		await waitFor(() => expect(screen.queryByTestId('motion-logo')).toBeNull());
	} finally {
		restore(document, 'exitFullscreen', fullscreenExit);
		restore(document, 'fullscreenElement', fullscreenGetter);
		restore(HTMLElement.prototype, 'requestFullscreen', fullscreenRequest);
	}
});

it('hides the controls and restores them at the same reading position', async () => {
	mockRouter.query = { panel: '1' };
	renderReader();
	const panel = /page 1 of 2.*panel 2 of 2/i;
	await waitFor(() => expect(screen.queryByTestId('motion-logo')).toBeNull());

	fireEvent.click(screen.getByRole('button', { name: 'Reading options' }));
	fireEvent.click(screen.getByRole('button', { name: 'Hide controls' }));
	expect(screen.queryByRole('combobox', { name: 'Jump to page' })).toBeNull();
	expect(screen.getByRole('img', { name: panel })).toBeInTheDocument();
	const reveal = screen.getByRole('button', { name: 'Show controls' });
	expect(reveal).toHaveFocus();
	fireEvent.click(reveal);
	expect(screen.getByRole('button', { name: 'Reading options' })).toHaveFocus();
	expect(
		screen.getByRole('combobox', { name: 'Jump to page' })
	).toBeInTheDocument();
	expect(screen.getByRole('img', { name: panel })).toBeInTheDocument();
	expect(mockRouter.replace).not.toHaveBeenCalled();
});

it('redraws the same panel after the viewport changes', async () => {
	mockRouter.query = { panel: '1' };
	renderReader();
	await waitFor(() => expect(screen.queryByTestId('motion-logo')).toBeNull());
	const canvas = screen.getByRole('img', { name: /panel 2 of 2/i });
	mockedDrawCanvas.mockClear();

	fireEvent(window, new Event('resize'));

	await waitFor(() =>
		expect(mockedDrawCanvas).toHaveBeenCalledWith(
			canvas,
			expect.objectContaining({ imageUrl: firstPage.imageUrl }),
			1
		)
	);
	expect(mockRouter.replace).not.toHaveBeenCalled();
});

it('draws the linked page before loading the next page and then the rest', async () => {
	let finishFirstDraw: () => void = () => {};
	let finishNextImage: (value: HTMLImageElement) => void = () => {};
	mockedDrawCanvas.mockReturnValue(
		new Promise((resolve) => {
			finishFirstDraw = resolve;
		})
	);
	mockedLoadImageAndCache.mockReturnValueOnce(
		new Promise((resolve) => {
			finishNextImage = resolve;
		})
	);

	mockRouter.query = { page: '1' };
	const lastPage = { ...firstPage, imageUrl: '/images/test/page-3.jpg' };
	renderReader({ pages: [...config.pages, lastPage] });
	expect(screen.getByRole('img', { name: /page 2 of 3/i })).toBeInTheDocument();
	expect(screen.getByTestId('motion-logo')).toBeInTheDocument();
	expect(mockedLoadImageAndCache).not.toHaveBeenCalled();

	await act(async () => finishFirstDraw());
	expect(mockedLoadImageAndCache.mock.calls).toEqual([
		[lastPage.imageUrl, 'low'],
	]);

	await act(async () => finishNextImage(document.createElement('img')));
	expect(mockedLoadImageAndCache.mock.calls).toEqual([
		[lastPage.imageUrl, 'low'],
		[firstPage.imageUrl, 'low'],
	]);
});

it('uses horizontal arrows for panels and vertical arrows for full pages', async () => {
	renderReader();

	fireEvent.keyDown(window, { key: 'ArrowRight' });
	expectLocation('/comic?panel=0');
	expect(
		screen.getByRole('img', { name: /panel 1 of 2/i })
	).toBeInTheDocument();

	fireEvent.keyDown(window, { key: 'ArrowDown' });
	expectLocation('/comic?page=1');
	expect(
		screen.getByRole('button', { name: 'Previous page' })
	).toBeInTheDocument();

	fireEvent.keyDown(window, { key: 'ArrowLeft' });
	expectLocation('/comic?panel=1');
	expect(
		screen.getByRole('img', { name: /panel 2 of 2/i })
	).toBeInTheDocument();
	await waitFor(() => expect(screen.queryByTestId('motion-logo')).toBeNull());
});

it('hides the idle toolbar and lets an artwork tap toggle it at the same page', async () => {
	jest.useFakeTimers();
	try {
		mockRouter.query = { page: '1' };
		renderReader();
		await act(async () => {});
		const toolbar = { name: 'Reading controls' };
		const artwork = screen.getByRole('img', { name: /page 2 of 2/i });
		expect(screen.getByRole('group', toolbar)).toBeInTheDocument();

		act(() => jest.advanceTimersByTime(6500));
		expect(screen.queryByRole('group', toolbar)).toBeNull();

		fireEvent.click(artwork);
		expect(screen.getByRole('group', toolbar)).toBeInTheDocument();
		fireEvent.click(artwork);
		expect(screen.queryByRole('group', toolbar)).toBeNull();
		expect(mockRouter.replace).not.toHaveBeenCalled();
	} finally {
		jest.useRealTimers();
	}
});

it('keeps the toolbar open while the reading options are in use', async () => {
	jest.useFakeTimers();
	try {
		renderReader();
		await act(async () => {});
		fireEvent.click(screen.getByRole('button', { name: 'Reading options' }));

		act(() => jest.advanceTimersByTime(6500));
		expect(screen.getByRole('button', { name: 'Hide controls' })).toBeVisible();
	} finally {
		jest.useRealTimers();
	}
});

it('uses the edge controls to move one panel without opening the toolbar', async () => {
	renderReader();
	await waitFor(() => expect(screen.queryByTestId('motion-logo')).toBeNull());
	fireEvent.click(screen.getByRole('button', { name: 'Reading options' }));
	fireEvent.click(screen.getByRole('button', { name: 'Hide controls' }));
	const next = screen.getByRole('button', {
		name: 'Next panel from right edge',
	});
	fireEvent.click(next);
	expectLocation('/comic?panel=0');
	fireEvent.click(next);
	expectLocation('/comic?panel=1');
	fireEvent.click(
		screen.getByRole('button', { name: 'Previous panel from left edge' })
	);
	expectLocation('/comic?panel=0');
	expect(screen.queryByRole('group', { name: 'Reading controls' })).toBeNull();
	await act(async () => {});
});

it('uses the edge controls to move one page in an issue without mapped panels', async () => {
	renderReader({
		pages: [{ ...firstPage, panels: [] }, config.pages[1]],
	});
	fireEvent.click(
		screen.getByRole('button', { name: 'Next page from right edge' })
	);
	expectLocation('/comic?page=1');
	fireEvent.click(
		screen.getByRole('button', { name: 'Previous page from left edge' })
	);
	expectLocation('/comic');
	await waitFor(() => expect(screen.queryByTestId('motion-logo')).toBeNull());
});

it('zooms into the tapped panel and returns to the whole page on a second tap', async () => {
	const rect = jest
		.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect')
		.mockReturnValue({
			x: 100,
			y: 40,
			left: 100,
			top: 40,
			right: 1100,
			bottom: 840,
			width: 1000,
			height: 800,
			toJSON: () => ({}),
		});
	const context = jest
		.spyOn(HTMLCanvasElement.prototype, 'getContext')
		.mockReturnValue({
			drawImage: jest.fn(),
		} as unknown as CanvasRenderingContext2D);
	const matchMedia = window.matchMedia;
	window.matchMedia = jest.fn().mockReturnValue({
		matches: true,
	} as unknown as MediaQueryList);
	mockedDrawCanvas.mockImplementation(
		jest.requireActual<typeof import('../utils/CanvasHelper')>(
			'../utils/CanvasHelper'
		).drawCanvas
	);

	const panels = [250, 750].map((x) => ({
		center: { x, y: 750 },
		dimensions: { w: 400, h: 1000 },
	}));

	try {
		renderReader({ pages: [{ ...firstPage, panels }] });
		await screen.findByRole('img', { name: 'Page 1 of 1' });
		await waitFor(() => expect(screen.queryByTestId('motion-logo')).toBeNull());
		const canvas = screen.getByRole('img', { name: 'Page 1 of 1' });

		fireEvent.click(canvas, { clientX: 150, clientY: 440 });
		expect(mockRouter.replace).not.toHaveBeenCalled();

		await act(async () =>
			fireEvent.click(canvas, { clientX: 735, clientY: 440 })
		);
		expectLocation('/comic?panel=1');
		expect(canvas).toHaveAccessibleName('Page 1 of 1, Panel 2 of 2');

		await act(async () =>
			fireEvent.click(canvas, { clientX: 600, clientY: 440 })
		);
		expectLocation('/comic');
		expect(canvas).toHaveAccessibleName('Page 1 of 1');
	} finally {
		rect.mockRestore();
		context.mockRestore();
		window.matchMedia = matchMedia;
	}
});
