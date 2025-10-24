// eslint.config.mjs
import nx from '@nx/eslint-plugin';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default [
  // ignora output e deps
  { ignores: ['**/dist/**', '**/build/**', '**/coverage/**', '**/node_modules/**'] },

  // preset flat di base
  ...nx.configs['flat/base'],
  js.configs.recommended,
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],

  // spegne tutto ciò che confligge con Prettier
  prettier,

  // profilo minimo TS/JS
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    },
    rules: {
      '@nx/enforce-module-boundaries': 'error',
    },
  },
];
