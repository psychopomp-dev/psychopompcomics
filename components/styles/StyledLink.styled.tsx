import type { MouseEventHandler, ReactNode } from 'react';
import styled from 'styled-components';
import Link, { type LinkProps } from 'next/link';
import NoScrollLink from '../NoScrollLink';

interface StyledLinkProps {
	href: LinkProps['href'];
	onClick?: MouseEventHandler<HTMLAnchorElement>;
	children: ReactNode;
}

const StyledPrimaryLink = styled.div`
	display: inline-flex;
	justify-content: center;
	align-items: center;
	padding: var(--space-md);

	a {
		text-transform: uppercase;
	}

	:focus {
		color: hsl(
			var(--brand-hue) var(--brand-saturation)
				calc(var(--brand-lightness) * 1.5)
		);
	}
`;

const StyledPrimaryLinkLg = styled(StyledPrimaryLink)`
	a {
		font-size: var(--font-size-lg);
		height: var(--space-lg);
		min-width: var(--space-lg);
		line-height: var(--space-lg);
	}
`;

const StyledPrimaryLinkMd = styled(StyledPrimaryLink)`
	a {
		font-size: var(--font-size-md);
		height: var(--space-md);
		min-width: var(--space-md);
		line-height: var(--space-md);
	}
`;

const StyledPrimaryLinkXs = styled(StyledPrimaryLink)`
	a {
		font-size: var(--font-size-xs);
		height: var(--space-xs);
		min-width: var(--space-xs);
		line-height: var(--space-xs);
	}
`;

const StyledPrimaryLinkSm = styled(StyledPrimaryLink)`
	a {
		font-size: var(--font-size-sm);
		height: var(--space-sm);
		min-width: var(--space-sm);
		line-height: var(--space-sm);
	}
`;

export function PrimaryLink(props: StyledLinkProps) {
	return (
		<StyledPrimaryLink>
			<Link href={props.href} onClick={props.onClick}>
				{props.children}
			</Link>
		</StyledPrimaryLink>
	);
}

export function PrimaryLinkLg(props: StyledLinkProps) {
	return (
		<StyledPrimaryLinkLg>
			<Link href={props.href} onClick={props.onClick}>
				{props.children}
			</Link>
		</StyledPrimaryLinkLg>
	);
}

export function PrimaryLinkXs(props: StyledLinkProps) {
	return (
		<StyledPrimaryLinkXs>
			<Link href={props.href} onClick={props.onClick}>
				{props.children}
			</Link>
		</StyledPrimaryLinkXs>
	);
}

export function PrimaryLinkSm(props: StyledLinkProps) {
	return (
		<StyledPrimaryLinkSm>
			<Link href={props.href} onClick={props.onClick}>
				{props.children}
			</Link>
		</StyledPrimaryLinkSm>
	);
}

export function PrimaryLinkMd(props: StyledLinkProps) {
	return (
		<StyledPrimaryLinkMd>
			<Link href={props.href} onClick={props.onClick}>
				{props.children}
			</Link>
		</StyledPrimaryLinkMd>
	);
}

export function PrimaryLinkNoScroll(props: StyledLinkProps) {
	return (
		<StyledPrimaryLink>
			<NoScrollLink href={props.href} onClick={props.onClick}>
				{props.children}
			</NoScrollLink>
		</StyledPrimaryLink>
	);
}

export function PrimaryLinkXsNoScroll(props: StyledLinkProps) {
	return (
		<StyledPrimaryLinkXs>
			<NoScrollLink href={props.href} onClick={props.onClick}>
				{props.children}
			</NoScrollLink>
		</StyledPrimaryLinkXs>
	);
}

export function PrimaryLinkSmNoScroll(props: StyledLinkProps) {
	return (
		<StyledPrimaryLinkSm>
			<NoScrollLink href={props.href} onClick={props.onClick}>
				{props.children}
			</NoScrollLink>
		</StyledPrimaryLinkSm>
	);
}

export function PrimaryLinkMdNoScroll(props: StyledLinkProps) {
	return (
		<StyledPrimaryLinkMd>
			<NoScrollLink href={props.href} onClick={props.onClick}>
				{props.children}
			</NoScrollLink>
		</StyledPrimaryLinkMd>
	);
}

export function PrimaryLinkLgNoScroll(props: StyledLinkProps) {
	return (
		<StyledPrimaryLinkLg>
			<NoScrollLink href={props.href} onClick={props.onClick}>
				{props.children}
			</NoScrollLink>
		</StyledPrimaryLinkLg>
	);
}
