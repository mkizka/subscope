import { config } from "@repo/eslint-config";

export default [
  ...config,
  {
    rules: {
      "did/no-string-did": "off",
    },
  },
];
