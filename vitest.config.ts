import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    environment: "jsdom",
    include: [
      "packages/**/*.test.{ts,tsx}",
      "apps/web/**/*.test.{ts,tsx}",
      "supabase/functions/**/*.test.ts",
    ],
    setupFiles: ["./scripts/test-setup.ts"],
  },
  resolve: {
    alias: {
      "@lendflow/react-ui/utils": new URL(
        "./packages/react-ui/src/utils.ts",
        import.meta.url,
      ).pathname,
    },
  },
});
