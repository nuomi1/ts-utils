import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";
import { z } from "zod";

import { loadValidatedJSON } from "../../src/json/load-validated-json.ts";

const ItemSchema = z.object({
  id: z.number(),
  name: z.string(),
});

test("loadValidatedJSON loads JSON files recursively in sorted path order", async () => {
  const dir = await mkdtemp(join(tmpdir(), "load-validated-"));

  try {
    await mkdir(join(dir, "nested"), { recursive: true });
    await writeFile(join(dir, "nested", "b.json"), JSON.stringify({ id: 2, name: "b" }));
    await writeFile(join(dir, "a.json"), JSON.stringify({ id: 1, name: "a" }));
    await writeFile(join(dir, "note.txt"), "ignored");

    const rows = await loadValidatedJSON(dir, ItemSchema);

    expect(rows).toEqual([
      { id: 1, name: "a" },
      { id: 2, name: "b" },
    ]);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
});

test("loadValidatedJSON rejects files that fail schema validation", async () => {
  const dir = await mkdtemp(join(tmpdir(), "load-validated-"));

  try {
    await writeFile(join(dir, "bad.json"), JSON.stringify({ id: "1", name: "bad" }));

    await expect(loadValidatedJSON(dir, ItemSchema)).rejects.toThrow(/expected number/);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
});

test("loadValidatedJSON returns an empty array when the directory has no JSON files", async () => {
  const dir = await mkdtemp(join(tmpdir(), "load-validated-"));

  try {
    expect(await loadValidatedJSON(dir, ItemSchema)).toEqual([]);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
});
