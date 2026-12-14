import React, { useEffect, useRef, useState } from 'react';
import { usePsychoClient } from '../../hooks/usePsychoClient';
import { Swiper as SwiperElement, SwiperSlide } from 'swiper/react';
import Swiper from 'swiper';
import { Pagination, A11y } from 'swiper/modules';
import Page from './Page';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import { Canvas } from './Canvas';
import { IConfig } from './IConfig';
import styled from 'styled-components';
import FullScreenToggle, { FullscreenButton } from '../FullScreenToggle';
import { loadImageAndCache } from '../../utils/imageCache';

const StyledSwiperContainer = styled.div`
	display: flex;
	flex-wrap: wrap;
	align-items: stretch;
	width: 100%;
	height: 100%;

	.swiperSlide {
		display: flex;
		justify-content: center;
	}
`;

const StyledSwiperElement = styled(SwiperElement)`
	width: 100%;
	height: 100%;

	.swiper-button-prev,
	.swiper-button-next {
		border: 0;
		background: transparent;
	}
`;

interface FullscreenOptions {
	enable?: boolean;
	ButtonComponent?: React.ElementType;
	handleFullscreen?: (containerRef: React.RefObject<any>) => void;
}
interface PsychoReaderProps {
	psychoReaderConfig: IConfig;
	debug?: boolean;
	onNavigationNext?: (swiper: any, psychoClient: any) => void;
	onNavigationPrev?: (swiper: any, psychoClient: any) => void;
	onSlideChangeEnd?: (swiper: any, psychoClient: any) => void;
	onTouchStart?: (swiper: any, psychoClient: any) => void;
	onTouchEnd?: (swiper: any, psychoClient: any) => void;
	onSlideChange?: (slideNumber: number, panelNumber: number) => void;
	CustomSwiperContainer?: React.ElementType;
	CustomSwiperElement?: React.ElementType;
	CustomFullscreenButton?: React.ElementType;
	fullscreen?: boolean | FullscreenOptions;
	initialSlide?: number;
	initialPanel?: number;
}

