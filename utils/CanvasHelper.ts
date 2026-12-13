import { Dimension } from '../components/comicReader/DimensionType';
import { DrawImageProps } from '../components/comicReader/IDrawImageProps';
import Page from '../components/comicReader/Page';
import { loadImageAndCache } from './imageCache';

type CanvasState = {
	version: number;
	current?: DrawImageProps;
};

const canvasStates = new WeakMap<HTMLCanvasElement, CanvasState>();

function stateFor(canvas: HTMLCanvasElement): CanvasState {
	let state = canvasStates.get(canvas);
	if (!state) {
		state = { version: 0 };
		canvasStates.set(canvas, state);
	}
	return state;
}

export async function zoomPan(
	canvas: HTMLCanvasElement,
	imgUrl: string,
	canvasPropsStart: DrawImageProps,
	canvasPropsEnd: DrawImageProps
) {
	const state = stateFor(canvas);
	const version = ++state.version;
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	const img = await loadImageAndCache(imgUrl);
	if (state.version !== version) return;
	const start = state.current || canvasPropsStart;
	let frame = 0;

	function animate() {
		if (state.version !== version) return;
		frame += 1;
		const progress = easeInOutCubic(frame / 60);
		const current = {
			offsetX: lerp(start.offsetX, canvasPropsEnd.offsetX, progress),
			offsetY: lerp(start.offsetY, canvasPropsEnd.offsetY, progress),
			scaledWidth: lerp(
				start.scaledWidth,
				canvasPropsEnd.scaledWidth,
				progress
			),
			scaledHeight: lerp(
				start.scaledHeight,
				canvasPropsEnd.scaledHeight,
				progress
			),
		};
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		ctx.drawImage(
			img,
			current.offsetX,
			current.offsetY,
			current.scaledWidth,
			current.scaledHeight
		);
		state.current = current;
		if (frame < 60) window.requestAnimationFrame(animate);
	}

	window.requestAnimationFrame(animate);
}

export async function jumpToPanel(
	canvas: HTMLCanvasElement,
	page: Page,
	panelIndex: number
) {
	const img = await loadImageAndCache(page.imageUrl);
	const props = getDrawImagePropsFromPage(page, canvas, panelIndex);
	console.log(props);
	const ctx = canvas.getContext('2d');
	console.log(img);
	// ctx?.clearRect(0, 0, canvas.width, canvas.height);
	ctx.drawImage(
		img,
		props.offsetX,
		props.offsetX,
		props.scaledWidth,
		props.scaledHeight
	);
}

/**
 * Gets the offset x, offset y and width/height to write the image/panel
 * to fit on the canvas while fitting the image within the canvas
 * @param page: Page  A page object
 * @param canvas: HTMLCanvasElement Canvas image will be drawn on
 * @param panelIndex: number  Index of panel to draw on the canvas, -1 is the whole image while >=0 is a panel
 * @returns DrawImageProps
 */
export function getDrawImagePropsFromPage(
	page: Page,
	canvas: HTMLCanvasElement,
	panelIndex: number = -1
): DrawImageProps {
	const width =
		panelIndex === -1
			? page.pageDimensions.width
			: page.getPanel(panelIndex).panelDimensions.width;
	const height =
		panelIndex === -1
			? page.pageDimensions.height
			: page.getPanel(panelIndex).panelDimensions.height;
	const centerX =
		panelIndex === -1 ? width / 2 : page.getPanel(panelIndex).center.x;
	const centerY =
		panelIndex === -1 ? height / 2 : page.getPanel(panelIndex).center.y;

	const imageToCanvasScale = getImageToCanvasScale(width, height, canvas);
	const offsetX = getImageOffset(canvas.width, centerX, imageToCanvasScale);
	const offsetY = getImageOffset(canvas.height, centerY, imageToCanvasScale);
	const scaledWidth = page.pageDimensions.width * imageToCanvasScale;
	const scaledHeight = page.pageDimensions.height * imageToCanvasScale;
	return {
		offsetX,
		offsetY,
		scaledWidth,
		scaledHeight,
	};
}

/**
 * Gets the scale value that will result in the supplied image dimension fitting on the canvas
 * @param imageW: number  Width of the image/panel
 * @param imageHeight: number Height of the image/panel
 * @param canvas: HTMLCanvasElement Canvas on which to scale the image
 * @returns
 */
export function getImageToCanvasScale(
	imageW: number,
	imageHeight: number,
	canvas: HTMLCanvasElement
): number {
	let scaleX = canvas.width / imageW;
	let scaleY = canvas.height / imageHeight;
	return Math.min(scaleX, scaleY);
}

/**
 * Get the coordinates on the canvas of where to start the image clip
 * @param canvasSideLength: number  Lenght of the canvas
 * @param centerCoord: number Coordinate on the image on which to center the canvas
 * @param imageToCanvasScale: number  Scale percentage that will fit the image/panel to the canvas
 * @returns number  The provided axis offest for drawImage that will center on the provided point
 */
export function getImageOffset(
	canvasSideLength: number,
	centerCoord: number,
	imageToCanvasScale: number
): number {
	return canvasSideLength / 2 - centerCoord * imageToCanvasScale;
}

/**
 * this helps to scale the canvas for higher dpi displays,
 * i.e. pixelRatio > 1  like Retina displays or phones
 * @param dimension: Dimension (width | height)
 * @returns number  The dimension value in pixels to use for the canvas
 */
export function getCanvasDimension(
	canvas: HTMLCanvasElement,
	dimension: Dimension
): number {
	const pixelRatio = window.devicePixelRatio;
	if (dimension.valueOf() === 'width') {
		return canvas.getBoundingClientRect().width * pixelRatio;
	} else {
		return canvas.getBoundingClientRect().height * pixelRatio;
	}
}

export async function drawCanvas(
	canvas: HTMLCanvasElement,
	page: Page,
	panelIndex: number
): Promise<void> {
	const state = stateFor(canvas);
	const version = ++state.version;
	state.current = undefined;
	// update the canvas dimensions
	canvas.width = getCanvasDimension(canvas, Dimension.Width);
	canvas.height = getCanvasDimension(canvas, Dimension.Height);
	// redraw the current panel
	let ctx: CanvasRenderingContext2D | null | undefined =
		canvas.getContext('2d');
	const img = await loadImageAndCache(page.imageUrl);

	if (ctx && state.version === version) {
		const { offsetX, offsetY, scaledWidth, scaledHeight } =
			getDrawImagePropsFromPage(page, canvas, panelIndex);

		state.current = { offsetX, offsetY, scaledWidth, scaledHeight };
		ctx.drawImage(
			img,
			offsetX,
			offsetY,
			scaledWidth, //scales the image up/down to fit the canvas
			scaledHeight //scales the image up/down to fit the canvas
		);
	}
}

/**
 * Easing using the Cubic function
 * @param x Number from 0-1 representing the stage of completion of the animation effect
 * @returns number
 */
function easeInOutCubic(x: number): number {
	return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Function for interpolating points between two points
 * @param p1: number  Starting Point
 * @param p2: number  Ending Point
 * @param t: number Current progress between the two point (0-1)
 * @returns number: current interpolation between numbers
 */
function lerp(p1: number, p2: number, t: number): number {
	return p1 + (p2 - p1) * t;
}
