// usePsychoClient.ts
import { createRef, useEffect, useRef, useCallback, useState } from 'react';
import {
	Client,
	PsychoReaderClient,
} from '../components/comicReader/PsychoClient';
import { IConfig } from '../components/comicReader/IConfig';
import Book from '../components/comicReader/Book';
import Page from '../components/comicReader/Page';
import Swiper from 'swiper';
import { drawCanvas } from '../utils/CanvasHelper';
import debounce from '../utils/debounce';
import { useKeyPress } from './useKeyPress';

const wholePageIndex = -1; // @todo: export this

// @todo: check if it's a valid page
function handleResize(
	canvas: HTMLCanvasElement,
	page: Page,
	panelIndex: number
): void {
	drawCanvas(canvas, page, panelIndex);
}

function shouldAllowSlideNext(
	swiper: Swiper,
	pages: Page[],
	panelIndexRefs: number[]
): boolean {
	const totalSlides = swiper.slides.length;
	if (swiper.realIndex >= 0 && swiper.realIndex < pages.length - 1) {
		return !pages[swiper.realIndex].hasNextPanel(
			panelIndexRefs[swiper.realIndex]
		);
	} else {
		return swiper.realIndex < totalSlides - 1;
	}
}

function shouldAllowSlidePrev(
	swiper: Swiper,
	pages: Page[],
	panelIndexRefs: number[]
): boolean {
	if (swiper.realIndex > 0 && swiper.realIndex < pages.length) {
		return !pages[swiper.realIndex].hasPrevPanel(
			panelIndexRefs[swiper.realIndex]
		);
	} else {
		return swiper.realIndex > 0;
	}
}

function setSwiperSlidePermissions(
	swiper: Swiper,
	book: Book,
	panelIdxRefs: number[]
) {
	swiper.allowSlidePrev = shouldAllowSlidePrev(
		swiper,
		book.getPages(),
		panelIdxRefs
	);
	swiper.allowSlideNext = shouldAllowSlideNext(
		swiper,
		book.getPages(),
		panelIdxRefs
	);
}

function setOnSlideChange(
	slideNumber: number,
	panelIdxRefs: number[],
	onSlideChange:
		| ((slideNumber: number, panelNumber: number) => void)
		| undefined
) {
	const panelNumber =
		typeof panelIdxRefs[slideNumber] !== 'undefined'
			? panelIdxRefs[slideNumber]
			: wholePageIndex;
	onSlideChange?.(slideNumber, panelNumber);
}

