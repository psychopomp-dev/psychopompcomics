export const GTM_ID = process.env.NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID;

export const initGtm = (): void => {
	if (!GTM_ID || typeof window === 'undefined') {
		return;
	}
	if (!Array.isArray(window.dataLayer)) {
		window.dataLayer = [];
	}
	if (!window.dataLayer.some((entry) => entry.event === 'gtm.js')) {
		window.dataLayer.push({
			'gtm.start': Date.now(),
			event: 'gtm.js',
		});
	}
};

export const pageview = (url: string): void => {
	if (
		!GTM_ID ||
		typeof window === 'undefined' ||
		typeof window.dataLayer?.push !== 'function'
	) {
		return;
	}
	window.dataLayer.push({
		event: 'pageview',
		page: url,
	});
};
