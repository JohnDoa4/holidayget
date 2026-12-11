import js from '@eslint/js';
import globals from 'globals';

const commonRules = {
  'comma-dangle': ['error', 'always-multiline'],
  indent: ['error', 2],
  'no-console': 'warn',
  'no-unused-vars': 'error',
  'prefer-const': 'error',
  quotes: ['error', 'single'],
};

export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['src/scripts/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.browser,
      sourceType: 'module',
    },
    rules: commonRules,
  },
  {
    files: [
      'vite.config.js',
      'vite/**/*.js',
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.node,
      sourceType: 'module',
    },
    rules: {
      ...commonRules,
      'no-console': 'off',
    },
  },
];
