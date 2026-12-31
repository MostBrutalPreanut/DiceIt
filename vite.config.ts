import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

/** One self-contained HTML file: it runs from GitHub Pages, from an artifact, or from a double click. */
export default defineConfig({
  base: "./",
  plugins: [viteSingleFile()],
  build: { target: "es2022", assetsInlineLimit: 1e8, chunkSizeWarningLimit: 4000 },
});
