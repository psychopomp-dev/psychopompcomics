import type { GetServerSideProps } from 'next';

export const getServerSideProps: GetServerSideProps = async ({ resolvedUrl }) =>
	({
		redirect: {
			destination: resolvedUrl.replace(
				/^\/soc-test(?=\?|$)/,
				'/comics/seed-of-cain/issue1'
			),
			permanent: false,
		},
	});

export default function SeedOfCainTestRedirect() {
	return null;
}
