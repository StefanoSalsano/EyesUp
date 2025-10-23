// eslint.config.mjs
import nx from '@nx/eslint-plugin';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import tailwind from 'eslint-plugin-tailwindcss';
import prettier from 'eslint-config-prettier';

export default [
  // Ignora output e file generati
  {
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      '**/node_modules/**',
      '**/vite.config.*.timestamp*',
      '**/vitest.config.*.timestamp*',
    ],
  },

  // Preset Nx + JS base
  ...nx.configs['flat/base'],
  js.configs.recommended,
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],

  // Preset consigliati per React, a11y e Tailwind
  react.configs.recommended,
  jsxA11y.configs.recommended,
  tailwind.configs.recommended,

  // Prettier SEMPRE dopo i preset per spegnere i conflitti di stile
  prettier,

  // Regole/profilo comune per i file del progetto
  {
    files: ['**/*.{ts,tsx,js,jsx,cjs,mjs,cts,mts}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        // Se vuoi il type-aware linting, punta ai tsconfig:
        // project: ['./tsconfig.json'],
      },
    },
    plugins: {
      // Registriamo i plugin che usiamo nelle rules
      react,
      'react-hooks': reactHooks,
      'jsx-a11y': jsxA11y,
      tailwind,
    },
    settings: {
      react: { version: 'detect' },
      tailwindcss: { callees: ['clsx', 'classnames', 'ctl'] },
    },
    rules: {
      // Regola Nx originale
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?[jt]s$'],
          depConstraints: [{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }],
        },
      ],

      // Dalla tua .eslintrc.json
      'react/react-in-jsx-scope': 'off',
      'tailwindcss/classnames-order': 'off', // l’ordinamento lo fa Prettier
      'import/order': [
        'warn',
        {
          groups: ['builtin', 'external', 'internal', ['parent', 'sibling', 'index']],
          'newlines-between': 'always',
        },
      ],

      // Hooks
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
];
