import React, { useState } from 'react';
import styled from 'styled-components';
import { useRouter } from 'next/router';
import PsychoReader from './PsychoReader';
import { IConfig } from './IConfig';
import MotionMain from '../styles/MotionMain.styled';
import SrOnly from '../styles/SrOnly.styled';

const Main = styled(MotionMain)`
	position: relative;
	flex: 1;
	display: flex;
	flex-direction: column;
	min-height: 24rem;
	padding-block-start: var(--space-ml);
	@media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
		padding-block-start: var(--space-md);
	}
`;
export default function IssueReader({
	psychoReaderConfig,
	path,
	nextIssue,
	title = 'Comic Reader',
}: {
	psychoReaderConfig: IConfig;
	path: string;
	nextIssue?: string;
	title?: string;
}) {
	const router = useRouter();
	const [initialQuery] = useState(() => router.query);
	const page =
		typeof initialQuery.page === 'string' && /^\d+$/.test(initialQuery.page)
			? Number(initialQuery.page)
			: 0;
	const initialSlide =
		Number.isSafeInteger(page) && psychoReaderConfig.pages[page] ? page : 0;
	const panel =
		typeof initialQuery.panel === 'string' && /^\d+$/.test(initialQuery.panel)
			? Number(initialQuery.panel)
			: -1;
	const initialPanel =
		Number.isSafeInteger(panel) &&
		psychoReaderConfig.pages[initialSlide].panels[panel]
			? panel
			: -1;
	const handleSlideChange = (slideNumber: number, panelNumber: number) => {
		const query = new URLSearchParams();
		if (slideNumber) query.set('page', String(slideNumber));
		if (panelNumber >= 0) query.set('panel', String(panelNumber));
		const params = query.toString();
		void router.replace(params ? path + '?' + params : path, undefined, {
			shallow: true,
			scroll: false,
		});
	};
	return (
		<Main data-comic-reader>
			<SrOnly as='h1'>{title}</SrOnly>
			<PsychoReader
				psychoReaderConfig={psychoReaderConfig}
				onSlideChange={handleSlideChange}
				initialSlide={initialSlide}
				initialPanel={initialPanel}
				nextIssue={nextIssue}
			/>
		</Main>
	);
}
