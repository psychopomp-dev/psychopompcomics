import Head from 'next/head';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import styled from 'styled-components';
import MotionMain from '../components/styles/MotionMain.styled';
import StyledSection from '../components/styles/StyledSection.styled';
import SectionContainer from '../components/styles/SectionContainer.styled';
import NoScrollLink from '../components/NoScrollLink';
import { series, issuePath } from '../data/curseOfStrahd';

const Footer = dynamic(() => import('../components/Footer'));

const Archive = styled(SectionContainer)`
	width: 96rem;
	max-width: 100%;
	margin-bottom: var(--space-xxl);

	header {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		padding: clamp(2rem, 6vw, 6rem);
		background: #0d121a;
		border-bottom: 1px solid #ba9662;
	}

	header::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background:
			linear-gradient(
				90deg,
				#090d14 0%,
				rgba(9, 13, 20, 0.82) 30%,
				rgba(9, 13, 20, 0.12)
			),
			url('/curse-of-strahd/issue1/0.jpg') center 99% / 103% auto no-repeat;
	}

	header h1 {
		margin: var(--space-md) 0 0;
		font:
			500 clamp(3.6rem, 7vw, 7.2rem) / 1.05 Georgia,
			serif;
		color: #fff1d6;
		text-shadow: 0 2px 8px #090d14;
	}

	small {
		font-size: 1.35rem;
		font-weight: bold;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	header small {
		color: #f4d09b;
	}

	article {
		display: grid;
		grid-template-columns: minmax(14rem, 24rem) 1fr;
		gap: var(--space-xl);
		align-items: center;
		padding: var(--space-xl) 0;
		border-bottom: 1px solid var(--surface2);
	}

	article img {
		display: block;
		width: 100%;
		height: auto;
		box-shadow: var(--box-shadow-md);
	}

	article h2 {
		margin-top: var(--space-ms);
	}
	article p {
		max-width: 48ch;
	}
	article div a {
		display: inline-block;
		margin-top: var(--space-lg);
		background: var(--brand);
		color: var(--text-on-brand);
		padding: var(--space-md) var(--space-lg);
		font-weight: 700;
	}

	@media (max-width: ${({ theme }) => theme.breakpoints.xs}) {
		header::before {
			background-size:
				100% 100%,
				auto 426%;
		}
		article {
			grid-template-columns: 1fr;
			gap: var(--space-lg);
		}
		article img {
			max-width: 22rem;
			margin: auto;
		}
	}
`;

export default function CurseOfStrahd() {
	return (
		<>
			<Head>
				<title>{`${series.title} | Psychopomp Comics`}</title>
			</Head>
			<MotionMain initial={false}>
				<StyledSection>
					<Archive>
						<header>
							<small>Ongoing series</small>
							<h1>{series.title}</h1>
						</header>
						{series.issues.map((issue) => (
							<article key={issue.number}>
								<NoScrollLink href={issuePath(issue.number)}>
									<Image
										{...issue.cover}
										alt={`Issue ${issue.number} cover, ${issue.title}`}
										unoptimized
									/>
								</NoScrollLink>
								<div>
									<small>Issue {issue.number}</small>
									<h2>{issue.title}</h2>
									<p>{issue.summary}</p>
									<NoScrollLink href={issuePath(issue.number)}>
										Read issue {issue.number} →
									</NoScrollLink>
								</div>
							</article>
						))}
						<details>
							<summary>Issue 2 · Anatomy references</summary>
							<p>
								<a href='https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html'>
									BodyParts3D
								</a>
								, © The Database Center for Life Science licensed under{' '}
								<a href='https://creativecommons.org/licenses/by/4.0/'>
									CC Attribution 4.0 International
								</a>
								. We posed selected meshes and used a forearm silhouette as a
								mask for drawn color.
							</p>
							<p>
								Earlier studies used BodyParts3D, © The Database Center for Life
								Science, via{' '}
								<a href='https://github.com/Kevin-Mattheus-Moerman/BodyParts3D'>
									Kevin Mattheus Moerman
								</a>{' '}
								and{' '}
								<a href='https://github.com/organui/skeleton-3d/blob/main/docs/MODEL_PROVENANCE.md'>
									OrganUI
								</a>{' '}
								under{' '}
								<a href='https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en'>
									CC Attribution-ShareAlike 2.1 Japan
								</a>
								. OrganUI converted, simplified and colored the meshes. We posed
								them for reference.
							</p>
						</details>
						<p>
							This unofficial fan comic follows our party’s playthrough of{' '}
							<em>Curse of Strahd</em>. We share it under the{' '}
							<a href='https://company.wizards.com/en/legal/fancontentpolicy'>
								Fan Content Policy
							</a>
							. Wizards of the Coast has not approved or endorsed it. Portions
							of the material are property of Wizards of the Coast. © Wizards of
							the Coast LLC.{' '}
							<NoScrollLink href='/comics'>All comics</NoScrollLink>
						</p>
					</Archive>
				</StyledSection>
			</MotionMain>
			<Footer />
		</>
	);
}
