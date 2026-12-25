import { unitConfig } from "@repo/vitest";
import { defineProject, mergeConfig } from "vitest/config";

export default mergeConfig(
  unitConfig,
  defineProject({
    resolve: { tsconfigPaths: true },
    test: {
      name: "web:unit",
      include: ["app/server/**/*.test.ts"],
    },
  }),
);
