import { ThemeProvider } from 'styled-components';
import { themeDark, themeLight } from '../components/themes/DefaultTheme';
import { GlobalStyle } from '../components/styles/GlobalStyles.styled';
import HeadTag from '../components/HeadTag';
import { useEffect, useState } from 'react';
import Script from 'next/script';
import { GTM_ID, pageview } from '../lib/gtm';
import { MenuProvider } from '../state/useMenuContext';
import { MotionNavbar } from '../components/Navbar';
import {
	MotionConfig,
	AnimatePresence,
	LazyMotion,
	domAnimation,
} from 'framer-motion';
import './_app.css';
import type { AppProps } from 'next/app';
import { useRouter } from 'next/router';
import type { IConfig } from '../components/comicReader/IConfig';

interface AppPageProps {
	config?: IConfig;
	psychoReaderConfig?: IConfig;
}

function handleExitComplete() {
	if (typeof window !== 'undefined') {
		window.scrollTo({
			top: 0,
			left: 0,
			behavior: 'instant',
		});
	}
}

export default function App({
	Component,
	pageProps,
}: Pick<AppProps<AppPageProps>, 'Component' | 'pageProps'>) {
	const router = useRouter();
	const [theme, setTheme] = useState('dark');
	const url = `${
		process.env.NODE_ENV == 'production'
			? 'https://psychopompcomics.com'
			: 'localhost'
	}${router.route}`;
	useEffect(() => {
		if (!GTM_ID) return;
		router.events.on('routeChangeComplete', pageview);
		return () => {
			router.events.off('routeChangeComplete', pageview);
		};
	}, [router.events]);
	return (
		<>
			<HeadTag readerConfig={pageProps.config ?? pageProps.psychoReaderConfig} />
			{GTM_ID ? (
				<Script
					id='google-tag-manager'
					strategy='afterInteractive'
					dangerouslySetInnerHTML={{
						__html: `
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer', '${GTM_ID}');
          `,
					}}
				/>
			) : null}
			<ThemeProvider theme={theme == 'light' ? themeLight : themeDark}>
				<GlobalStyle />
				<LazyMotion strict features={domAnimation}>
					<MotionConfig reducedMotion='user'>
						<MenuProvider>
							<MotionNavbar />
						</MenuProvider>
						<AnimatePresence
							mode='wait'
							onExitComplete={handleExitComplete}
						>
							<Component {...pageProps} canonical={url} key={router.route} />
						</AnimatePresence>
					</MotionConfig>
				</LazyMotion>
			</ThemeProvider>
		</>
	);
}
