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
	dial.getBoundingClientRect = () => ({
		left: 0,
		top: 0,
		width: 100,
		height: 100,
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
