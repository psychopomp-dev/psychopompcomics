import { useState, useCallback, type Dispatch, type SetStateAction } from 'react';

export interface UseToggleResult {
	isToggled: boolean;
	setToggle: Dispatch<SetStateAction<boolean>>;
	toggle: () => void;
}

export const useToggle = (initialState: boolean): UseToggleResult => {
	const [isToggled, setToggle] = useState(initialState);
	const toggle = useCallback(
		() => setToggle((prevState) => !prevState),
		[]
	);
	return { isToggled, setToggle, toggle };
};
