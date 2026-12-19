import IssueReader from '../../../components/comicReader/IssueReader';
import PsychoReaderConfig from '../../../components/comicReader/PsychoReaderConfig';
import type { IConfig } from '../../../components/comicReader/IConfig';

export async function getServerSideProps() {
	const psychoReaderConfig = await PsychoReaderConfig(
		'public/the-pilgrim/issue1/config.json'
	);
	return {
		props: {
			psychoReaderConfig: JSON.parse(JSON.stringify(psychoReaderConfig)),
		},
	};
}
export default function Issue({
	psychoReaderConfig,
}: {
	psychoReaderConfig: IConfig;
}) {
	return (
		<IssueReader
			psychoReaderConfig={psychoReaderConfig}
			path='/comics/the-pilgrim/issue1'
			title='The Pilgrim #1'
		/>
	);
}
