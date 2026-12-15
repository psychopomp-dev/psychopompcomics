import { Client } from '../components/comicReader/PsychoClient';
import { drawCanvas, zoomPan } from '../utils/CanvasHelper';
import { loadImageAndCache } from '../utils/imageCache';

jest.mock('../utils/imageCache', () => ({
	loadImageAndCache: jest.fn().mockResolvedValue({}),
}));

it('continues from the visible position when navigation interrupts a zoom', async () => {
	const frames = [];
	const drawImage = jest.fn();
	const canvas = {
		width: 500,
		height: 500,
		getContext: () => ({ canvas, drawImage, clearRect: jest.fn() }),
	};
	const previousAnimationFrame = window.requestAnimationFrame;
	window.requestAnimationFrame = (callback) => {
		frames.push(callback);
		return frames.length;
	};
	const position = (width) => ({
		offsetX: 0,
		offsetY: 0,
		scaledWidth: width,
		scaledHeight: width * 1.5,
	});
	const page = { imageUrl: 'page', panels: [] };
	try {
		await zoomPan(canvas, page, position(100), position(200), -1);
		for (let i = 0; i < 10; i++) frames.shift()();
		const before = drawImage.mock.calls.at(-1)[3];
		await zoomPan(canvas, page, position(200), position(300), -1);
		while (frames.length) frames.shift()();
		const widths = drawImage.mock.calls.map((call) => call[3]);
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
	const pageArt = { src: '/page.jpg' };
	const detailArt = { src: '/detail.jpg' };
	const { book } = Client({
		pages: [
			{
				imageUrl: pageArt.src,
				pageDimensions: { w: 400, h: 600 },
				panels: [
					{
						imageUrl: detailArt.src,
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
		const drawImage = jest.fn();
		const clearRect = jest.fn();
		const canvas = {
			width: 300,
			height: 240,
			getContext: () => ({ drawImage, clearRect }),
			getBoundingClientRect: () => ({ width: 300, height: 240 }),
		};
		let resolveDetail;
		let rejectDetail;
		const detail = new Promise((resolve, reject) => {
			resolveDetail = resolve;
			rejectDetail = reject;
		});
		loadImageAndCache
			.mockReset()
			.mockImplementation((url) =>
				url === detailArt.src ? detail : Promise.resolve(pageArt)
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
		expect(loadImageAndCache.mock.calls).toEqual([
			[pageArt.src],
			[pageArt.src],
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
		const frames = [];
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
			for (let frame = 0; frame < 59; frame++) frames.shift()();
			expect(drawImage.mock.calls.every(([image]) => image === pageArt)).toBe(
				true
			);
			frames.shift()();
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
