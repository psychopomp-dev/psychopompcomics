import Head from 'next/head';
import { useRouter } from 'next/router';
import { getShareMetadata, siteName } from '../lib/shareMetadata';
import type { IConfig } from './comicReader/IConfig';

interface HeadTagProps {
	readerConfig?: IConfig;
}

const HeadTag = ({ readerConfig }: HeadTagProps) => {
	const { pathname, query } = useRouter();
	const { title, description, image, imageAlt, url } = getShareMetadata(
		pathname,
		query,
		readerConfig
	);
	return (
		<Head>
			<title>{title === siteName ? siteName : `${title} | ${siteName}`}</title>
			<meta name='description' content={description} />
			<meta property='og:title' content={title} />
			<meta property='og:type' content='website' />
			<meta property='og:description' content={description} />
			<meta property='og:image' content={image.src} />
			<meta property='og:image:width' content={String(image.width)} />
			<meta property='og:image:height' content={String(image.height)} />
			<meta property='og:image:alt' content={imageAlt} />
			<meta property='og:url' content={url} />
			<meta property='og:site_name' content={siteName} />
			<meta
				name='twitter:card'
				content={image.width < image.height ? 'summary' : 'summary_large_image'}
			/>
			<meta name='twitter:site' content='@PsychopompComix' />
			<meta name='twitter:title' content={title} />
			<meta name='twitter:description' content={description} />
			<meta name='twitter:image' content={image.src} />
			<meta name='twitter:image:alt' content={imageAlt} />
			<link
				rel='apple-touch-icon'
				sizes='180x180'
				href='/apple-touch-icon.png'
				key='apple-touch-icon'
			/>
			<link
				rel='icon'
				type='image/png'
				sizes='32x32'
				href='/favicon-32x32.png'
				key='favicon32'
			/>
			<link
				rel='icon'
				type='image/png'
				sizes='16x16'
				href='/favicon-16x16.png'
				key='favicon16'
			/>
			<link rel='manifest' href='/site.webmanifest' key='manifest' />
			<link rel='mask-icon' href='/safari-pinned-tab.svg' color='#000000' />
			<meta
				name='msapplication-TileColor'
				content='#000000'
				key='msapplication-TileColor'
			/>
			<meta name='theme-color' content='#000000' key='theme-color' />
		</Head>
	);
};

export default HeadTag;
