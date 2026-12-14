const imageCache = new Map<
	string,
	{ image: HTMLImageElement; loaded: Promise<HTMLImageElement> }
>();

export function loadImageAndCache(
	url: string,
	priority: 'high' | 'low' = 'high'
): Promise<HTMLImageElement> {
	const cached = imageCache.get(url);
	if (cached) {
		if (priority === 'high') cached.image.fetchPriority = 'high';
		return cached.loaded;
	}

	const image = new Image();
	image.fetchPriority = priority;
	const loaded = new Promise<HTMLImageElement>((resolve, reject) => {
		image.onload = () => resolve(image);
		image.onerror = () => {
			imageCache.delete(url);
			reject(new Error(`Failed to load comic image: ${url}`));
		};
	});

	imageCache.set(url, { image, loaded });
	image.src = url;
	return loaded;
}
