import 'styled-components';
import '@testing-library/jest-dom';
import type { AppTheme } from './components/themes/DefaultTheme';

declare module 'styled-components' {
	export interface DefaultTheme extends AppTheme {}
}

declare global {
	interface Document {
		webkitFullscreenElement?: Element | null;
		webkitExitFullscreen?: () => Promise<void> | void;
	}

	interface HTMLElement {
		webkitRequestFullscreen?: () => Promise<void> | void;
	}

	interface Window {
		dataLayer?: Array<Record<string, unknown>>;
	}
}
