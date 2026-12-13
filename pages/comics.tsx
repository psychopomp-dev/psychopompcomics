import styled from 'styled-components';
import dynamic from 'next/dynamic';
const DynamicFooter = dynamic(() => import('../components/Footer'));
import MotionMain from '../components/styles/MotionMain.styled';
import { series } from '../data/curseOfStrahd';
import Image from 'next/image';
import comicCovers from '../data/comicCovers.json';
import StyledSection from '../components/styles/StyledSection.styled';
import SectionContainer from '../components/styles/SectionContainer.styled';
import NoScrollLink from '../components/NoScrollLink';

const psychoShorts = [
	{
		src: comicCovers['protocol-7'],
		alt: 'Protocol 7',
		uri: '/comics/protocol-7/issue1',
	},
	{
		src: comicCovers['comes-an-upsr'],
		alt: 'Comes an Upsr',
		uri: '/comics/comes-an-upsr/issue1',
	},
	{
		src: comicCovers['the-pilgrim'],
		alt: 'The Pilgrim',
		uri: '/comics/the-pilgrim/issue1',
	},
	{
		src: comicCovers['shoebox'],
		alt: 'Shoebox',
		uri: '/comics/shoebox/issue1',
	},
];

const comics = [
	{ src: series.issues[0].cover, alt: series.title, uri: series.path },
	{
		src: comicCovers['seed-of-cain'],
		alt: 'Seed Of Cain',
		uri: '/seed-of-cain',
	},
];

const ComicGridContainer = styled.div`
	margin-top: var(--space-lg);
	width: 100%;
	max-width: calc(80rem + (var(--space-lg) * 3));
	display: grid;
	grid-template-columns: repeat(4, 1fr);
	grid-gap: var(--space-lg);
	overflow: visible;
	margin-bottom: var(--space-ms);

	@media (max-width: ${({ theme }) => theme.breakpoints.md}) {
		max-width: calc(60rem + (var(--space-lg) * 2));
		grid-template-columns: repeat(3, 1fr);
	}

	@media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
		max-width: calc(40rem + (var(--space-lg)));
		grid-template-columns: repeat(2, 1fr);
		margin-left: auto;
		margin-right: auto;
	}
`;

const ComicGridCard = styled.article`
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
	h4 {
		cursor: pointer;
		padding-left: var(--space-md);
		padding-right: var(--space-md);
	}
`;

const ComicGridImgContainer = styled.div`
	position: relative;
`;

export default function Comics() {
	return (
		<>
			<MotionMain>
				<StyledSection>
					<SectionContainer>
						<h1>Psycho Shorts</h1>
						<h4>
							A collection of single issue stories in collaboration with
							talented artists
						</h4>
						<ComicGridContainer>
							{psychoShorts.map((comic) => (
								<ComicGridCard key={comic.alt}>
									<NoScrollLink href={comic.uri}>
										<ComicGridImgContainer>
											<Image
												{...comic.src}
												alt={comic.alt}
												unoptimized
												style={{ width: '100%', height: 'auto' }}
											/>
										</ComicGridImgContainer>
									</NoScrollLink>
									<NoScrollLink href={comic.uri}>
										<h4>{comic.alt}</h4>
									</NoScrollLink>
								</ComicGridCard>
							))}
						</ComicGridContainer>
					</SectionContainer>
				</StyledSection>
				<StyledSection>
					<SectionContainer>
						<h1>Comics</h1>
						<ComicGridContainer>
							{comics.map((comic) => (
								<ComicGridCard key={comic.alt}>
									<NoScrollLink href={comic.uri}>
										<ComicGridImgContainer>
											<Image
												{...comic.src}
												alt={comic.alt}
												unoptimized
												style={{ width: '100%', height: 'auto' }}
											/>
										</ComicGridImgContainer>
									</NoScrollLink>
									<NoScrollLink href={comic.uri}>
										<h4>{comic.alt}</h4>
									</NoScrollLink>
								</ComicGridCard>
							))}
						</ComicGridContainer>
					</SectionContainer>
				</StyledSection>
			</MotionMain>
			<DynamicFooter />
		</>
	);
}
