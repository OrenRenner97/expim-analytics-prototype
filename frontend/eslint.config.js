import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

/** Mirror the architecture guard in the editor, including type-only imports. */
const blockedLayers = {
  pages: ['api'],
  components: ['api', 'hooks', 'pages'],
  hooks: ['pages', 'components'],
  api: ['pages', 'components', 'hooks'],
  lib: ['pages', 'components', 'hooks', 'api'],
};
const restrictions = Object.entries(blockedLayers).map(([layer, blocked]) => ({
  files: [`src/${layer}/**/*.{ts,tsx}`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          { regex: `(^|/)(${blocked.join('|')})(/|$)`, message: `Forbidden dependency from ${layer}.` },
          ...(['api', 'lib'].includes(layer)
            ? [
                {
                  regex: '^(react|react-dom|react-router-dom|@tanstack/react-query)(/|$)',
                  message: 'Keep this layer independent of React.',
                },
              ]
            : []),
        ],
      },
    ],
  },
}));

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, prettier],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-hooks/exhaustive-deps': 'error',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  ...restrictions,
);
