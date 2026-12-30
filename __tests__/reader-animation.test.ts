import { Client } from '../components/comicReader/PsychoClient';
import Page from '../components/comicReader/Page';
import { drawCanvas, zoomPan } from '../utils/CanvasHelper';
import { loadImageAndCache } from '../utils/imageCache';

jest.mock('../utils/imageCache', () => ({
	loadImageAndCache: jest.fn().mockResolvedValue({}),
}));

const mockedLoadImageAndCache = jest.mocked(loadImageAndCache);

function createMockCanvas(
	width: number,
	height: number,
	includeCanvasRef = false
) {
	const drawImage = jest.fn();
	const clearRect = jest.fn();
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = includeCanvasRef
		? { canvas, drawImage, clearRect }
		: { drawImage, clearRect };
	jest
		.spyOn(canvas, 'getContext')
		.mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
	jest.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
		x: 0,
		y: 0,
		left: 0,
		top: 0,
		right: width,
		bottom: height,
		width,
		height,
		toJSON: () => ({}),
	});
	return { canvas, drawImage, clearRect };
}

it('continues from the visible position when navigation interrupts a zoom', async () => {
	const frames: FrameRequestCallback[] = [];
	const { canvas, drawImage } = createMockCanvas(500, 500, true);
	const previousAnimationFrame = window.requestAnimationFrame;
	window.requestAnimationFrame = (callback) => {
		frames.push(callback);
		return frames.length;
	};
	const position = (width: number) => ({
		offsetX: 0,
		offsetY: 0,
		scaledWidth: width,
		scaledHeight: width * 1.5,
	});
	const page = new Page({
		imageUrl: 'page',
		panels: [],
		pageDimensions: { width: 400, height: 600 },
	});
	try {
		await zoomPan(canvas, page, position(100), position(200), -1);
		for (let i = 0; i < 10; i++) frames.shift()?.(0);
		const before = drawImage.mock.calls.at(-1)?.[3] as number;
		await zoomPan(canvas, page, position(200), position(300), -1);
		while (frames.length) frames.shift()?.(0);
		const widths = drawImage.mock.calls.map((call) => call[3] as number);
		expect(widths[10]).toBeGreaterThanOrEqual(before);
		expect(widths[10]).toBeLessThan(200);
		expect(widths.every((width, i) => i === 0 || width >= widths[i - 1])).toBe(
			true
		);
		expect(widths.at(-1)).toBe(300);
	} finally {
		window.requestAnimationFrame = previousAnimationFrame;
	}
});

