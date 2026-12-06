import js from '@eslint/js'
import html from 'eslint-plugin-html'
import globals from 'globals'

// Pages share globals across <script> tags and files (db and esc from js/client.js,
// helpers from js/prelab.js and js/quiz.js) and call functions from onclick="...",
// so no-undef and no-unused-vars would mostly report false alarms here.
export default [
  { ignores: ['node_modules/'] },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.html'],
    plugins: { html },
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: { ...globals.browser, supabase: 'readonly' },
    },
    rules: {
      'no-undef': 'off',
      'no-unused-vars': 'off',
      'no-redeclare': 'off',
      eqeqeq: ['error', 'smart'],
      'no-var': 'error',
    },
  },
  {
    files: ['eslint.config.js', 'tests/**/*.js'],
    languageOptions: { sourceType: 'module', globals: { ...globals.node } },
  },
]
