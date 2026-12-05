import globals from 'globals';
import rootConfig from '../../eslint.config.mjs';

export default [
  ...rootConfig,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.es2024,
      },
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/*', '@/features/**', '../features/*', '../../features/*'],
              message: 'src/shared/ must not import from src/features/ (architecture boundary).',
            },
            {
              group: ['@/app/*', '@/app/**', '../app/*', '../../app/*'],
              message: 'src/shared/ must not import from src/app/ (architecture boundary).',
            },
          ],
        },
      ],
    },
  },
];