describe('high-resolution panel art', () => {
	const pageArt = Object.assign(document.createElement('img'), {
		src: '/page.jpg',
	});
	const detailArt = Object.assign(document.createElement('img'), {
		src: '/detail.jpg',
	});
	const { book } = Client({
		pages: [
			{
				imageUrl: '/page.jpg',
				pageDimensions: { w: 400, h: 600 },
				panels: [
					{
						imageUrl: '/detail.jpg',
						center: { x: 100, y: 100 },
						dimensions: { w: 200, h: 100 },
					},
					{
						center: { x: 300, y: 100 },
						dimensions: { w: 200, h: 100 },
					},
				],
			},
		],
	});
	const page = book.pages[0];

	function setup() {
		const { canvas, drawImage, clearRect } = createMockCanvas(300, 240);
		let resolveDetail: (value: HTMLImageElement) => void = () => {};
		let rejectDetail: (reason?: unknown) => void = () => {};
		const detail = new Promise<HTMLImageElement>((resolve, reject) => {
			resolveDetail = resolve;
			rejectDetail = reject;
		});
		mockedLoadImageAndCache
			.mockReset()
			.mockImplementation((url) =>
				url === '/detail.jpg' ? detail : Promise.resolve(pageArt)
			);
		return {
			canvas,
			drawImage,
			clearRect,
			resolveDetail: () => resolveDetail(detailArt),
			rejectDetail: () => rejectDetail(new Error('Download failed')),
		};
	}

	it('loads only the page in overview and in a legacy panel', async () => {
		const { canvas, drawImage } = setup();
		await drawCanvas(canvas, page, -1);
		expect(drawImage).toHaveBeenLastCalledWith(pageArt, 70, 0, 160, 240);
		await drawCanvas(canvas, page, 1);
		expect(drawImage).toHaveBeenLastCalledWith(pageArt, -300, -30, 600, 900);
		expect(mockedLoadImageAndCache.mock.calls).toEqual([
			['/page.jpg'],
			['/page.jpg'],
		]);
	});

	it('replaces the selected crop without changing its position or scale', async () => {
		const { canvas, drawImage, clearRect, resolveDetail } = setup();
		await drawCanvas(canvas, page, 0);
		expect(drawImage.mock.calls).toEqual([[pageArt, 0, -30, 600, 900]]);
		resolveDetail();
		await Promise.resolve();
		await Promise.resolve();
		expect(drawImage.mock.calls).toEqual([
			[pageArt, 0, -30, 600, 900],
			[detailArt, 0, 45, 300, 150],
		]);
		expect(clearRect).not.toHaveBeenCalled();
	});

	it('does not paint a delayed panel after switching back to the page', async () => {
		const { canvas, drawImage, resolveDetail } = setup();
		await drawCanvas(canvas, page, 0);
		await drawCanvas(canvas, page, -1);
		resolveDetail();
		await Promise.resolve();
		await Promise.resolve();
		expect(drawImage.mock.calls).toEqual([
			[pageArt, 0, -30, 600, 900],
			[pageArt, 70, 0, 160, 240],
		]);
	});

	it('keeps the page crop if the detail download fails', async () => {
		const { canvas, drawImage, rejectDetail } = setup();
		await drawCanvas(canvas, page, 0);
		rejectDetail();
		await Promise.resolve();
		await Promise.resolve();
		expect(drawImage.mock.calls).toEqual([[pageArt, 0, -30, 600, 900]]);
	});

	it('paints ready detail only after the panel zoom reaches its destination', async () => {
		const { canvas, drawImage, resolveDetail } = setup();
		const frames: FrameRequestCallback[] = [];
		const animation = jest
			.spyOn(window, 'requestAnimationFrame')
			.mockImplementation((callback) => frames.push(callback));
		try {
			await zoomPan(
				canvas,
				page,
				{ offsetX: 70, offsetY: 0, scaledWidth: 160, scaledHeight: 240 },
				{ offsetX: 0, offsetY: -30, scaledWidth: 600, scaledHeight: 900 },
				0
			);
			resolveDetail();
			await Promise.resolve();
			for (let frame = 0; frame < 59; frame++) frames.shift()?.(0);
			expect(drawImage.mock.calls.every(([image]) => image === pageArt)).toBe(
				true
			);
			frames.shift()?.(0);
			await Promise.resolve();
			await Promise.resolve();
			expect(drawImage.mock.calls.slice(-2)).toEqual([
				[pageArt, 0, -30, 600, 900],
				[detailArt, 0, 45, 300, 150],
			]);
		} finally {
			animation.mockRestore();
		}
	});
});

