import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import IssueReader from '../../../components/comicReader/IssueReader';
import type { IConfig } from '../../../components/comicReader/IConfig';
import PsychoReaderConfig from '../../../components/comicReader/PsychoReaderConfig';
import { series, issuePath } from '../../../data/curseOfStrahd';
import NoScrollLink from '../../../components/NoScrollLink';

type Props = { number: number; title: string; config: IConfig };

export const getServerSideProps: GetServerSideProps<Props> = async ({
	params,
}) => {
	const issue = series.issues.find(
		({ number }) => params?.issue === `issue${number}`
	);
	if (!issue) return { notFound: true };
	const { number, title } = issue;
	const config = await PsychoReaderConfig(
		`public${series.path}/issue${number}/config.json`
	);
	return { props: { number, title, config } };
};

export default function Episode({ number, title, config }: Props) {
	return (
		<>
			<Head>
				<title>{`${title} | ${series.title} #${number} | Psychopomp Comics`}</title>
			</Head>
			<IssueReader
				key={number}
				psychoReaderConfig={config}
				path={issuePath(number)}
				title={`${series.title} #${number}: ${title}`}
				nextIssue={
					series.issues.find((issue) => issue.number > number)
						? issuePath(
								series.issues.find((issue) => issue.number > number)!.number
							)
						: undefined
				}
			/>
			<footer className='text-center'>
				<nav aria-label='Series'>
					<NoScrollLink href={series.path}>
						← {series.title} · All issues
					</NoScrollLink>
				</nav>
			</footer>
		</>
	);
}
