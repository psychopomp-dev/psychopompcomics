import type { MouseEventHandler } from 'react';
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

		a {
			display: grid;
			place-items: center;
			min-width: 4.4rem;
			min-height: 4.4rem;
		}

		svg {
			width: 3.2rem;
		}
	}
`;

export const NavBrand = ({
	onClick,
}: {
	onClick?: MouseEventHandler<HTMLAnchorElement>;
}) => {
	return (
		<NavBrandContainer>
			<NoScrollLink href='/' onClick={onClick}>
				<MotionLogo />
			</NoScrollLink>
		</NavBrandContainer>
	);
};
