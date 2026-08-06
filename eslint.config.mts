import js from '@eslint/js'
import eslintConfigPrettier from 'eslint-config-prettier'
import perfectionist from 'eslint-plugin-perfectionist'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores([
    'dist/',
    'build/',
    'coverage/',
    'node_modules/',
    '*.log',
    '*.d.ts',
    '.env',
    '.env.*',
  ]),
  {
    extends: ['js/recommended'],
    files: ['**/*.{js,mjs,cjs,ts,mts,cts}'],
    languageOptions: { globals: globals.node },
    plugins: { js },
  },
  tseslint.configs.recommended,
  perfectionist.configs['recommended-natural'],
  eslintConfigPrettier,
  {
    // Scripts JS rodados pelo node (CommonJS, ex.: preinstall) usam require()
    files: ['scripts/**/*.js'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  {
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'consistent-return': 'error',
      'eol-last': ['error', 'always'],
      indent: 'off',
      'max-len': 'off',
      'no-control-regex': 'off',
      'no-fallthrough': 'error',
      'no-multiple-empty-lines': [
        'error',
        {
          max: 1,
          maxBOF: 0,
          maxEOF: 0,
        },
      ],
      'no-unreachable': 'error',
      'object-shorthand': ['error', 'always'],
      'perfectionist/sort-interfaces': 'warn',
      'perfectionist/sort-objects': 'warn',
      quotes: 'off',
      'require-await': 'error',
      semi: 'off',
    },
  },
])