export const PsychoReader = ({
	psychoReaderConfig,
	debug = false,
	onNavigationNext,
	onNavigationPrev,
	onSlideChangeEnd,
	onTouchStart,
	onTouchEnd,
	onSlideChange,
	CustomSwiperContainer = StyledSwiperContainer,
	CustomSwiperElement = StyledSwiperElement,
	fullscreen = false,
	initialSlide: initialSlideProp = 0,
	initialPanel: initialPanelProp = -1,
	...swiperProps
}: PsychoReaderProps) => {
	const [{ initialSlide, initialPanel }] = useState(() => ({
		initialSlide: psychoReaderConfig.pages[initialSlideProp]
			? initialSlideProp
			: 0,
		initialPanel: initialPanelProp,
	}));
	const {
		canvasRefs,
		panelIdxRefs,
		psychoClient,
		swiperRef,
		handleOnSlideChangeEnd,
		navigateToPanel,
		handleOnSliderStart,
		handleOnSliderEnd,
	} = usePsychoClient(
		psychoReaderConfig,
		debug,
		onSlideChange,
		initialSlide,
		initialPanel
	);

	const pages = psychoClient.book.pages;
	const [activeSlide, setActiveSlide] = useState(initialSlide);
	const [drawnPage, setDrawnPage] = useState<Page>();
	const [preloadedNext, setPreloadedNext] = useState<Page>();
	const preloadTask = useRef(Promise.resolve());

	useEffect(() => {
		if (!drawnPage || pages[activeSlide] !== drawnPage) return;
		let cancelled = false;

		async function preload() {
			for (let step = 1; step < pages.length && !cancelled; step++) {
				if (swiperRef.current && swiperRef.current.activeIndex !== activeSlide)
					return;
				const page = pages[(activeSlide + step) % pages.length];
				const image = await loadImageAndCache(page.imageUrl, 'low').catch(
					() => undefined
				);
				if (step === 1 && image && !cancelled) setPreloadedNext(page);
			}
		}

		preloadTask.current = preloadTask.current.then(preload);
		return () => {
			cancelled = true;
		};
	}, [activeSlide, drawnPage, pages, swiperRef]);

	const isFullScreenRef = useRef(false);
	const swiperContainerRef = useRef(null);

	const handleFullscreen = () => {
		if (!swiperContainerRef.current) return;

		if (isFullScreenRef.current) {
			// Exit fullscreen mode
			document.exitFullscreen?.();
			(document as any).webkitExitFullscreen?.(); // Safari
		} else {
			// Enter fullscreen mode
			swiperContainerRef.current.requestFullscreen?.();
			(swiperContainerRef.current as any).webkitRequestFullscreen?.(); // Safari
		}

		// We're toggling, so just invert the current value
		isFullScreenRef.current = !isFullScreenRef.current;
	};

	let enableFullscreen = false;
	let CustomFullscreenButton: React.ElementType = FullscreenButton;
	let customHandleFullscreen:
		((containerRef: React.RefObject<any>) => void) | null = null;

	if (typeof fullscreen === 'boolean') {
		enableFullscreen = fullscreen;
	} else if (typeof fullscreen === 'object') {
		enableFullscreen = fullscreen.enable || false;
		CustomFullscreenButton = fullscreen.ButtonComponent || FullscreenButton;
		customHandleFullscreen = fullscreen.handleFullscreen || null;
	}

	return (
		<CustomSwiperContainer ref={swiperContainerRef}>
			<CustomSwiperElement
				allowTouchMove={true}
				modules={[Pagination, A11y]}
				pagination={{
					type: 'fraction',
				}}
				onSwiper={(swiper: Swiper) => {
					swiperRef.current = swiper;
					setActiveSlide(swiper.activeIndex);
				}}
				onSlideChangeTransitionEnd={(swiper: Swiper) => {
					debug && console.log(`onSlideChangeTransitionEnd`);
					handleOnSlideChangeEnd(swiper, psychoClient);
					if (onSlideChangeEnd) {
						onSlideChangeEnd(swiper, psychoClient);
					}
				}}
				onTouchStart={(swiper: Swiper) => {
					handleOnSliderStart(swiper);
					if (onTouchStart) {
						onTouchStart(swiper, psychoClient);
					}
				}}
				onTouchEnd={(swiper: Swiper) => {
					handleOnSliderEnd(swiper);
					if (onTouchEnd) {
						onTouchEnd(swiper, psychoClient);
					}
				}}
				{...swiperProps}
				onActiveIndexChange={(swiper: Swiper) =>
					setActiveSlide(swiper.activeIndex)
				}
				slidesPerView={1}
				spaceBetween={0}
				centeredSlides={true}
				initialSlide={initialSlide}
			>
				{!!psychoClient.book &&
					psychoClient.book.pages.map((page: Page, index: number) => {
						debug && console.log(`page.displayImage ${page.displayImage}`);
						return (
							<SwiperSlide key={page.imageUrl}>
								<Canvas
									src={page.displayImage}
									width={page.pageDimensions.width}
									height={page.pageDimensions.height}
									objectPosition='contain'
									page={page}
									canvasRef={canvasRefs[index]}
									active={index === activeSlide}
									preloaded={
										index === activeSlide + 1 && page === preloadedNext
									}
									pageIndex={index}
									panelIndices={panelIdxRefs}
									onDrawn={setDrawnPage}
									initialPanel={index === initialSlide ? initialPanel : -1}
								/>
							</SwiperSlide>
						);
					})}
				<button
					type='button'
					className='swiper-button-prev'
					aria-label='Previous panel'
					onClick={() => {
						const swiper = swiperRef.current;
						if (!swiper) return;
						swiper.slidePrev();
						navigateToPanel(swiper, psychoClient, 'prev');
						onNavigationPrev?.(swiper, psychoClient);
					}}
				/>
				<button
					type='button'
					className='swiper-button-next'
					aria-label='Next panel'
					onClick={() => {
						const swiper = swiperRef.current;
						if (!swiper) return;
						swiper.slideNext();
						navigateToPanel(swiper, psychoClient, 'next');
						onNavigationNext?.(swiper, psychoClient);
					}}
				/>
				{enableFullscreen && (
					<FullScreenToggle
						ButtonComponent={CustomFullscreenButton}
						handleFullscreen={() => {
							handleFullscreen();
							if (customHandleFullscreen) {
								customHandleFullscreen(swiperContainerRef);
							}
						}}
					/>
				)}
			</CustomSwiperElement>
		</CustomSwiperContainer>
	);
};

export default PsychoReader;
export { FullscreenButton, StyledSwiperContainer, StyledSwiperElement };
