import React, { useState } from 'react';
import styled from 'styled-components';
import { useRouter } from 'next/router';
import PsychoReader, {
	FullscreenButton,
	StyledSwiperContainer,
	StyledSwiperElement,
} from './PsychoReader';
import { IConfig } from './IConfig';
import MotionMain from '../styles/MotionMain.styled';

const CustomFullscreenButton = styled(FullscreenButton).attrs({
	'aria-label': 'Toggle fullscreen',
})`
	position: absolute;
	bottom: ${({ theme }) => theme.spaces.md};
	right: ${({ theme }) => theme.spaces.xl};
	z-index: 10;
`;

const customHandleFullscreen = (container: React.RefObject<HTMLDivElement>) => {
	if (
		window.matchMedia('(max-width: 767px)').matches &&
		!container.current?.requestFullscreen
	) {
		container.current?.classList.toggle('fullscreen');
	}
};

const CustomSwiperContainer = styled(StyledSwiperContainer)`
	&.fullscreen,
	&:fullscreen {
		z-index: var(--z-index-fullscreen);
		background: ${({ theme }) => theme.texturedBackground};
		background-size: ${({ theme }) => theme.texturedBackgroundSize};

		@media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
			position: fixed;
			top: 0;
			left: 0;
			bottom: 0;
			right: 0;
			width: 100%;
			height: 100%;
		}

		&::after {
			position: absolute;
			content: '';
			background: linear-gradient(
				rgba(${({ theme }) => Object.values(theme.surface1.rgb).join(',')}, 1),
				rgba(
					${({ theme }) => Object.values(theme.surface1.rgb).join(',')},
					0.75
				)
			);
			top: 0;
			bottom: 0;
			left: 0;
			right: 0;
			z-index: -1;
		}
	}
`;

const CustomStyledSwiper = styled(StyledSwiperElement)`
	.swiper-button-prev,
	.swiper-button-next {
		&::after {
			font-size: var(--swiper-navigation-size);
			color: var(--brand);
			top: 50%;
			position: absolute;
			z-index: 11;

			@media (max-width: ${({ theme }) => theme.breakpoints.md}) {
				top: initial;
				bottom: ${({ theme }) => theme.spaces.xxl};
			}
		}
		top: 0;
		bottom: 0;
		height: 100%;

		&:active {
			background-color: rgba(
				${({ theme }) => Object.values(theme.colorOpposite.rgb).join(',')},
				0.05
			);
			transition: background-color 0.2s ease-in-out;
		}
	}

	.swiper-button-prev::after {
		content: '‹';
	}

	.swiper-button-next::after {
		content: '›';
	}
`;

const PsychoReaderMain = styled(MotionMain)<{ $hasFooter: boolean }>`
	--reader-footer: ${({ $hasFooter }) => ($hasFooter ? '4.4rem' : '0rem')};
	& + footer {
		height: var(--space-xl);
		display: grid;
		place-items: center;
	}
	position: relative;
	flex: 1;
	display: flex;
	flex-direction: column;
	justify-content: center;
	align-items: center;
	height: calc(100dvh - var(--reader-footer) - 12.5rem);

	@media (max-width: ${({ theme }) => theme.breakpoints.md}) {
		height: calc(100dvh - var(--reader-footer) - 15rem);
	}

	@media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
		height: calc(100dvh - var(--reader-footer) - 8rem);
	}
`;

export default function IssueReader({
	psychoReaderConfig,
	path,
	hasFooter = false,
}: {
	psychoReaderConfig: IConfig;
	path: string;
	hasFooter?: boolean;
}) {
	const router = useRouter();
	const [initialQuery] = useState(() => router.query);
	const page = Number(initialQuery.page);
	const panel = Number(initialQuery.panel);
	const initialSlide =
		Number.isInteger(page) && psychoReaderConfig.pages[page] ? page : 0;
	const initialPanel =
		Number.isInteger(panel) &&
		psychoReaderConfig.pages[initialSlide].panels[panel]
			? panel
			: -1;
	const handleSlideChange = (slideNumber: number, panelNumber: number) => {
		const query = new URLSearchParams();
		if (slideNumber) query.set('page', String(slideNumber));
		if (panelNumber >= 0) query.set('panel', String(panelNumber));
		const params = query.toString();
		router.replace(params ? path + '?' + params : path, undefined, {
			shallow: true,
			scroll: false,
		});
	};
	return (
		<>
			<PsychoReaderMain $hasFooter={hasFooter}>
				<PsychoReader
					psychoReaderConfig={psychoReaderConfig}
					CustomSwiperContainer={CustomSwiperContainer}
					CustomSwiperElement={CustomStyledSwiper}
					fullscreen={{
						enable: true,
						ButtonComponent: CustomFullscreenButton,
						handleFullscreen: customHandleFullscreen,
					}}
					onSlideChange={handleSlideChange}
					initialSlide={initialSlide}
					initialPanel={initialPanel}
				/>
			</PsychoReaderMain>
		</>
	);
}
