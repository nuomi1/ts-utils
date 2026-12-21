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
    entry: {
      "async/index": "src/async/index.ts",
      "citty/index": "src/citty/index.ts",
      "collection/index": "src/collection/index.ts",
      "crypto/index": "src/crypto/index.ts",
      index: "src/index.ts",
      "json/index": "src/json/index.ts",
      "notion/index": "src/notion/index.ts",
      "object/index": "src/object/index.ts",
    },
    exports: true,
    sourcemap: true,
  },
  staged: {
    "*": "vp check --fix",
  },
});
