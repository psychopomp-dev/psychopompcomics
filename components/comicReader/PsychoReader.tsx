import React, { useCallback, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { IConfig } from './IConfig';
import { Client } from './PsychoClient';
import {
	drawCanvas,
	zoomPan,
	getDrawImagePropsFromPage,
	panelAtPoint,
} from '../../utils/CanvasHelper';
import { loadImageAndCache } from '../../utils/imageCache';
import MotionLogo from '../styles/MotionLogo.styled';
import { FullscreenIcon } from '../styles/FullScreenIcon';
import { FullscreenExitIcon } from '../styles/FullScreenExitIcon';

const Reader = styled.section<{ $fallback: boolean }>`
	position: relative;
	width: 100%;
	height: 100%;
	min-height: 0;
	display: flex;
	flex-direction: column;
	background: ${({ theme }) => theme.texturedBackground};
	background-size: ${({ theme }) => theme.texturedBackgroundSize};
	color: #fff;
	${({ $fallback }) =>
		$fallback &&
		'position: fixed; inset: 0; z-index: var(--z-index-fullscreen); width: 100%; height: 100dvh;'}
	&:fullscreen {
		width: 100%;
		height: 100%;
	}
`;
const Art = styled.div`
	position: relative;
	flex: 1;
	min-height: 0;
	touch-action: pan-y;
	canvas {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
`;
const EdgeButton = styled.button<{ $side: 'left' | 'right' }>`
	position: absolute;
	top: 0;
	bottom: 0;
	${({ $side }) => $side}: 0;
	width: clamp(44px, 12%, 88px);
	border: 0;
	padding: 0;
	background: transparent;
	cursor: pointer;
	&:focus-visible {
		outline: 3px solid var(--brand);
		outline-offset: -3px;
	}
`;
const Overlay = styled.div`
	position: absolute;
	inset: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	background: var(--surface1);
	text-align: center;
	padding: 1rem;
	svg {
		width: 35%;
		max-width: 12rem;
	}
`;
const ShowControls = styled.button`
	position: absolute;
	top: 0;
	left: 50%;
	transform: translateX(-50%);
	z-index: 2;
	opacity: 0;
	min-height: 44px;
	border: 1px solid var(--brand);
	border-radius: 4px;
	padding: 0.5rem;
	background: var(--surface1);
	color: #fff;
	cursor: pointer;
	&:focus {
		opacity: 1;
		outline: 3px solid var(--brand);
	}
`;
const Controls = styled.div<{ $bottom: number }>`
	position: absolute;
	left: 50%;
	bottom: ${({ $bottom }) => $bottom}px;
	transform: translateX(-50%);
	z-index: 2;
	width: max-content;
	max-width: calc(100% - 16px);
	border-radius: 6px;
	background: rgba(0, 0, 0, 0.82);
	font-size: 14px;
	button {
		border: 0;
		border-radius: 4px;
		background: transparent;
		color: inherit;
		cursor: pointer;
		font: inherit;
		&:hover:not(:disabled) {
			color: var(--brand);
		}
		&:disabled {
			opacity: 0.35;
			cursor: default;
		}
	}
	button:focus-visible,
	a:focus-visible {
		outline: 2px solid var(--brand);
		outline-offset: 2px;
	}
`;
const Toolbar = styled.div`
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 2px;
	button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		flex: 0 0 44px;
		padding: 0;
	}
`;
const Chevron = styled.span<{ $direction: 'left' | 'right' | 'down' }>`
	display: inline-block;
	width: 9px;
	height: 9px;
	border-right: 2px solid currentColor;
	border-bottom: 2px solid currentColor;
	transform: rotate(
		${({ $direction }) => ({ left: '135deg', right: '-45deg', down: '45deg' })[$direction]}
	);
`;
const PagePicker = styled.label`
	position: relative;
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 0 10px;
	min-height: 44px;
	border-radius: 4px;
	font-variant-numeric: tabular-nums;
	&:hover {
		color: var(--brand);
	}
	&:focus-within {
		outline: 2px solid var(--brand);
		outline-offset: 2px;
	}
	select {
		position: absolute;
		inset: 0;
		width: 100%;
		opacity: 0;
		cursor: pointer;
		font-size: 16px;
	}
	small {
		display: block;
		font-size: 0.85em;
		text-align: center;
	}
`;
const MoreIcon = styled.span`
	width: 3px;
	height: 3px;
	border-radius: 50%;
	background: currentColor;
	box-shadow:
		-5px 0 currentColor,
		5px 0 currentColor;
`;
const Options = styled.div`
	position: absolute;
	right: 0;
	bottom: calc(100% + 8px);
	z-index: 3;
	display: grid;
	gap: 4px;
	width: 248px;
	max-width: calc(100vw - 16px);
	padding: 8px;
	border: 1px solid var(--brand);
	border-radius: 6px;
	background: var(--surface1);
	button {
		min-height: 44px;
		padding: 6px 12px;
		text-align: left;
	}
	button[aria-pressed='true'] {
		background: var(--brand);
		color: var(--text-on-brand);
	}
	p {
		margin: 4px 12px;
		font-size: 13px;
	}
`;
const EndLink = styled.a`
	display: grid;
	place-items: center;
	min-height: 44px;
	padding-inline: 4px;
	color: var(--brand);
	font: inherit;
	white-space: nowrap;
`;

type Position = { pageIndex: number; panelIndex: number };
type Mode = 'page' | 'guided';
type LoadState = 'loading' | 'ready' | 'error';

export default function PsychoReader({
	psychoReaderConfig,
	initialSlide = 0,
	initialPanel = -1,
	onSlideChange,
	nextIssue,
}: {
	psychoReaderConfig: IConfig;
	initialSlide?: number;
	initialPanel?: number;
	onSlideChange?: (page: number, panel: number) => void;
	nextIssue?: string;
}) {
	const [pages] = useState(() => Client(psychoReaderConfig).book.pages);
	const [position, setPosition] = useState<Position>(() => ({
		pageIndex: initialSlide,
		panelIndex: initialPanel,
	}));
	const [mode, setMode] = useState<Mode>(initialPanel >= 0 ? 'guided' : 'page');
	const [loadState, setLoadState] = useState<LoadState>('loading');
	const [retry, setRetry] = useState(0);
	const [firstDrawn, setFirstDrawn] = useState(false);
	const [showProgress, setShowProgress] = useState(false);
	const [fullscreen, setFullscreen] = useState(false);
	const [controlsVisible, setControlsVisible] = useState(true);
	const [optionsOpen, setOptionsOpen] = useState(false);
	const [controlsFocused, setControlsFocused] = useState(false);
	const [activity, setActivity] = useState(0);
	const [controlsBottom, setControlsBottom] = useState(0);
	const optionsButton = useRef<HTMLButtonElement>(null);
	const showControlsButton = useRef<HTMLButtonElement>(null);
	const moveControlsFocus = useRef(false);
	const suppressClick = useRef(false);
	const [fallback, setFallback] = useState(false);
	const readerRef = useRef<HTMLElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const touchRef = useRef<{ x: number; y: number } | null>(null);
	const drawn = useRef<Position | null>(null);
	const [drawnPage, setDrawnPage] = useState<number | null>(null);
	const preloadTask = useRef(Promise.resolve());
	const { pageIndex, panelIndex } = position;
	const page = pages[pageIndex];
	const hasPanels = pages.some((item) => item.panels.length > 0);
	const atStart = pageIndex === 0 && (mode === 'page' || panelIndex <= 0);
	const atEnd =
		pageIndex === pages.length - 1 &&
		(mode === 'page' || panelIndex >= page.panels.length - 1);
	const pageStatus = `Page ${pageIndex + 1} of ${pages.length}`;
	const panelStatus =
		panelIndex >= 0 ? `Panel ${panelIndex + 1} of ${page.panels.length}` : '';
	const status = panelStatus ? `${pageStatus}, ${panelStatus}` : pageStatus;
	const inFullscreen = fullscreen || fallback;
	const fullscreenLabel = inFullscreen ? 'Exit fullscreen' : 'Enter fullscreen';

	const update = useCallback(
		(next: Position) => {
			setPosition(next);
			onSlideChange?.(next.pageIndex, next.panelIndex);
		},
		[onSlideChange]
	);
	const navigate = useCallback(
		(direction: -1 | 1, navigationMode = mode) => {
			let next: Position;
			if (
				navigationMode === 'guided' &&
				direction === 1 &&
				panelIndex < page.panels.length - 1
			) {
				next = { pageIndex, panelIndex: panelIndex + 1 };
			} else if (
				navigationMode === 'guided' &&
				direction === -1 &&
				panelIndex > 0
			) {
				next = { pageIndex, panelIndex: panelIndex - 1 };
			} else {
				const index = pageIndex + direction;
				if (index < 0 || index >= pages.length) return;
				const count = pages[index].panels.length;
				next = {
					pageIndex: index,
					panelIndex:
						navigationMode === 'guided' && count
							? direction === 1
								? 0
								: count - 1
							: -1,
				};
			}
			setMode(navigationMode);
			update(next);
		},
		[mode, page, pageIndex, pages, panelIndex, update]
	);

	useEffect(() => {
		const keydown = (event: KeyboardEvent) => {
			const target = event.target as HTMLElement;
			if (
				target &&
				(target.isContentEditable ||
					/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
			)
				return;
			if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
				return;
			if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
				event.preventDefault();
				navigate(
					event.key === 'ArrowRight' ? 1 : -1,
					hasPanels ? 'guided' : 'page'
				);
			}
			if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
				event.preventDefault();
				navigate(event.key === 'ArrowDown' ? 1 : -1, 'page');
			}
			if (event.key === 'Escape' && optionsOpen) {
				setOptionsOpen(false);
				optionsButton.current?.focus();
			} else if (event.key === 'Escape' && !fullscreen) {
				if (fallback) setFallback(false);
				if (!controlsVisible) moveControlsFocus.current = true;
				setControlsVisible(true);
			}
		};
		window.addEventListener('keydown', keydown);
		return () => window.removeEventListener('keydown', keydown);
	}, [navigate, fallback, fullscreen, hasPanels, optionsOpen, controlsVisible]);

	useEffect(() => {
		if (!firstDrawn || !controlsVisible || optionsOpen || controlsFocused)
			return;
		const timer = window.setTimeout(() => setControlsVisible(false), 3000);
		return () => window.clearTimeout(timer);
	}, [firstDrawn, controlsVisible, optionsOpen, controlsFocused, activity]);

	useEffect(() => {
		if (!moveControlsFocus.current) return;
		moveControlsFocus.current = false;
		(controlsVisible ? optionsButton : showControlsButton).current?.focus();
	}, [controlsVisible]);

	useEffect(() => {
		const sync = () => {
			const active =
				document.fullscreenElement === readerRef.current ||
				document.webkitFullscreenElement === readerRef.current;
			setFullscreen(active);
			setControlsVisible(!active);
			setOptionsOpen(false);
		};
		document.addEventListener('fullscreenchange', sync);
		document.addEventListener('webkitfullscreenchange', sync);
		return () => {
			document.removeEventListener('fullscreenchange', sync);
			document.removeEventListener('webkitfullscreenchange', sync);
		};
	}, []);
	const toggleFullscreen = async () => {
		const element = readerRef.current;
		if (fallback) {
			setFallback(false);
			setControlsVisible(true);
			return;
		}
		try {
			if (fullscreen) {
				if (document.exitFullscreen) await document.exitFullscreen();
				else await document.webkitExitFullscreen?.();
			} else if (element?.requestFullscreen) await element.requestFullscreen();
			else if (element?.webkitRequestFullscreen)
				await element.webkitRequestFullscreen();
			else {
				setFallback(true);
				setControlsVisible(false);
				setOptionsOpen(false);
			}
		} catch {
			if (!fullscreen) {
				setFallback(true);
				setControlsVisible(false);
				setOptionsOpen(false);
			}
		}
	};

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		let cancelled = false;
		setLoadState('loading');
		setShowProgress(false);
		const timer = window.setTimeout(() => setShowProgress(true), 500);
		const draw = async () => {
			try {
				const previous = drawn.current;
				const reduced = window.matchMedia?.(
					'(prefers-reduced-motion: reduce)'
				).matches;
				if (
					previous &&
					previous.pageIndex === pageIndex &&
					previous.panelIndex !== panelIndex &&
					!reduced
				) {
					await zoomPan(
						canvas,
						page,
						getDrawImagePropsFromPage(page, canvas, previous.panelIndex),
						getDrawImagePropsFromPage(page, canvas, panelIndex),
						panelIndex
					);
				} else await drawCanvas(canvas, page, panelIndex);
				if (!cancelled) {
					drawn.current = { pageIndex, panelIndex };
					setDrawnPage(pageIndex);
					setLoadState('ready');
					setFirstDrawn(true);
				}
			} catch {
				if (!cancelled) {
					drawn.current = null;
					setLoadState('error');
				}
			}
		};
		void draw();
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [page, pageIndex, panelIndex, retry]);
	useEffect(() => {
		const canvas = canvasRef.current;
		if (
			!canvas ||
			loadState !== 'ready' ||
			drawnPage !== pageIndex ||
			drawn.current?.panelIndex !== panelIndex
		)
			return;
		let cancelled = false;
		let timer: ReturnType<typeof setTimeout>;
		const positionToolbar = () => {
			if (!canvas.height) return;
			const { offsetY, scaledHeight } = getDrawImagePropsFromPage(
				page,
				canvas,
				panelIndex
			);
			const bottom = canvas.height - offsetY - scaledHeight;
			setControlsBottom(
				Math.max(0, (bottom * canvas.clientHeight) / canvas.height)
			);
		};
		const resize = () => {
			const rect = canvas.getBoundingClientRect();
			const ratio = window.devicePixelRatio || 1;
			if (
				canvas.width === Math.floor(rect.width * ratio) &&
				canvas.height === Math.floor(rect.height * ratio)
			) {
				positionToolbar();
				return;
			}
			clearTimeout(timer);
			timer = setTimeout(async () => {
				try {
					await drawCanvas(canvas, page, panelIndex);
					if (!cancelled) positionToolbar();
				} catch {
					if (!cancelled) setLoadState('error');
				}
			}, 100);
		};
		const observer =
			typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
		resize();
		observer?.observe(canvas);
		window.addEventListener('resize', resize);
		return () => {
			cancelled = true;
			clearTimeout(timer);
			observer?.disconnect();
			window.removeEventListener('resize', resize);
		};
	}, [page, pageIndex, panelIndex, fullscreen, fallback, loadState, drawnPage]);
	useEffect(() => {
		if (loadState !== 'ready' || drawnPage !== pageIndex) return;
		let cancelled = false;
		const preload = async () => {
			for (let step = 1; step < pages.length && !cancelled; step++) {
				await loadImageAndCache(
					pages[(pageIndex + step) % pages.length].imageUrl,
					'low'
				).catch(() => undefined);
			}
		};
		preloadTask.current = preloadTask.current.then(preload);
		return () => {
			cancelled = true;
		};
	}, [loadState, drawnPage, pageIndex, pages]);

	return (
		<Reader ref={readerRef} $fallback={fallback} aria-label='Comic reader'>
			<Art
				onClick={(event) => {
					if (suppressClick.current) {
						suppressClick.current = false;
						return;
					}
					const canvas = canvasRef.current;
					if (
						canvas &&
						event.target === canvas &&
						drawn.current?.pageIndex === pageIndex
					) {
						const hit = panelAtPoint(
							canvas,
							page,
							event.clientX,
							event.clientY,
							panelIndex
						);
						if (hit >= 0) {
							const nextPanel = panelIndex < 0 ? hit : -1;
							setMode(nextPanel < 0 ? 'page' : 'guided');
							update({ pageIndex, panelIndex: nextPanel });
							return;
						}
					}
					if (inFullscreen) {
						void toggleFullscreen();
						return;
					}
					setControlsVisible((visible) => !visible);
					setControlsFocused(false);
					setOptionsOpen(false);
				}}
				onTouchStart={(event) => {
					const touch = event.touches[0];
					touchRef.current = { x: touch.clientX, y: touch.clientY };
				}}
				onTouchEnd={(event) => {
					const start = touchRef.current;
					const touch = event.changedTouches[0];
					touchRef.current = null;
					if (!start || !touch) return;
					const dx = touch.clientX - start.x;
					const dy = touch.clientY - start.y;
					suppressClick.current = Math.abs(dx) > 10 || Math.abs(dy) > 10;
					if (!suppressClick.current) return;
					window.setTimeout(() => {
						suppressClick.current = false;
					}, 500);
					if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
						navigate(dx < 0 ? 1 : -1);
					}
				}}
			>
				<canvas ref={canvasRef} role='img' aria-label={status} />
				{([-1, 1] as const).map((direction) => (
					<EdgeButton
						key={direction}
						type='button'
						$side={direction === -1 ? 'left' : 'right'}
						aria-label={`${direction === -1 ? 'Previous' : 'Next'} ${hasPanels ? 'panel' : 'page'} from ${direction === -1 ? 'left' : 'right'} edge`}
						onClick={(event) => {
							event.stopPropagation();
							if (suppressClick.current) {
								suppressClick.current = false;
								return;
							}
							navigate(direction, hasPanels ? 'guided' : 'page');
						}}
					/>
				))}
				{(!controlsVisible || inFullscreen) && (
					<ShowControls
						ref={showControlsButton}
						type='button'
						onClick={(event) => {
							event.stopPropagation();
							if (suppressClick.current) {
								suppressClick.current = false;
								return;
							}
							if (inFullscreen) {
								void toggleFullscreen();
								return;
							}
							moveControlsFocus.current = event.detail === 0;
							setControlsVisible(true);
						}}
					>
						{inFullscreen ? 'Exit fullscreen' : 'Show controls'}
					</ShowControls>
				)}
				{loadState === 'loading' && (!firstDrawn || showProgress) && (
					<Overlay role='status' aria-label='Loading page'>
						{!firstDrawn ? <MotionLogo loop /> : 'Loading page…'}
					</Overlay>
				)}
				{loadState === 'error' && (
					<Overlay>
						<div>
							<p role='alert'>Could not load this page.</p>
							<button
								type='button'
								onClick={() => setRetry((value) => value + 1)}
							>
								Retry page
							</button>
						</div>
					</Overlay>
				)}
			</Art>
			{controlsVisible && !fullscreen && !fallback && (
				<Controls
					$bottom={
						page.panels[panelIndex]?.fallbackImageUrl ? 0 : controlsBottom
					}
					role='group'
					aria-label='Reading controls'
					onPointerMove={() => setActivity((value) => value + 1)}
					onPointerDown={() => setActivity((value) => value + 1)}
					onFocus={(event) =>
						setControlsFocused(event.target.matches(':focus-visible'))
					}
					onBlur={(event) => {
						if (!event.currentTarget.contains(event.relatedTarget))
							setControlsFocused(false);
					}}
				>
					<Toolbar>
						<button
							type='button'
							aria-label={mode === 'page' ? 'Previous page' : 'Previous panel'}
							title={mode === 'page' ? 'Previous page' : 'Previous panel'}
							disabled={atStart}
							onClick={() => navigate(-1)}
						>
							<Chevron $direction='left' aria-hidden='true' />
						</button>
						<PagePicker>
							<span aria-live='polite' aria-atomic='true'>
								{pageStatus}
								{panelStatus && <small>{panelStatus}</small>}
							</span>
							<Chevron $direction='down' aria-hidden='true' />
							<select
								aria-label='Jump to page'
								value={pageIndex}
								onChange={(event) => {
									const index = Number(event.target.value);
									update({
										pageIndex: index,
										panelIndex:
											mode === 'guided' && pages[index].panels.length ? 0 : -1,
									});
								}}
							>
								{pages.map((_, index) => (
									<option key={index} value={index}>
										{index + 1}
									</option>
								))}
							</select>
						</PagePicker>
						{atEnd ? (
							<EndLink
								href={nextIssue || '/comics'}
								aria-label={nextIssue ? 'Next issue' : 'Back to comics'}
							>
								{nextIssue ? 'Next issue' : 'Comics'}
							</EndLink>
						) : (
							<button
								type='button'
								aria-label={mode === 'page' ? 'Next page' : 'Next panel'}
								title={mode === 'page' ? 'Next page' : 'Next panel'}
								onClick={() => navigate(1)}
							>
								<Chevron $direction='right' aria-hidden='true' />
							</button>
						)}
						<button
							type='button'
							aria-label={fullscreenLabel}
							title={fullscreenLabel}
							onClick={toggleFullscreen}
						>
							{fullscreen || fallback ? (
								<FullscreenExitIcon alt='' />
							) : (
								<FullscreenIcon alt='' />
							)}
						</button>
						<button
							type='button'
							ref={optionsButton}
							aria-label='Reading options'
							title='Reading options'
							aria-expanded={optionsOpen}
							onClick={() => setOptionsOpen(!optionsOpen)}
						>
							<MoreIcon aria-hidden='true' />
						</button>
					</Toolbar>
					{optionsOpen && (
						<Options role='group' aria-label='Reading options'>
							{hasPanels && (
								<>
									<button
										type='button'
										aria-pressed={mode === 'page'}
										onClick={() => {
											setMode('page');
											update({ pageIndex, panelIndex: -1 });
											setOptionsOpen(false);
											optionsButton.current?.focus();
										}}
									>
										Page view
									</button>
									<button
										type='button'
										aria-pressed={mode === 'guided'}
										onClick={() => {
											setMode('guided');
											const nextPanel =
												mode === 'guided'
													? panelIndex
													: page.panels.length
														? 0
														: -1;
											update({ pageIndex, panelIndex: nextPanel });
											setOptionsOpen(false);
											optionsButton.current?.focus();
										}}
									>
										Guided view
									</button>
								</>
							)}
							<button
								type='button'
								onClick={(event) => {
									moveControlsFocus.current = event.detail === 0;
									setControlsVisible(false);
									setOptionsOpen(false);
								}}
							>
								Hide controls
							</button>
							<p>
								Tap a panel to zoom in or out. Tap either edge to turn. Tap the
								top center for controls or to exit fullscreen.
							</p>
							<p>
								{hasPanels
									? 'Left and right arrows step through panels. Up and down arrows turn pages.'
									: 'Use the arrow keys to turn pages.'}
							</p>
						</Options>
					)}
				</Controls>
			)}
		</Reader>
	);
}
