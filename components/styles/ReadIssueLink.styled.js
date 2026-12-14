import styled from 'styled-components';
import NoScrollLink from '../NoScrollLink';

const ReadIssueLink = styled(NoScrollLink)`
	display: inline-block;
	margin: var(--space-lg) 0;
	padding: var(--space-md) var(--space-lg);
	background: var(--brand);
	color: var(--text-on-brand);
	font-size: 1.15em;
	font-weight: 700;
	text-decoration: none;

	&:hover {
		filter: brightness(1.08);
	}

	&:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: 3px;
	}
`;

export default ReadIssueLink;
