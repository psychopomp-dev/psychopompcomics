import IssueReader from '../../../components/comicReader/IssueReader';
import PsychoReaderConfig from '../../../components/comicReader/PsychoReaderConfig';
import type { IConfig } from '../../../components/comicReader/IConfig';

export async function getServerSideProps() {
	const psychoReaderConfig = await PsychoReaderConfig(
		'public/shoebox/issue1/config.json'
	);
	return { props: { psychoReaderConfig } };
}

export default function Shoebox({
	psychoReaderConfig,
}: {
	psychoReaderConfig: IConfig;
}) {
	return (
		<IssueReader
			path='/comics/shoebox/issue1'
			psychoReaderConfig={psychoReaderConfig}
			title='Shoebox #1'
		/>
	);
}
