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

export function panelAtPoint(
	canvas: HTMLCanvasElement,
	page: Page,
	clientX: number,
	clientY: number,
	activePanel: number
): number {
	const view = canvasStates.get(canvas)?.current;
	if (!view?.scaledWidth || !view.scaledHeight) return -1;

	const bounds = canvas.getBoundingClientRect();
	const scale = Math.min(
		bounds.width / canvas.width,
		bounds.height / canvas.height
	);
	if (!scale) return -1;

	const canvasX =
		(clientX - bounds.left - (bounds.width - canvas.width * scale) / 2) / scale;
	const canvasY =
		(clientY - bounds.top - (bounds.height - canvas.height * scale) / 2) /
		scale;
	const x =
		((canvasX - view.offsetX) * page.pageDimensions.width) / view.scaledWidth;
	const y =
		((canvasY - view.offsetY) * page.pageDimensions.height) / view.scaledHeight;

	return page.panels.findIndex(
		({ center, panelDimensions }, index) =>
			(activePanel < 0 || activePanel === index) &&
			Math.abs(x - center.x) <= panelDimensions.width / 2 &&
			Math.abs(y - center.y) <= panelDimensions.height / 2
	);
}

function loadPanelOverlay(
	canvas: HTMLCanvasElement,
	ctx: CanvasRenderingContext2D,
	page: Page,
	panelIndex: number,
	version: number
) {
	const panel = page.panels[panelIndex];
	if (!panel?.imageUrl && !panel?.fallbackImageUrl) return;
	let fallback: HTMLImageElement | null = null;
	let detail: HTMLImageElement | null = null;
	let latest: DrawImageProps | undefined;
	let fallbackFailed = !panel.fallbackImageUrl;
	let detailFailed = !panel.imageUrl;
	const draw = (view: DrawImageProps) => {
		latest = view;
		if (stateFor(canvas).version !== version) return;
		const image = detail || fallback;
		if (panel.originalAspect && image) {
			const width = Math.min(
				canvas.width,
				canvas.height * panel.originalAspect
			);
			const height = width / panel.originalAspect;
			ctx.fillStyle = '#211c1b';
			ctx.fillRect(0, 0, canvas.width, canvas.height);
			ctx.drawImage(
				image,
				(canvas.width - width) / 2,
				(canvas.height - height) / 2,
				width,
				height
			);
			return;
		}
		const { width, height } = panel.panelDimensions;
		const scaleX = view.scaledWidth / page.pageDimensions.width;
		const scaleY = view.scaledHeight / page.pageDimensions.height;
		const x = view.offsetX + (panel.center.x - width / 2) * scaleX;
		const y = view.offsetY + (panel.center.y - height / 2) * scaleY;
		if (panel.fallbackImageUrl) {
			ctx.fillStyle = '#211c1b';
			ctx.fillRect(0, 0, canvas.width, Math.max(0, y));
			ctx.fillRect(0, y + height * scaleY, canvas.width, canvas.height);
			ctx.fillRect(0, y, Math.max(0, x), height * scaleY);
			ctx.fillRect(x + width * scaleX, y, canvas.width, height * scaleY);
			if (!(fallbackFailed && detailFailed))
				ctx.fillRect(x, y, width * scaleX, height * scaleY);
		}
		if (image) ctx.drawImage(image, x, y, width * scaleX, height * scaleY);
	};
	const recover = () => {
		if (!fallbackFailed || !detailFailed || !latest) return;
		void loadImageAndCache(page.imageUrl).then((image) => {
			if (stateFor(canvas).version !== version || !latest) return;
			ctx.drawImage(
				image,
				latest.offsetX,
				latest.offsetY,
				latest.scaledWidth,
				latest.scaledHeight
			);
			draw(latest);
		});
	};
	if (panel.fallbackImageUrl)
		void loadImageAndCache(panel.fallbackImageUrl)
			.then((image) => {
				fallback = image;
				if (latest && !detail) draw(latest);
			})
			.catch(() => {
				fallbackFailed = true;
				recover();
			});
	if (panel.imageUrl)
		void loadImageAndCache(panel.imageUrl)
			.then((image) => {
				detail = image;
				if (latest) draw(latest);
			})
			.catch(() => {
				detailFailed = true;
				recover();
			});
	return draw;
}

export async function zoomPan(
	canvas: HTMLCanvasElement,
	page: Page,
	canvasPropsStart: DrawImageProps,
	canvasPropsEnd: DrawImageProps,
	panelIndex: number
) {
	const state = stateFor(canvas);
	const version = ++state.version;
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	const context = ctx;
	const overlay = loadPanelOverlay(canvas, context, page, panelIndex, version);
	const img = await loadImageAndCache(page.imageUrl);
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
		context.clearRect(0, 0, canvas.width, canvas.height);
		context.drawImage(
			img,
			current.offsetX,
			current.offsetY,
			current.scaledWidth,
			current.scaledHeight
		);
		state.current = current;
		if (frame === 60 || page.panels[panelIndex]?.fallbackImageUrl)
			overlay?.(current);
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
	if (!ctx) return;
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
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	const overlay = loadPanelOverlay(canvas, ctx, page, panelIndex, version);
	const img = await loadImageAndCache(page.imageUrl);

	if (state.version === version) {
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
		overlay?.(state.current);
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
