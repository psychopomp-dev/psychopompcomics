import Image, { type ImageProps } from 'next/image';
import { useTheme } from 'styled-components';
import fullscreen_exit_light from '../../images/icons/full-screen-exit-icon-dark.svg';
import fullscreen_exit_dark from '../../images/icons/full-screen-exit-icon-dark.svg';

type FullscreenIconProps = Omit<ImageProps, 'src' | 'alt'> & {
	alt?: string;
};

export function FullscreenExitIcon({
	alt = 'Fullscreen Exit Icon',
	width = 24,
	height = 24,
	...props
}: FullscreenIconProps) {
	const theme = useTheme();
	const logo =
		theme.mode === 'light' ? fullscreen_exit_light : fullscreen_exit_dark;
	return (
		<Image src={logo} alt={alt} width={width} height={height} {...props} />
	);
}
