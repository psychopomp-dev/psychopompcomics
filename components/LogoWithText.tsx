import Image, { type ImageProps } from 'next/image';
import { useTheme } from 'styled-components';
import logo_light from '../images/final_wtype_inv_cropped@4x.png';
import logo_dark from '../images/final_wtype_transparent_cropped@4x.png';

type LogoWithTextProps = Omit<ImageProps, 'src' | 'alt'> & {
	src?: ImageProps['src'];
	alt?: string;
};

export default function LogoWithText(props: LogoWithTextProps) {
	const theme = useTheme();
	const logo = theme.mode === 'light' ? logo_light : logo_dark;
	const {
		width = 2210,
		height = 2917,
		src = logo,
		alt = 'Psychopomp Comics',
		fill,
		...other
	} = props;

	if (fill) {
		return <Image src={src} alt={alt} fill {...other} />;
	}

	return (
		<Image
			width={width}
			height={height}
			src={src}
			alt={alt}
			style={{ width: '100%', height: 'auto' }}
			{...other}
		/>
	);
}
