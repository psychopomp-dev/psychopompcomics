import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { usePsychoClient } from '../hooks/usePsychoClient';
import minimalConfig from './fixtures/minimal-reader-config.json';

jest.mock('../utils/CanvasHelper', () => ({ drawCanvas: jest.fn() }));
import { drawCanvas } from '../utils/CanvasHelper';

it('navigates the first and last page panels with the keyboard', () => {
	const onSlideChange = jest.fn();
	const swiper = {
		activeIndex: 0,
		realIndex: 0,
		slides: [{}],
		isBeginning: true,
		isEnd: true,
		allowSlideNext: true,
		allowSlidePrev: true,
		slideNext: jest.fn(),
		slidePrev: jest.fn(),
	};

	function Reader() {
		const client = usePsychoClient(minimalConfig, false, onSlideChange, 0, -1);
		client.swiperRef.current = swiper;
		client.psychoClient.book.pages[0].goToPanel = (_from, to) => to;
		return null;
	}

	render(<Reader />);
	expect(swiper.allowSlideNext).toBe(false);
	fireEvent.keyDown(window, { key: 'ArrowRight' });
	expect(onSlideChange).toHaveBeenLastCalledWith(0, 0);
	fireEvent.keyDown(window, { key: 'ArrowLeft' });
	expect(onSlideChange).toHaveBeenLastCalledWith(0, -1);
});

it('steps back through the final page before going to the preceding page', () => {
	const config = { pages: [minimalConfig.pages[0], minimalConfig.pages[0]] };
	const onSlideChange = jest.fn();
	const swiper = {
		activeIndex: 1,
		realIndex: 1,
		slides: [{}, {}],
		isBeginning: false,
		isEnd: true,
		allowSlideNext: true,
		allowSlidePrev: true,
		slidePrev: jest.fn(),
	};

	function Reader() {
		const client = usePsychoClient(config, false, onSlideChange, 1, 0);
		client.swiperRef.current = swiper;
		client.psychoClient.book.pages[1].goToPanel = (_from, to) => to;
		return null;
	}

	render(<Reader />);
	fireEvent.keyDown(window, { key: 'ArrowLeft' });
	expect(onSlideChange).toHaveBeenLastCalledWith(1, -1);
});

it('allows navigation when the host does not provide a change callback', () => {
	const swiper = {
		activeIndex: 0,
		realIndex: 0,
		slides: [{}],
		isBeginning: true,
		isEnd: true,
		allowSlideNext: true,
		allowSlidePrev: true,
		slideNext: jest.fn(),
		slidePrev: jest.fn(),
	};

	function Reader() {
		const client = usePsychoClient(minimalConfig, false, undefined, 0, -1);
		client.swiperRef.current = swiper;
		client.psychoClient.book.pages[0].goToPanel = (_from, to) => to;
		return null;
	}

	render(<Reader />);
	expect(() => fireEvent.keyDown(window, { key: 'ArrowRight' })).not.toThrow();
});

it('redraws the page when its canvas layout changes', async () => {
	let onResize;
	const originalResizeObserver = global.ResizeObserver;
	const observe = jest.fn();
	const disconnect = jest.fn();
	global.ResizeObserver = class {
		constructor(callback) {
			onResize = callback;
		}
		observe = observe;
		disconnect = disconnect;
	};
	function Reader() {
		const { canvasRefs } = usePsychoClient(minimalConfig, false, undefined, 0, -1);
		return <canvas ref={canvasRefs[0]} />;
	}

	const { container, unmount } = render(<Reader />);
	const canvas = container.querySelector('canvas');
	expect(observe).toHaveBeenCalledWith(canvas);

	jest.useFakeTimers();
	onResize([{ target: canvas }]);
	jest.advanceTimersByTime(100);
	expect(drawCanvas).toHaveBeenCalledWith(
		canvas,
		expect.anything(),
		-1
	);

	unmount();
	jest.useRealTimers();
	global.ResizeObserver = originalResizeObserver;
	expect(disconnect).toHaveBeenCalled();
});
