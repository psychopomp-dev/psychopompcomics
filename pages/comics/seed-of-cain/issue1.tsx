import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import IssueReader from '../../../components/comicReader/IssueReader';
import type { IConfig } from '../../../components/comicReader/IConfig';
import PsychoReaderConfig from '../../../components/comicReader/PsychoReaderConfig';
import NoScrollLink from '../../../components/NoScrollLink';

type Props = { config: IConfig };

export const getServerSideProps: GetServerSideProps<Props> = async () => {
	const config = await PsychoReaderConfig(
		'public/seed-of-cain/issue1/config.json'
	);
	return { props: { config } };
};

export default function SeedOfCainIssue1({ config }: Props) {
	return (
		<>
			<Head>
				<title>The Seed of Cain #1 | Psychopomp Comics</title>
			</Head>
			<IssueReader
				psychoReaderConfig={config}
				path='/comics/seed-of-cain/issue1'
				title='The Seed of Cain #1'
			/>
			<footer className='text-center'>
				<nav aria-label='Series'>
					<NoScrollLink href='/seed-of-cain'>
						← The Seed of Cain · Series
					</NoScrollLink>
				</nav>
			</footer>
		</>
	);
}
