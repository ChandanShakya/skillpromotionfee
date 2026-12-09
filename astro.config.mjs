// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://skillpromotionfee.chandanshakya.com.np",
  compressHTML: true,
  build: { inlineStylesheets: "always" },
  vite: { build: { assetsInlineLimit: 100000, cssCodeSplit: false } },
});
