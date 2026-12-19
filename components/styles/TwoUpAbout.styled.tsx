import styled from 'styled-components';
import { TwoUpContainer, TwoUp } from './TwoUp.styled';
import CoreTeam from './CoreTeam.styled';

const SectionHeading = styled.h1`
	font-size: ${({ theme }) => theme.fonts.sizes.ms};
	line-height: 1.27;
	margin-top: ${({ theme }) => theme.spaces.ml};
	&:first-child {
		margin-top: 0;
	}
`;

export default function TwoUpAbout() {
	return (
		<TwoUpContainer $divided>
			<TwoUp>
				<SectionHeading>About Psychopomp Comics</SectionHeading>
				<p>
					Psychopomp Comics started with a few friends making comics together.
					You can read those stories here, along with newer work like The Mists
					Remember, based on our Curse of Strahd campaign.
				</p>
			</TwoUp>
			<TwoUp>
				<SectionHeading as='h2' className='text-center'>
					Core Team
				</SectionHeading>
				<CoreTeam />
			</TwoUp>
		</TwoUpContainer>
	);
}
