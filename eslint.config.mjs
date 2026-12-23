import next from 'eslint-config-next/core-web-vitals';
import ts from 'eslint-config-next/typescript';

const config = [
  { ignores: ['.next/**', 'legacy/**', 'node_modules/**', 'next-env.d.ts', 'test-results/**', 'playwright-report/**'] },
  ...next,
  ...ts,
  // User media is compressed in the browser before upload and served from storage;
  // routing it through the Node server's image optimiser would only cost CPU.
  { rules: { '@next/next/no-img-element': 'off' } },
];
export default config;
