// jest.config.js
module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.js'],
  setupFilesAfterEnv: ['./src/__tests__/setup.js'],
  coverageDirectory: 'coverage',
  collectCoverageFrom: ['src/modules/**/*.js', 'src/utils/**/*.js'],
  testTimeout: 15000,
};
