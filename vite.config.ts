import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  plugins: [
    {
      name: "site-revision",
      transformIndexHtml(html) {
        return html.replace(
          "__SITE_REVISION__",
          process.env.GITHUB_SHA ?? "local",
        );
      },
    },
  ],
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith("/src/archive/intros.ts")) return "opening";
        },
      },
    },
  },
});
