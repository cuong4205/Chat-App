module.exports = {
  parser: '@typescript-eslint/parser',
  extends: [
    'plugin:@typescript-eslint/recommended',
    'plugin:prettier/recommended', // Tích hợp Prettier vào ESLint
  ],
  plugins: ['@typescript-eslint/eslint-plugin'],
  root: true,
  env: {
    node: true,
    jest: true,
  },
  ignorePatterns: ['.eslintrc.js', 'node_modules', 'dist'],
  rules: {
    '@typescript-eslint/interface-name-prefix': 'off',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-explicit-any': 'warn', // Cảnh báo thay vì chặn hoàn toàn
    'no-unused-vars': 'off',
    '@typescript-eslint/no-unused-vars': ['error', { "argsIgnorePattern": "^_" }], // Cho phép biến có tiền tố _
    'prettier/prettier': ['error', {}, { usePrettierrc: true }],
  },
};