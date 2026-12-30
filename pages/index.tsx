import dynamic from 'next/dynamic';
import StyledHeader from '../components/styles/Header.styled';
import MotionMain from '../components/styles/MotionMain.styled';
import Footer from '../components/Footer';
import StyledSection from '../components/styles/StyledSection.styled';
import SectionContainer from '../components/styles/SectionContainer.styled';
import SeedOfCainHero from '../components/styles/SeedOfCainHero.styled';
import { m } from 'framer-motion';
import { FadeInDelay } from '../components/themes/MotionVariants';
import ComicCoverGrid from '../components/ComicCoverGrid';
import { series, seriesCover } from '../data/curseOfStrahd';
import comicCovers from '../data/comicCovers.json';
import SrOnly from '../components/styles/SrOnly.styled';

const DynamicPsychoDescription = dynamic(
	() => import('../components/styles/PsychoDescription.styled')
);
const moreToRead = [
	{ src: seriesCover, alt: series.title, uri: series.path },
	{
		src: comicCovers['shoebox'],
		alt: 'Psycho Shorts',
		uri: '/comics#psycho-shorts',
	},
];

export default function Home() {
	return (
		<>
			<MotionMain>
				<SrOnly as='h1'>Psychopomp Comics</SrOnly>
				<StyledHeader>
					<SeedOfCainHero />
				</StyledHeader>
				<StyledSection>
					<SectionContainer>
						<m.div
							variants={FadeInDelay}
							initial='hidden'
							whileInView='visible'
						>
							<DynamicPsychoDescription />
						</m.div>
						<div
							style={{ maxWidth: '72rem', margin: 'var(--space-xl) auto 0' }}
						>
							<h2>More to read</h2>
							<ComicCoverGrid comics={moreToRead} compact />
						</div>
					</SectionContainer>
				</StyledSection>
			</MotionMain>
			<Footer />
		</>
	);
}
