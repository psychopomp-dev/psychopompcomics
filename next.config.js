const fs = require('node:fs');
const path = require('node:path');

const comicCdnOrigin =
	'https://psychopomp-comics-assets.sfo3.cdn.digitaloceanspaces.com';

function comicImageRedirects() {
	const publicDirectory = path.join(__dirname, 'public');
	return fs
		.readdirSync(publicDirectory, { withFileTypes: true })
		.flatMap((entry) => {
			if (!entry.isDirectory()) return [];
			const configPath = path.join(
				publicDirectory,
				entry.name,
				'issue1',
				'config.json'
			);
			if (!fs.existsSync(configPath)) return [];
			const { pages } = JSON.parse(fs.readFileSync(configPath, 'utf8'));
			const prefix = comicCdnOrigin + '/comics/' + entry.name + '/issue-1/';
			return pages
				.filter(({ imageUrl }) => imageUrl.startsWith(prefix))
				.map(({ imageUrl }) => ({
					source: '/' + entry.name + '/issue1/' + path.posix.basename(imageUrl),
					destination: imageUrl,
					permanent: false,
				}));
		});
}

const shouldAnalyzeBundles = process.env.ANALYZE === 'true';

let nextConfig = {
	images: {
		remotePatterns: [
			{
				protocol: 'https',
				hostname: 'via.placeholder.com',
			},
		],
	},
	async redirects() {
		return [
			...comicImageRedirects(),
			{ source: '/collectibles', destination: '/comics', permanent: true },
		];
	},
	reactStrictMode: true,
	compiler: {
		styledComponents: true,
	},
};

if (shouldAnalyzeBundles) {
	const withBundleAnalyzer = require('@next/bundle-analyzer')({
		enabled: process.env.ANALYZE === 'true',
	});
	nextConfig = withBundleAnalyzer(nextConfig);
}

module.exports = nextConfig;
