import React, { useState } from 'react';
import styled from 'styled-components';
import { useRouter } from 'next/router';
import PsychoReader from './PsychoReader';
import { IConfig } from './IConfig';
import MotionMain from '../styles/MotionMain.styled';

const Main = styled(MotionMain)<{ $hasFooter: boolean }>`
	position: relative;
	flex: 1;
	display: flex;
	flex-direction: column;
	min-height: 24rem;
	height: calc(
		100dvh - ${({ $hasFooter }) => ($hasFooter ? '16.9rem' : '12.5rem')}
	);
	@media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
		padding-block-start: var(--space-md);
		height: calc(
			100dvh - ${({ $hasFooter }) => ($hasFooter ? '12.4rem' : '8rem')}
		);
	}
`;
export default function IssueReader({
	psychoReaderConfig,
	path,
	hasFooter = false,
	nextIssue,
}: {
	psychoReaderConfig: IConfig;
	path: string;
	hasFooter?: boolean;
	nextIssue?: string;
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
		<Main $hasFooter={hasFooter}>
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
