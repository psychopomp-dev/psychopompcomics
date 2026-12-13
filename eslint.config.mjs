import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [
	...nextVitals,
	{ ignores: ['coverage/**'] },
	{ rules: { 'react/self-closing-comp': 'error' } },
];

export default config;
