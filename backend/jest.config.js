export default {
  testEnvironment: 'node',
  maxWorkers: 1,
  setupFiles: ['<rootDir>/tests/setup.js'],
  testMatch: ['**/tests/**/*.test.js'],
  testTimeout: 15000,
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js',
    '!src/scripts/**',
    '!src/config/database.js',
  ],
  coverageThreshold: {
    global: {
      statements: 90,
      functions: 90,
      lines: 90,
    },
    './src/services/**/*.js': {
      statements: 90,
      functions: 90,
      lines: 90,
    },
    './src/controllers/**/*.js': {
      statements: 90,
      functions: 90,
      lines: 90,
    },
    './src/middleware/**/*.js': {
      statements: 90,
      functions: 90,
      lines: 90,
    },
  },
};
