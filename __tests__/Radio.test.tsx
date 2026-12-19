import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { themeDark } from '../components/themes/DefaultTheme';
import Radio from '../components/Radio';

test('dragging the dial updates the frequency and stops on release', () => {
	const pause = jest
		.spyOn(HTMLMediaElement.prototype, 'pause')
		.mockImplementation(() => {});
	const { container } = render(
		<ThemeProvider theme={themeDark}>
			<Radio />
		</ThemeProvider>
	);
	const dial = container.querySelector('#radio__dial');
	if (!(dial instanceof HTMLElement)) {
		throw new Error('Expected #radio__dial element');
	}
	dial.getBoundingClientRect = () => ({
		x: 0,
		y: 0,
		left: 0,
		top: 0,
		right: 100,
		bottom: 100,
		width: 100,
		height: 100,
		toJSON: () => ({}),
	});
	fireEvent.mouseDown(dial, { clientX: 100, clientY: 50 });
	fireEvent.mouseMove(dial, { clientX: 50, clientY: 100 });
	expect(dial).toHaveStyle({ transform: 'rotate(90deg)' });
	expect(screen.getByRole('slider')).toHaveValue('1190');
	fireEvent.mouseUp(dial);
	fireEvent.mouseMove(dial, { clientX: 0, clientY: 50 });
	expect(dial).toHaveStyle({ transform: 'rotate(90deg)' });
	pause.mockRestore();
});

test('renders caption tracks without the default attribute', () => {
	const { container } = render(
		<ThemeProvider theme={themeDark}>
			<Radio />
		</ThemeProvider>
	);
	const tracks = Array.from(container.querySelectorAll('track'));
	expect(tracks).toHaveLength(3);
	for (const track of tracks) {
		expect(track).toHaveAttribute('kind', 'captions');
		expect(track).not.toHaveAttribute('default');
	}
});
