module.exports = {
  testEnvironment: "node",
  setupFiles: ["<rootDir>/tests/setup-env.js"],

  roots: ["<rootDir>/tests"],

  testMatch: ["**/*.test.js"],

  clearMocks: true,
  restoreMocks: true,

  collectCoverage: true,

  collectCoverageFrom: [
    "dist/**/*.js",
    "!dist/server.js",
    "!dist/scripts/**"
  ],

  coverageProvider: "v8",

  coverageDirectory: "coverage",

  coverageReporters: [
    "text",
    "html",
    "lcov"
  ],

  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  },

  maxWorkers: 1,

  verbose: true
};
