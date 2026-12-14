import { loadImageAndCache } from '../utils/imageCache';

let OriginalImage;
let requests;

beforeEach(() => {
	OriginalImage = global.Image;
	requests = [];
	global.Image = class {
		set src(url) {
			requests.push({ url, image: this });
		}
	};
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

	requests[0].image.onload();
	await expect(background).resolves.toBe(requests[0].image);
	await expect(foreground).resolves.toBe(requests[0].image);
	await expect(loadImageAndCache(url)).resolves.toBe(requests[0].image);
	expect(requests).toHaveLength(1);
});

it('can retry a page after its preload fails', async () => {
	const url = '/test/retry.jpg';
	const background = loadImageAndCache(url, 'low');
	requests[0].image.onerror();
	await expect(background).rejects.toThrow(url);

	const retry = loadImageAndCache(url);
	expect(requests).toHaveLength(2);
	requests[1].image.onload();
	await expect(retry).resolves.toBe(requests[1].image);
});
