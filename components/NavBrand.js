import NoScrollLink from './NoScrollLink';
import styled from 'styled-components';
import MotionLogo from './styles/MotionLogo.styled';

const NavBrandContainer = styled.div`
	position: absolute;
	left: 0;
	top: 50%;
	transform: translateY(-50%);
	display: inline-block;
	z-index: 1;

	svg {
		height: auto;
		width: 3.6rem;
	}

	@media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
		position: initial;
		transform: none;

		svg {
			height: auto;
			width: 4rem;
		}
	}
`;

export const NavBrand = ({ onClick }) => {
	return (
		<NavBrandContainer>
			<NoScrollLink href='/' onClick={onClick}>
				<MotionLogo />
			</NoScrollLink>
		</NavBrandContainer>
	);
};
