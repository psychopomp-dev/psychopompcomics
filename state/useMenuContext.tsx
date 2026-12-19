import React, {
	createContext,
	useCallback,
	useContext,
	type ReactNode,
} from 'react';
import { useToggle } from '../hooks/useToggle';

export interface MenuContextValue {
	isMenuOpen: boolean;
	toggleMenu: () => void;
	closeMenu: () => void;
}

const initialState: MenuContextValue = {
	isMenuOpen: false,
	toggleMenu: () => {},
	closeMenu: () => {},
};

export const MenuContext = createContext<MenuContextValue>(initialState);

export const MenuProvider = ({ children }: { children: ReactNode }) => {
	const { isToggled, setToggle, toggle } = useToggle(false);
	const closeMenu = useCallback(() => setToggle(false), [setToggle]);
	return (
		<MenuContext.Provider
			value={{
				isMenuOpen: isToggled,
				toggleMenu: toggle,
				closeMenu,
			}}
		>
			{children}
		</MenuContext.Provider>
	);
};

export const useMenuContext = (): MenuContextValue => {
	return useContext(MenuContext);
};
