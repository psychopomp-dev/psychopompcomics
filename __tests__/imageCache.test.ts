import { loadImageAndCache } from '../utils/imageCache';

interface ImageRequest {
	url: string;
	image: HTMLImageElement;
}

let OriginalImage: typeof global.Image;
let requests: ImageRequest[];

beforeEach(() => {
	OriginalImage = global.Image;
	requests = [];
	global.Image = function MockImage() {
		const img = document.createElement('img');
		Object.defineProperty(img, 'src', {
			configurable: true,
			set(url: string) {
				requests.push({ url, image: img });
			},
		});
		return img;
	} as unknown as typeof global.Image;
});

afterEach(() => {
	global.Image = OriginalImage;
});

it('shares a pending preload when its page is opened', async () => {
	const url = '/test/preloaded.jpg';
	const background = loadImageAndCache(url, 'low');
	expect(requests).toHaveLength(1);
	expect(requests[0].image.fetchPriority).toBe('low');

	const foreground = loadImageAndCache(url);
	expect(requests).toHaveLength(1);
	expect(requests[0].image.fetchPriority).toBe('high');

	requests[0].image.onload?.(new Event('load'));
	await expect(background).resolves.toBe(requests[0].image);
	await expect(foreground).resolves.toBe(requests[0].image);
	await expect(loadImageAndCache(url)).resolves.toBe(requests[0].image);
	expect(requests).toHaveLength(1);
});

it('can retry a page after its preload fails', async () => {
	const url = '/test/retry.jpg';
	const background = loadImageAndCache(url, 'low');
	requests[0].image.onerror?.(new Event('error'));
	await expect(background).rejects.toThrow(url);

	const retry = loadImageAndCache(url);
	expect(requests).toHaveLength(2);
	requests[1].image.onload?.(new Event('load'));
	await expect(retry).resolves.toBe(requests[1].image);
});