export const usePsychoClient = (
	psychoReaderConfig: IConfig,
	debug: boolean,
	onSlideChange:
		| ((slideNumber: number, panelNumber: number) => void)
		| undefined,
	initialSlideNumber?: number,
	initialPanelNumber?: number
) => {
	const [{ psychoClient, canvasRefs }] = useState(() => {
		const psychoClient = Client(psychoReaderConfig);
		const canvasRefs = psychoClient.book.pages.map((page) => {
			const ref = createRef<HTMLCanvasElement>();
			page.ref = ref;
			return ref;
		});
		return { psychoClient, canvasRefs };
	});

	const panelIdxRefs = useRef<Array<number>>([]);
	const swiperRef = useRef<Swiper | null>(null);

	useEffect(() => {
		panelIdxRefs.current = new Array(psychoClient.book.pages.length).fill(
			wholePageIndex
		);
		// Verify the initialPanelNumber is a valid panel on the given initialSlideNumber (page)
		if (
			initialSlideNumber >= 0 &&
			initialSlideNumber < psychoClient.book.pages.length &&
			initialPanelNumber >= 0 &&
			initialPanelNumber <
				psychoClient.book.pages[initialSlideNumber].panels.length
		) {
			panelIdxRefs.current[initialSlideNumber] = initialPanelNumber;
		}
		if (swiperRef.current) {
			setSwiperSlidePermissions(
				swiperRef.current,
				psychoClient.book,
				panelIdxRefs.current
			);
		}
	}, [debug, initialPanelNumber, initialSlideNumber, psychoClient]);

	const getPageInfo = useCallback((book: Book, pageIdx: number) => {
		const currentPage = book.getCurrentPage(pageIdx);
		const currentPageIndex = book.pages.indexOf(currentPage);
		return { currentPage, currentPageIndex };
	}, []);

	useEffect(() => {
		const getActiveIndex = () =>
			swiperRef.current?.activeIndex ?? initialSlideNumber ?? 0;
		const doResize = () => {
			const index = getActiveIndex();
			const canvas = canvasRefs[index]?.current;
			const page = psychoClient.book.pages[index];
			const currentPanel = panelIdxRefs.current[index];

			if (canvas && page && typeof currentPanel === 'number') {
				handleResize(canvas, page, currentPanel);
			}

			if (swiperRef.current) {
				const swiper = swiperRef.current;
				setSwiperSlidePermissions(
					swiper,
					psychoClient.book,
					panelIdxRefs.current
				);
			}
		};

		const debouncedResize = debounce(doResize, 100);
		const resizeObserver =
			typeof ResizeObserver === 'undefined'
				? null
				: new ResizeObserver((entries) => {
						const canvas = canvasRefs[getActiveIndex()]?.current;
						if (!canvas || !entries.some(({ target }) => target === canvas))
							return;
						const rect = canvas.getBoundingClientRect();
						const pixelRatio = window.devicePixelRatio || 1;
						if (
							canvas.width !== Math.floor(rect.width * pixelRatio) ||
							canvas.height !== Math.floor(rect.height * pixelRatio)
						) {
							debouncedResize();
						}
					});
		canvasRefs.forEach((ref) => {
			if (ref.current) resizeObserver?.observe(ref.current);
		});
		const handleResizeEvent = () => {
			debouncedResize();
		};

		const handleFullscreenEvent = () => {
			handleResizeEvent();
		};

		window.addEventListener('resize', handleResizeEvent);
		document.addEventListener('fullscreenchange', handleFullscreenEvent);

		return () => {
			window.removeEventListener('resize', handleResizeEvent);
			document.removeEventListener('fullscreenchange', handleFullscreenEvent);
			resizeObserver?.disconnect();
		};
	}, [psychoClient, canvasRefs, initialSlideNumber, swiperRef]);

	const isValidPage = (book: Book, index: number) => {
		return index >= 0 && index < book.pages.length;
	};

	const handleOnSlideChangeEnd = useCallback(
		(swiper: Swiper, { book }: { book: Book }) => {
			// Check if the panelIndexRefs entry for the current slide index is not undefined
			if (typeof panelIdxRefs.current[swiper.activeIndex] !== 'undefined') {
				setOnSlideChange(
					swiper.activeIndex,
					panelIdxRefs.current,
					onSlideChange
				);
				if (!isValidPage(book, swiper.activeIndex)) return;

				setSwiperSlidePermissions(swiper, book, panelIdxRefs.current);
			}
		},
		[onSlideChange]
	);

	const navigateToPanel = useCallback(
		(swiper: Swiper, { book }: { book: Book }, direction: 'next' | 'prev') => {
			if (!isValidPage(book, swiper.activeIndex)) {
				setOnSlideChange(
					swiper.activeIndex,
					panelIdxRefs.current,
					onSlideChange
				);
				return;
			}

			const { currentPage, currentPageIndex } = getPageInfo(
				book,
				swiper.activeIndex
			);
			let currentPanelIndex = panelIdxRefs.current[currentPageIndex];

			if (
				(direction === 'next' &&
					!swiper.allowSlideNext &&
					currentPage.hasNextPanel(currentPanelIndex)) ||
				(direction === 'prev' &&
					!swiper.allowSlidePrev &&
					currentPanelIndex > wholePageIndex)
			) {
				panelIdxRefs.current[currentPageIndex] =
					direction === 'next'
						? currentPage.goToNextPanel(currentPanelIndex)
						: currentPage.goToPrevPanel(currentPanelIndex);
				currentPanelIndex = panelIdxRefs.current[currentPageIndex];
			}

			setSwiperSlidePermissions(swiper, book, panelIdxRefs.current);
			setOnSlideChange(swiper.activeIndex, panelIdxRefs.current, onSlideChange);
		},
		[getPageInfo, onSlideChange]
	);

	const handleOnNavigationIgnorePanels = useCallback(
		(swiper: Swiper, { book }: { book: Book }, direction: 'next' | 'prev') => {
			if (!isValidPage(book, swiper.activeIndex)) {
				setOnSlideChange(
					swiper.activeIndex,
					panelIdxRefs.current,
					onSlideChange
				);
				return;
			}
			if (
				(direction === 'next' && !swiper.isEnd) ||
				(direction === 'prev' && !swiper.isBeginning)
			) {
				// Retrieve the page that we're navigating away from
				const currentPage = book.getCurrentPage(swiper.realIndex);
				// Reset this page to the first panel
				panelIdxRefs.current[swiper.realIndex] = currentPage.goToWholePagePanel(
					panelIdxRefs.current[swiper.realIndex]
				);
				swiper.allowSlidePrev = direction === 'prev';
				swiper.allowSlideNext = direction === 'next';
				direction === 'next' ? swiper.slideNext() : swiper.slidePrev();
				setSwiperSlidePermissions(swiper, book, panelIdxRefs.current);
			}
			setOnSlideChange(swiper.activeIndex, panelIdxRefs.current, onSlideChange);
		},
		[onSlideChange]
	);

	// ArrowRight handler
	useKeyPress(
		'ArrowRight',
		() => {
			if (!swiperRef.current) {
				return;
			}
			swiperRef.current.slideNext();
			if (!swiperRef.current.allowSlideNext) {
				navigateToPanel(
					swiperRef.current,
					{
						book: psychoClient.book,
					},
					'next'
				);
			}
		},
		() => {}
	);

	// ArrowLeft handler
	useKeyPress(
		'ArrowLeft',
		() => {
			if (!swiperRef.current) {
				return;
			}
			swiperRef.current.slidePrev();
			if (!swiperRef.current.allowSlidePrev) {
				navigateToPanel(
					swiperRef.current,
					{
						book: psychoClient.book,
					},
					'prev'
				);
			}
		},
		() => {}
	);

	// ArrowUp handler
	useKeyPress(
		'ArrowUp',
		() => {
			if (swiperRef.current) {
				handleOnNavigationIgnorePanels(
					swiperRef.current,
					{
						book: psychoClient.book,
					},
					'prev'
				);
			}
		},
		() => {}
	);

	// ArrowDown handler
	useKeyPress(
		'ArrowDown',
		() => {
			if (swiperRef.current) {
				handleOnNavigationIgnorePanels(
					swiperRef.current,
					{
						book: psychoClient.book,
					},
					'next'
				);
			}
		},
		() => {}
	);

	const sliderMoveTriggeredRef = useRef(false);
	const previousSlideRef = useRef(-1);

	const handleOnSliderStart = (swiper: Swiper) => {
		if (!swiper.isBeginning) {
			swiper.allowSlidePrev = true;
		}
		if (!swiper.isEnd) {
			swiper.allowSlideNext = true;
		}
		sliderMoveTriggeredRef.current = true;
		previousSlideRef.current = swiper.activeIndex;
	};

	const handleOnSliderEnd = (swiper: Swiper) => {
		if (
			sliderMoveTriggeredRef.current &&
			swiper.previousIndex !== swiper.activeIndex
		) {
			// This is the previous page we navigated away from for some reason
			const page = psychoClient.book.pages[swiper.activeIndex];
			if (page) {
				panelIdxRefs.current[swiper.activeIndex] = page.goToWholePagePanel(
					panelIdxRefs.current[swiper.activeIndex]
				);
			}
		}
		sliderMoveTriggeredRef.current = false;
		setOnSlideChange(swiper.activeIndex, panelIdxRefs.current, onSlideChange);
	};

	return {
		canvasRefs,
		panelIdxRefs,
		psychoClient,
		swiperRef,
		handleOnSlideChangeEnd,
		navigateToPanel,
		handleOnSliderStart,
		handleOnSliderEnd,
	};
};
