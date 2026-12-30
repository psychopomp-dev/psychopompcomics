import styled from 'styled-components';
import dynamic from 'next/dynamic';
const DynamicFooter = dynamic(() => import('../components/Footer'));
import MotionMain from '../components/styles/MotionMain.styled';
import { series, seriesCover } from '../data/curseOfStrahd';
import comicCovers from '../data/comicCovers.json';
import coverPreviews from '../data/comicCoverPreviews.json';
import StyledSection from '../components/styles/StyledSection.styled';
import SectionContainer from '../components/styles/SectionContainer.styled';
import ComicCoverGrid from '../components/ComicCoverGrid';

const Subtitle = styled.p`
	color: var(--brand);
	font-size: var(--font-size-sm);
	line-height: 1.333;
	font-weight: 400;
	margin-top: var(--space-ms);
`;

const psychoShorts = [
	{
		src: comicCovers['protocol-7'],
		previewSrc: coverPreviews['protocol-7'],
		alt: 'Protocol 7',
		uri: '/comics/protocol-7/issue1',
	},
	{
		src: comicCovers['comes-an-upsr'],
		previewSrc: coverPreviews['comes-an-upsr'],
		alt: 'Comes an Upsr',
		uri: '/comics/comes-an-upsr/issue1',
	},
	{
		src: comicCovers['the-pilgrim'],
		previewSrc: coverPreviews['the-pilgrim'],
		alt: 'The Pilgrim',
		uri: '/comics/the-pilgrim/issue1',
	},
	{
		src: comicCovers['shoebox'],
		previewSrc: coverPreviews['shoebox'],
		alt: 'Shoebox',
		uri: '/comics/shoebox/issue1',
	},
];

const comics = [
	{
		src: seriesCover,
		previewSrc: coverPreviews['curse-of-strahd'],
		alt: series.title,
		uri: series.path,
	},
	{
		src: comicCovers['seed-of-cain'],
		previewSrc: coverPreviews['seed-of-cain'],
		alt: 'Seed Of Cain',
		uri: '/seed-of-cain',
	},
];

export default function Comics() {
	return (
		<>
			<MotionMain>
				<StyledSection>
					<SectionContainer>
						<h1 id='psycho-shorts'>Psycho Shorts</h1>
						<Subtitle>
							A collection of single issue stories in collaboration with
							talented artists
						</Subtitle>
						<ComicCoverGrid comics={psychoShorts} headingAs='h2' />
					</SectionContainer>
				</StyledSection>
				<StyledSection>
					<SectionContainer>
						<h1>Comics</h1>
						<ComicCoverGrid comics={comics} headingAs='h2' />
					</SectionContainer>
				</StyledSection>
			</MotionMain>
			<DynamicFooter />
		</>
	);
}
