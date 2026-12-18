import { createRequire } from 'node:module';
import nextVitals from 'eslint-config-next/core-web-vitals';

const require = createRequire(import.meta.url);
const jsxA11y = require(
	require.resolve('eslint-plugin-jsx-a11y', {
		paths: [require.resolve('eslint-config-next/core-web-vitals')],
	})
);

const config = [
	...nextVitals,
	{
		files: ['**/*.{js,jsx,mjs,ts,tsx,mts,cts}'],
		rules: {
			...jsxA11y.flatConfigs.recommended.rules,
			'jsx-a11y/alt-text': [
				'error',
				{
					elements: ['img'],
					img: ['Image'],
				},
			],
			'react/self-closing-comp': 'error',
		},
	},
	{ ignores: ['coverage/**', 'playwright-report/**', 'test-results/**'] },
];

export default config;
