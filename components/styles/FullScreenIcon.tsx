import Image, { type ImageProps } from 'next/image';
import { useTheme } from 'styled-components';
import fullscreen_light from '../../images/icons/full-screen-icon-dark.svg';
import fullscreen_dark from '../../images/icons/full-screen-icon-dark.svg';

type FullscreenIconProps = Omit<ImageProps, 'src' | 'alt'> & {
	alt?: string;
};

export function FullscreenIcon({
	alt = 'Fullscreen Icon',
	width = 24,
	height = 24,
	...props
}: FullscreenIconProps) {
	const theme = useTheme();
	const logo = theme.mode === 'light' ? fullscreen_light : fullscreen_dark;
	return (
		<Image src={logo} alt={alt} width={width} height={height} {...props} />
	);
}
