import { defineConfig } from "vite";

export default defineConfig({
  base: "./", // relative paths so dist/ can be hosted from any sub-path
  build: { outDir: "dist" },
});
