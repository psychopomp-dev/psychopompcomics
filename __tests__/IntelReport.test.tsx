import { fireEvent, render, screen } from '@testing-library/react';
import { forwardRef, useImperativeHandle, type ReactNode } from 'react';
import { ThemeProvider } from 'styled-components';
import { themeDark } from '../components/themes/DefaultTheme';
import IntelReport from '../components/IntelReport';

const slidePrev = jest.fn();
const slideNext = jest.fn();

jest.mock('swiper/react', () => ({
	Swiper: forwardRef(function MockSwiper(
		{ children }: { children?: ReactNode },
		ref
	) {
		useImperativeHandle(ref, () => ({
			swiper: {
				slidePrev,
				slideNext,
				slides: [],
				activeIndex: 0,
			},
		}));
		return <div>{children}</div>;
	}),
	SwiperSlide: ({ children }: { children?: ReactNode }) => (
		<div>{children}</div>
	),
}));

jest.mock('swiper/modules', () => ({
	A11y: {},
	Navigation: {},
	Keyboard: {},
}));

describe('IntelReport', () => {
	it('wires Previous and Next buttons to slidePrev and slideNext', () => {
		render(
			<ThemeProvider theme={themeDark}>
				<IntelReport sizes='100vw' />
			</ThemeProvider>
		);

		fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
		expect(slidePrev).toHaveBeenCalledTimes(1);
		expect(slideNext).not.toHaveBeenCalled();

		fireEvent.click(screen.getByRole('button', { name: 'Next' }));
		expect(slideNext).toHaveBeenCalledTimes(1);
	});
});
