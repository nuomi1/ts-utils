import { fmt, lint } from "@nuomi1/config";
import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt,
  lint,
  pack: {
    deps: {
      resolveDepSubpath: true,
    },
    dts: true,
    exports: true,
    sourcemap: true,
  },
  staged: {
    "*": "vp check --fix",
  },
});
