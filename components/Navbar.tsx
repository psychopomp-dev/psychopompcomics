import { useEffect, type MouseEventHandler } from 'react';
import styled from 'styled-components';
import type { Variants } from 'framer-motion';
import { useMedia } from '../hooks/useMedia';
import { useScrollLock } from '../hooks/useScrollLock';
import { useMenuContext } from '../state/useMenuContext';
import { NavBrand } from './NavBrand';
import { HamburgerMenu } from './HamburgerMenu';
import { DiscordIcon, TwitterIcon } from './SocialIcons';
import { StyledMotionNavbar } from '../components/styles/Navbar.styled';
import { StyledMotionNavLinkList } from '../components/styles/NavbarLinkList.styled';
import { PrimaryLinkNoScroll } from './styles/StyledLink.styled';

const SocialContainer = styled.div`
	margin: var(--space-md) auto;
`;

const IconContainer = styled.div`
	display: flex;
	justify-content: space-evenly;
`;

const MobileSocialContainer = () => {
	return (
		<SocialContainer>
			<IconContainer>
				<DiscordIcon />
				<TwitterIcon />
			</IconContainer>
		</SocialContainer>
	);
};

interface MotionNavLinksProps {
	openmenu: boolean;
	mobile: boolean;
	onClick: MouseEventHandler<HTMLAnchorElement>;
}

const MotionNavLinks = ({ openmenu, mobile, onClick }: MotionNavLinksProps) => {
	const links = [
		'comics',
		'about',
		// 'characters',
		// 'artists',
		// 'news',
		// 'merch',
	];
	const variants: Variants = mobile
		? {
				hidden: {
					opacity: 0,
					x: '100%',
					transition: {
						when: 'beforeChildren',
					},
				},
				visible: {
					opacity: 1,
					x: 0,
					overflow: 'scroll',
					transition: {
						ease: 'easeInOut',
					},
				},
			}
		: {
				visible: {
					opacity: 1,
					x: 0,
					transition: {
						ease: 'easeInOut',
					},
				},
				hidden: {
					opacity: 0,
					transition: { ease: 'easeInOut' },
				},
			};
	return (
		<StyledMotionNavLinkList
			animate={openmenu || !mobile ? 'visible' : 'hidden'}
			initial='hidden'
			exit='hidden'
			variants={variants}
		>
			{links.map((link) => (
				<li key={link}>
					<PrimaryLinkNoScroll onClick={onClick} href={`/${link}`}>
						{link}
					</PrimaryLinkNoScroll>
				</li>
			))}
			<li>
				<MobileSocialContainer />
			</li>
		</StyledMotionNavLinkList>
	);
};

const NavInnerContainer = styled.div`
	position: relative;
	width: 100%;
	max-width: 128rem;
	margin-left: auto;
	margin-right: auto;
	display: flex;
	justify-content: center;
	align-items: center;
	@media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
		justify-content: space-between;
	}
`;

export const MotionNavbar = () => {
	const { isMenuOpen, toggleMenu, closeMenu } = useMenuContext();
	const { isMobile } = useMedia();
	useScrollLock(isMenuOpen);
	useEffect(() => {
		if (!isMobile) {
			closeMenu();
		}
	}, [isMobile, closeMenu]);
	return (
		<StyledMotionNavbar>
			<NavInnerContainer>
				<NavBrand onClick={closeMenu} />
				<HamburgerMenu.Wrapper
					onClick={toggleMenu}
					aria-label='Nav Menu Toggle'
				>
					{isMenuOpen ? (
						<HamburgerMenu.CloseMenuIcon />
					) : (
						<HamburgerMenu.OpenMenuIcon />
					)}
				</HamburgerMenu.Wrapper>
				<MotionNavLinks
					openmenu={isMenuOpen}
					mobile={isMobile}
					onClick={closeMenu}
				/>
			</NavInnerContainer>
		</StyledMotionNavbar>
	);
};
