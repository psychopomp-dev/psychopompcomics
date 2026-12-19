import type { GetServerSideProps } from 'next';

export const DevRoutes: GetServerSideProps = async () => {
	if (process.env.NODE_ENV === 'production') {
		return {
			redirect: {
				permanent: false,
				destination: '/',
			},
		};
	}

	return { props: {} };
};
