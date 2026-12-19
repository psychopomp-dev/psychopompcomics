import styled, { useTheme } from 'styled-components';
import LogoWithText from '../LogoWithText';
import { m } from 'framer-motion';
import ReadIssueLink from './ReadIssueLink.styled';

const PsychoDescriptionContainer = styled.div`
	display: flex;
	align-items: center;
	margin-top: var(--space-xl);
	max-width: 72rem;
	margin-left: auto;
	margin-right: auto;

	& > div + div {
		margin-left: var(--space-lg);
	}

	@media (max-width: ${({ theme }) => theme.breakpoints.xs}) {
		flex-wrap: wrap;
		max-width: 27rem;
	}
`;

const PsychoDescriptionImage = styled(m.div)`
	width: 20rem;
	flex-shrink: 0;

	@media (max-width: ${({ theme }) => theme.breakpoints.xs}) {
		width: 100%;
		flex-shrink: initial;
	}
`;

const PsychoDescriptionText = styled.div`
	flex-shrink: 1;

	@media (max-width: ${({ theme }) => theme.breakpoints.xs}) {
		width: 100%;
		flex-shrink: initial;
		margin-top: var(--space-xl);
	}
`;

export default function PsychoDescription() {
	const theme = useTheme();
	return (
		<PsychoDescriptionContainer>
			<PsychoDescriptionImage>
				<LogoWithText
					sizes={`(max-width: ${theme.breakpoints.xs}) 27rem, 20rem`}
				/>
			</PsychoDescriptionImage>
			<PsychoDescriptionText>
				<h2>The Seed of Cain</h2>
				<hr />
				<p>
					After something goes wrong with Levitron’s Cogs, a late-night radio
					broadcast may be the only clue to what happened.
				</p>
				<ReadIssueLink href='/comics/seed-of-cain/issue1'>
					Read issue 1 →
				</ReadIssueLink>
			</PsychoDescriptionText>
		</PsychoDescriptionContainer>
	);
}
