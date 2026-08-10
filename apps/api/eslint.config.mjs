import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'eslint.config.mjs', 'jest.config.js'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      parserOptions: { ecmaVersion: 2023, sourceType: 'module' },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      // `consistent-type-imports` fica DESLIGADO de propósito: com
      // `emitDecoratorMetadata`, um provider usado apenas como tipo de
      // parâmetro no construtor (ex.: ConfigService) ainda precisa do import
      // em runtime para o Nest resolver a injeção. A regra marcaria esses
      // imports como type-only e o `--fix` quebraria o DI silenciosamente.
    },
  },
  {
    files: ['**/*.spec.ts', 'test/**/*.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
);
