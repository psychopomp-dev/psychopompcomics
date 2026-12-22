export interface ICenter {
	x: number;
	y: number;
}

export interface IDimensions {
	w: number;
	h: number;
}

export interface IPanel {
	imageUrl?: string;
	fallbackImageUrl?: string;
	center: ICenter;
	dimensions: IDimensions;
}

export interface IPage {
	imageUrl: string;
	panels: IPanel[];
	pageDimensions: IDimensions;
}

export interface IConfig {
	pages: IPage[];
}
