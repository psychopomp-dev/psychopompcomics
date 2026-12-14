import React, { MouseEvent, PropsWithRef, useEffect, useState } from 'react';
import Page from './Page';
import { drawCanvas } from '../../utils/CanvasHelper';
import styled from 'styled-components';
import MotionLogo from '../styles/MotionLogo.styled';

const CanvasContainer = styled.div`
	position: relative;
	width: 100%;
	height: 100%;
`;

const StyledCanvas = styled.canvas`
	width: 100%;
	height: 100%;
	object-fit: contain;
`;

const LoadingOverlay = styled.div<{ $visible: boolean }>`
	position: absolute;
	inset: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	background: var(--surface1);
	pointer-events: none;
	opacity: ${({ $visible }) => ($visible ? 1 : 0)};
	transition: opacity 0.3s ease;
	z-index: 1;

	svg {
		width: 35%;
		max-width: 12rem;
	}
`;

interface BaseImageProps {
	width: number;
	height: number;
	src: string;
	alt?: string;
	layout?: 'fixed' | 'fill' | 'intrinsic' | 'responsive' | undefined;
	objectPosition: string;
	page: Page;
	canvasRef: React.RefObject<HTMLCanvasElement>;
	initialPanel?: number;
	active?: boolean;
	preloaded?: boolean;
	pageIndex?: number;
	panelIndices?: React.RefObject<number[]>;
	onDrawn?: (page: Page) => void;
}

interface CanvasProps extends PropsWithRef<BaseImageProps> {}

export const Canvas = (props: CanvasProps) => {
	const {
		canvasRef,
		width,
		height,
		src,
		alt,
		layout,
		objectPosition,
		page,
		initialPanel,
		active = true,
		preloaded = false,
		pageIndex = 0,
		panelIndices,
		onDrawn,
		...other
	} = props;

	const [loaded, setLoaded] = useState<{
		canvasRef: typeof canvasRef;
		page: Page;
		src: string;
		initialPanel: number | undefined;
	} | null>(null);
	const [hiddenOverlay, setHiddenOverlay] = useState<typeof loaded>(null);
	const isLoading =
		!loaded ||
		loaded.canvasRef !== canvasRef ||
		loaded.page !== page ||
		loaded.src !== src ||
		loaded.initialPanel !== initialPanel;
	const showOverlay = active && (isLoading || hiddenOverlay !== loaded);

	useEffect(() => {
		const canvas = canvasRef.current;
		if ((!active && !preloaded) || !canvas) return;

		let cancelled = false;
		const selectedPanel = panelIndices?.current[pageIndex] ?? initialPanel;
		const panelIndex =
			page.panels[selectedPanel] === undefined ? -1 : selectedPanel;

		async function draw() {
			try {
				await drawCanvas(canvas, page, panelIndex);
				if (active && !cancelled) onDrawn?.(page);
			} catch (error) {
				console.error('Failed to draw comic page:', error);
			} finally {
				if (!cancelled) setLoaded({ canvasRef, page, src, initialPanel });
			}
		}

		void draw();
		return () => {
			cancelled = true;
		};
	}, [
		active,
		canvasRef,
		initialPanel,
		onDrawn,
		page,
		pageIndex,
		panelIndices,
		preloaded,
		src,
	]);

	useEffect(() => {
		if (!isLoading) {
			const timer = setTimeout(() => setHiddenOverlay(loaded), 300);
			return () => clearTimeout(timer);
		}
	}, [isLoading, loaded]);

	function handleOnClick(event: MouseEvent<HTMLCanvasElement>) {
		const rect = canvasRef.current?.getBoundingClientRect();
		if (rect) {
			const x = event.clientX - rect.left;
			const y = event.clientY - rect.top;
			console.log(`x: ${x} y: ${y}`);
		}
	}

	return (
		<CanvasContainer>
			{showOverlay && (
				<LoadingOverlay
					$visible={isLoading}
					aria-hidden='true'
					data-testid='canvas-loading-overlay'
				>
					<MotionLogo loop />
				</LoadingOverlay>
			)}
			<StyledCanvas
				ref={canvasRef}
				width={width}
				height={height}
				onClick={handleOnClick}
				{...other}
			/>
		</CanvasContainer>
	);
};
