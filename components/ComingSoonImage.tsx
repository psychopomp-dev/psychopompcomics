import styled from 'styled-components';
import MotionLogo from './styles/MotionLogo.styled';

const ImageContainer = styled.div`
	margin-bottom: var(--space-xxl);
	max-width: 42rem;
	width: 100%;
	margin-left: auto;
	margin-right: auto;
	@media only screen and (max-width: ${({ theme }) => theme.breakpoints.xs}) {
		width: 85%;
	}
`;

export default function ComingSoonImage() {
	return (
		<ImageContainer>
			<MotionLogo />
		</ImageContainer>
	);
}
