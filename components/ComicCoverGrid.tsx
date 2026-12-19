import styled, { css } from 'styled-components';
import Image from 'next/image';
import NoScrollLink from './NoScrollLink';

export interface ComicCoverImage {
	src: string;
	width: number;
	height: number;
}

export interface ComicCoverItem {
	src: ComicCoverImage;
	previewSrc?: string;
	alt: string;
	uri: string;
}

interface ComicCoverGridProps {
	comics: ComicCoverItem[];
	compact?: boolean;
	headingAs?: 'h2' | 'h3' | 'h4';
}

const Grid = styled.div<{ $compact: boolean }>`
	margin-top: var(--space-lg);
	width: 100%;
	display: grid;
	grid-gap: var(--space-lg);
	overflow: visible;
	margin-bottom: var(--space-ms);

	${({ $compact, theme }) =>
		$compact
			? css`
					grid-template-columns: repeat(2, minmax(0, 1fr));
				`
			: css`
					max-width: calc(80rem + (var(--space-lg) * 3));
					grid-template-columns: repeat(4, 1fr);

					@media (max-width: ${theme.breakpoints.md}) {
						max-width: calc(60rem + (var(--space-lg) * 2));
						grid-template-columns: repeat(3, 1fr);
					}

					@media (max-width: ${theme.breakpoints.sm}) {
						max-width: calc(40rem + (var(--space-lg)));
						grid-template-columns: repeat(2, 1fr);
						margin-left: auto;
						margin-right: auto;
					}
				`}
`;

const Card = styled.article`
	background-color: var(--surface2);
	box-shadow: var(--box-shadow-xs);
	display: flex;
	flex-direction: column;
	justify-content: flex-end;
	padding-bottom: var(--space-md);
	align-self: end;

	&:hover {
		transition: all 0.2s ease-in-out;
		box-shadow: var(--box-shadow-ms);
	}

	&:active {
		transition: all 0.2s ease-in-out;
		box-shadow: var(--box-shadow-xxs);
	}

	span {
		flex-grow: 1;
	}

	img,
	h2,
	h3,
	h4 {
		cursor: pointer;
		padding-left: var(--space-md);
		padding-right: var(--space-md);
	}
`;

const CardTitle = styled.h3`
	font-family: ${({ theme }) => theme.fonts.secondary};
	font-size: var(--font-size-sm);
	line-height: 1.333;
	font-weight: 400;
	color: var(--brand);
	margin-top: var(--space-ms);
`;

const ImageContainer = styled.div`
	position: relative;
`;

export default function ComicCoverGrid({
	comics,
	compact = false,
	headingAs = 'h3',
}: ComicCoverGridProps) {
	return (
		<Grid $compact={compact}>
			{comics.map((comic) => (
				<Card key={comic.alt}>
					<NoScrollLink href={comic.uri}>
						<ImageContainer>
							<picture>
								{comic.previewSrc && (
									<source
										type='image/webp'
										srcSet={`${comic.previewSrc} 400w, ${comic.src.src} ${comic.src.width}w`}
										sizes='(max-width: 456px) calc(50vw - 28px), 200px'
									/>
								)}
								<Image
									{...comic.src}
									alt={comic.alt}
									unoptimized
									style={{ width: '100%', height: 'auto' }}
								/>
							</picture>
						</ImageContainer>
					</NoScrollLink>
					<NoScrollLink href={comic.uri}>
						<CardTitle as={headingAs}>{comic.alt}</CardTitle>
					</NoScrollLink>
				</Card>
			))}
		</Grid>
	);
}
