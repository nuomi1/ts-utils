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
      "async/sleep": "src/async/sleep.ts",
      "citty/define-command": "src/citty/define-command.ts",
      "citty/index": "src/citty/index.ts",
      "collection/index": "src/collection/index.ts",
      "collection/to-sorted-map": "src/collection/to-sorted-map.ts",
      "crypto/index": "src/crypto/index.ts",
      "crypto/sha256": "src/crypto/sha256.ts",
      "finance/index": "src/finance/index.ts",
      "finance/security-code": "src/finance/security-code.ts",
      index: "src/index.ts",
      "json/canonical-json": "src/json/canonical-json.ts",
      "json/format-json-file": "src/json/format-json-file.ts",
      "json/index": "src/json/index.ts",
      "json/load-validated-json": "src/json/load-validated-json.ts",
      "json/read-validated-json": "src/json/read-validated-json.ts",
      "notion/database": "src/notion/database.ts",
      "notion/index": "src/notion/index.ts",
      "notion/page-data": "src/notion/page-data.ts",
      "notion/property": "src/notion/property.ts",
      "object/index": "src/object/index.ts",
      "object/with-computed-property": "src/object/with-computed-property.ts",
      "scripts/validate-data-source": "scripts/validate-data-source.ts",
    },
    exports: {
      bin: {
        "validate-data-source": "scripts/validate-data-source.ts",
      },
      exclude: ["scripts/validate-data-source"],
    },
    sourcemap: true,
    unbundle: true,
  },
  resolve: {
    alias: {
      "@": import.meta.dirname,
    },
  },
  staged: {
    "*": "vp check --fix",
  },
});
