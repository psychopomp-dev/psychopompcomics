import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { themeDark } from '../components/themes/DefaultTheme';
import IssueReader from '../components/comicReader/IssueReader';
import minimalConfig from './fixtures/minimal-reader-config.json';

const mockRouter = { query: {}, replace: jest.fn() };

jest.mock('next/router', () => ({ useRouter: () => mockRouter }));
jest.mock('../components/comicReader/PsychoReader', () => {
	const React = require('react');
	const Container = React.forwardRef(({ children }, ref) => (
		<div ref={ref}>{children}</div>
	));
	Container.displayName = 'Container';
	const MockReader = ({ initialSlide, initialPanel, onSlideChange }) => (
		<button
			data-testid='reader'
			data-page={initialSlide}
			data-panel={initialPanel}
			onClick={() => onSlideChange(0, 0)}
		>
			Next panel
		</button>
	);
	return {
		__esModule: true,
		default: MockReader,
		FullscreenButton: () => null,
		StyledSwiperContainer: Container,
		StyledSwiperElement: Container,
	};
});

const renderReader = () =>
	render(
		<ThemeProvider theme={themeDark}>
			<IssueReader psychoReaderConfig={minimalConfig} path='/comic' />
		</ThemeProvider>
	);

beforeEach(() => {
	mockRouter.query = {};
	mockRouter.replace.mockReset();
});

it('keeps the initial page view when navigation updates the URL', () => {
	const view = renderReader();
	expect(screen.getByTestId('reader')).toHaveAttribute('data-panel', '-1');
	fireEvent.click(screen.getByText('Next panel'));
	expect(mockRouter.replace).toHaveBeenCalledWith('/comic?panel=0', undefined, {
		shallow: true,
		scroll: false,
	});
	mockRouter.query = { panel: '0' };
	view.rerender(
		<ThemeProvider theme={themeDark}>
			<IssueReader psychoReaderConfig={minimalConfig} path='/comic' />
		</ThemeProvider>
	);
	expect(screen.getByTestId('reader')).toHaveAttribute('data-panel', '-1');
});

it('opens a panel from a direct link', () => {
	mockRouter.query = { page: '0', panel: '0' };
	renderReader();
	expect(screen.getByTestId('reader')).toHaveAttribute('data-page', '0');
	expect(screen.getByTestId('reader')).toHaveAttribute('data-panel', '0');
});
