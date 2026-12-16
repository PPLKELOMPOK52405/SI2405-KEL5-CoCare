import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypeScript from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  {
    // The existing client application intentionally hydrates and fetches data
    // from effects. Keep the recommended Next.js rules while opting out of
    // React Compiler migration rules that are not yet adopted in this project.
    rules: {
      'react-hooks/immutability': 'off',
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'node_modules/**',
    'next-env.d.ts',
    'data/**',
    'public/app.js',
    'src/js/app.js',
    'test/selenium/**',
  ]),
]);
