import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "server/**/*.test.ts"],
    clearMocks: true,
    // The machine that checks each version is about four times slower than a laptop:
    // whole flows of two devices need more than the usual 5 seconds there.
    testTimeout: 20_000,
  },
});
