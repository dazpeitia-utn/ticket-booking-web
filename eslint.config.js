import js from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const LAYERS = ['shared', 'entities', 'features', 'widgets', 'pages', 'app'];

// Each layer imports only from the layers below it. Slices of one layer cannot import each other.
const layerPolicies = LAYERS.slice(1).map((layer, index) => ({
  from: { element: { type: layer } },
  allow: { to: { element: { types: LAYERS.slice(0, index + 1) } } },
}));

export default defineConfig(
  globalIgnores([
    'dist',
    'coverage',
    'reports',
    'playwright-report',
    'test-results',
    '.stryker-tmp',
    'src/shared/api/schema.gen.ts',
  ]),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/consistent-type-definitions': 'off',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
    plugins: { boundaries },
    languageOptions: { globals: globals.browser },
    settings: {
      'import/resolver': { typescript: { project: './tsconfig.app.json' } },
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app' },
        ...['pages', 'widgets', 'features', 'entities'].map((type) => ({
          type,
          pattern: `src/${type}/*`,
        })),
        { type: 'shared', pattern: 'src/shared' },
      ],
    },
    rules: {
      // In components, `role` is a role of the app.
      'jsx-a11y/aria-role': ['error', { ignoreNonDOM: true }],
      'boundaries/dependencies': ['error', { default: 'disallow', policies: layerPolicies }],
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'Render text instead. Messages from the backend are not trusted HTML.',
        },
      ],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', 'tests/**'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
  {
    files: ['*.config.js', '*.config.mjs', 'scripts/**'],
    languageOptions: { globals: globals.node },
  },
);
