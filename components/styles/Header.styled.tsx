import type { ComponentProps } from 'react';
import styled, { useTheme } from 'styled-components';
import { m } from 'framer-motion';

const StyledHeader = styled(m.header)`
	width: 100%;
	max-width: 100%;
	position: relative;
	overflow: hidden;
	margin-bottom: var(--space-md);
`;

export default function MotionHeader(
	props: ComponentProps<typeof StyledHeader>
) {
	const theme = useTheme();
	return (
		<StyledHeader
			variants={theme.motion.pageTransitionVariants}
			initial='hidden'
			animate='visible'
			exit='exit'
			{...props}
		/>
	);
}
