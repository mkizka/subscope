import plugin from "../plugins/did.js";

export const did = [
  { plugins: { did: plugin } },
  {
    files: ["**/src/**/*.ts"],
    ignores: ["**/*.test.ts", "**/*-test-utils.ts"],
    rules: {
      "did/no-string-did": "error",
    },
  },
];