describe('isolated panel fallback', () => {
	it('shows the fallback while detail is pending or fails, and ignores late loads after navigation', async () => {
		const pageArt = document.createElement('img');
		const fallbackArt = document.createElement('img');
		let resolveFallback!: (image: HTMLImageElement) => void;
		let rejectDetail!: (reason: Error) => void;
		const fallback = new Promise<HTMLImageElement>((resolve) => {
			resolveFallback = resolve;
		});
		const detail = new Promise<HTMLImageElement>((_, reject) => {
			rejectDetail = reject;
		});
		mockedLoadImageAndCache
			.mockReset()
			.mockImplementation((url) =>
				url === 'fallback'
					? fallback
					: url === 'detail'
						? detail
						: Promise.resolve(pageArt)
			);
		const page = Client({
			pages: [
				{
					imageUrl: 'page',
					pageDimensions: { w: 400, h: 600 },
					panels: [
						{
							imageUrl: 'detail',
							fallbackImageUrl: 'fallback',
							center: { x: 100, y: 100 },
							dimensions: { w: 200, h: 100 },
						},
					],
				},
			],
		}).book.pages[0];
		const { canvas, drawImage } = createMockCanvas(300, 240);
		const fillRect = jest.fn();
		(canvas.getContext('2d') as CanvasRenderingContext2D).fillRect = fillRect;
		await drawCanvas(canvas, page, 0);
		expect(fillRect).toHaveBeenCalled();
		expect(drawImage.mock.calls.map((call) => call[0])).toEqual([pageArt]);
		resolveFallback(fallbackArt);
		await Promise.resolve();
		expect(drawImage.mock.calls.at(-1)?.[0]).toBe(fallbackArt);
		rejectDetail(new Error('failed'));
		await Promise.resolve();
		await Promise.resolve();
		expect(drawImage.mock.calls.at(-1)?.[0]).toBe(fallbackArt);
		await drawCanvas(canvas, page, -1);
		expect(drawImage.mock.calls.at(-1)?.[0]).toBe(pageArt);
	});
	it('never paints a fallback that arrives after navigation', async () => {
		const pageArt = document.createElement('img');
		const fallbackArt = document.createElement('img');
		let resolveFallback!: (image: HTMLImageElement) => void;
		const fallback = new Promise<HTMLImageElement>((resolve) => {
			resolveFallback = resolve;
		});
		mockedLoadImageAndCache
			.mockReset()
			.mockImplementation((url) =>
				url === 'fallback' ? fallback : Promise.resolve(pageArt)
			);
		const page = Client({
			pages: [
				{
					imageUrl: 'page',
					pageDimensions: { w: 400, h: 600 },
					panels: [
						{
							fallbackImageUrl: 'fallback',
							center: { x: 100, y: 100 },
							dimensions: { w: 200, h: 100 },
						},
					],
				},
			],
		}).book.pages[0];
		const { canvas, drawImage } = createMockCanvas(300, 240);
		(canvas.getContext('2d') as CanvasRenderingContext2D).fillRect = jest.fn();
		await drawCanvas(canvas, page, 0);
		await drawCanvas(canvas, page, -1);
		resolveFallback(fallbackArt);
		await Promise.resolve();
		expect(drawImage.mock.calls.map((call) => call[0])).toEqual([
			pageArt,
			pageArt,
		]);
	});
});

it('recovers the page crop when both isolated images fail', async () => {
	const pageArt = document.createElement('img');
	let rejectFallback!: (error: Error) => void;
	let rejectDetail!: (error: Error) => void;
	const fallback = new Promise<HTMLImageElement>((_, reject) => {
		rejectFallback = reject;
	});
	const detail = new Promise<HTMLImageElement>((_, reject) => {
		rejectDetail = reject;
	});
	mockedLoadImageAndCache
		.mockReset()
		.mockImplementation((url) =>
			url === 'fallback'
				? fallback
				: url === 'detail'
					? detail
					: Promise.resolve(pageArt)
		);
	const page = Client({
		pages: [
			{
				imageUrl: 'page',
				pageDimensions: { w: 400, h: 600 },
				panels: [
					{
						imageUrl: 'detail',
						fallbackImageUrl: 'fallback',
						center: { x: 100, y: 100 },
						dimensions: { w: 200, h: 100 },
					},
				],
			},
		],
	}).book.pages[0];
	const { canvas, drawImage } = createMockCanvas(300, 240);
	(canvas.getContext('2d') as CanvasRenderingContext2D).fillRect = jest.fn();
	await drawCanvas(canvas, page, 0);
	rejectFallback(new Error('failed'));
	rejectDetail(new Error('failed'));
	await Promise.resolve();
	await Promise.resolve();
	await Promise.resolve();
	await Promise.resolve();
	expect(
		drawImage.mock.calls.filter((call) => call[0] === pageArt)
	).toHaveLength(2);
});

it('fits wide artwork into the reader without stretching it to a tall page frame', async () => {
	const image = new Image();
	mockedLoadImageAndCache.mockReset().mockResolvedValue(image);
	const page = Client({
		pages: [
			{
				imageUrl: 'page',
				pageDimensions: { w: 400, h: 600 },
				panels: [
					{
						imageUrl: 'detail',
						originalAspect: 1.5,
						center: { x: 100, y: 200 },
						dimensions: { w: 200, h: 400 },
					},
				],
			},
		],
	}).book.pages[0];
	const { canvas, drawImage } = createMockCanvas(300, 440);
	(canvas.getContext('2d') as CanvasRenderingContext2D).fillRect = jest.fn();
	await drawCanvas(canvas, page, 0);
	await Promise.resolve();
	expect(drawImage.mock.calls.at(-1)).toEqual([image, 0, 120, 300, 200]);
});
