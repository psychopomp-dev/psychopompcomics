import { useState, useEffect } from 'react';
import { useTheme } from 'styled-components';

export const useMedia = (): { isMobile: boolean } => {
	const theme = useTheme();
	const [isMobile, setMobile] = useState(false);

	useEffect(() => {
		const smBreakpoint = parseInt(theme.breakpoints.sm.replace('px', ''), 10);
		const updateIsMobile = () => {
			setMobile(window.innerWidth <= smBreakpoint);
		};

		window.addEventListener('resize', updateIsMobile);
		updateIsMobile();

		return () => {
			window.removeEventListener('resize', updateIsMobile);
		};
	}, [theme.breakpoints.sm]);

	return { isMobile };
};
