import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { usePsychoClient } from '../hooks/usePsychoClient';
import minimalConfig from './fixtures/minimal-reader-config.json';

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
