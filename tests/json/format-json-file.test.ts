import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";
import { z } from "zod";

import { formatJSONFile } from "../../src/json/format-json-file.ts";

const ItemSchema = z.object({
  id: z.number(),
  name: z.string(),
});

test("formatJSONFile rewrites non-canonical JSON", async () => {
  const dir = await mkdtemp(join(tmpdir(), "format-json-file-"));

  try {
    const filePath = join(dir, "item.json");
    await writeFile(filePath, JSON.stringify({ id: 1, name: "a" }));

    const changed = await formatJSONFile(filePath, ItemSchema);

    expect(changed).toBe(true);
    expect(await readFile(filePath, "utf8")).toBe('{\n  "id": 1,\n  "name": "a"\n}\n');
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
});

test("formatJSONFile leaves canonical JSON untouched", async () => {
  const dir = await mkdtemp(join(tmpdir(), "format-json-file-"));

  try {
    const filePath = join(dir, "item.json");
    const original = '{\n  "id": 1,\n  "name": "a"\n}\n';
    await writeFile(filePath, original);

    const changed = await formatJSONFile(filePath, ItemSchema);

    expect(changed).toBe(false);
    expect(await readFile(filePath, "utf8")).toBe(original);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
});

test("formatJSONFile rejects files that fail schema validation without modifying them", async () => {
  const dir = await mkdtemp(join(tmpdir(), "format-json-file-"));

  try {
    const filePath = join(dir, "item.json");
    const original = JSON.stringify({ id: "1", name: "bad" });
    await writeFile(filePath, original);

    await expect(formatJSONFile(filePath, ItemSchema)).rejects.toThrow(/expected number/);
    expect(await readFile(filePath, "utf8")).toBe(original);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
});
