import { zoomPan } from '../utils/CanvasHelper';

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
	try {
		await zoomPan(canvas, 'page', position(100), position(200));
		for (let i = 0; i < 10; i++) frames.shift()();
		const before = drawImage.mock.calls.at(-1)[3];
		await zoomPan(canvas, 'page', position(200), position(300));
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
