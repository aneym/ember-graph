import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/test/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@embergraph/core": fileURLToPath(new URL("./packages/core/src/index.ts", import.meta.url)),
      "@embergraph/render": fileURLToPath(new URL("./packages/render/src/index.ts", import.meta.url)),
    },
  },
});
