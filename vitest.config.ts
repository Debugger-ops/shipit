import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname),
      // Tests use node:sqlite instead of the native better-sqlite3 build.
      "better-sqlite3": path.resolve(__dirname, "tests/helpers/sqlite-shim.ts"),
    },
  },
  test: { include: ["tests/**/*.test.ts"], environment: "node" },
});
