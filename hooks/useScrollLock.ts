import { useEffect } from 'react';

export const useScrollLock = (menuOpen: boolean): void => {
	useEffect(() => {
		const original = window.getComputedStyle(document.body).overflow;

		if (menuOpen) {
			document.body.style.overflow = 'hidden';
		}

		return () => {
			document.body.style.overflow = original;
		};
	}, [menuOpen]);
};
