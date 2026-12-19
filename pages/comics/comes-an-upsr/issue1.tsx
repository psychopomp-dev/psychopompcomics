import IssueReader from '../../../components/comicReader/IssueReader';
import PsychoReaderConfig from '../../../components/comicReader/PsychoReaderConfig';
import type { IConfig } from '../../../components/comicReader/IConfig';

export async function getServerSideProps() {
	const psychoReaderConfig = await PsychoReaderConfig(
		'public/comes-an-upsr/issue1/config.json'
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
			path='/comics/comes-an-upsr/issue1'
			title='Comes an Upsr #1'
		/>
	);
}
