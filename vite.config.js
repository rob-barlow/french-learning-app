import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Which language this build teaches: VITE_LANG=fr|it|es (default fr). The app imports it as
// `@language`, so only that language's verb data is bundled. See src/languages/README.md.
const code = process.env.VITE_LANG || "fr";
const { default: meta } = await import(`./src/languages/${code}/meta.js`);

export default defineConfig({
  plugins: [
    react(),
    {
      // The page title in the HTML itself (what link previews and the tab show before any script runs).
      name: "language-title",
      transformIndexHtml: html => html.replace(/<title>.*<\/title>/, `<title>${meta.title} — ${meta.tagline}</title>`),
    },
  ],
  base: "./", // relative paths so dist/ can be hosted from any sub-path
  build: { outDir: "dist" },
  resolve: {
    alias: {
      "@language": fileURLToPath(new URL(`./src/languages/${code}/index.js`, import.meta.url)),
    },
  },
});
