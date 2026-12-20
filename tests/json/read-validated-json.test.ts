import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";
import { z } from "zod";

import { readValidatedJSON } from "../../src/json/read-validated-json.ts";

const ItemSchema = z.object({
  id: z.number(),
  name: z.string(),
});

test("readValidatedJSON rejects files that fail schema validation", async () => {
  const dir = await mkdtemp(join(tmpdir(), "read-validated-json-"));

  try {
    const filePath = join(dir, "bad.json");
    await writeFile(filePath, JSON.stringify({ id: "1", name: "bad" }));

    await expect(readValidatedJSON(filePath, ItemSchema)).rejects.toThrow(/expected number/);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
});

test("readValidatedJSON returns raw text and validated data", async () => {
  const dir = await mkdtemp(join(tmpdir(), "read-validated-json-"));

  try {
    const filePath = join(dir, "item.json");
    const text = '{"id":1,"name":"a"}';
    await writeFile(filePath, text);

    expect(await readValidatedJSON(filePath, ItemSchema)).toEqual({
      text,
      validated: { id: 1, name: "a" },
    });
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
});
