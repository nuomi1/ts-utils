import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

import type { z } from "zod";

/** Read and validate every JSON file under a directory in sorted path order. */
export async function loadValidatedJSON<T>(dir: string, schema: z.ZodType<T>): Promise<T[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });

  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted((a, b) => a.localeCompare(b));

  const tasks = files.map(async (file) => {
    const text = await readFile(file, "utf8");
    const data = JSON.parse(text);
    return schema.parse(data);
  });

  const rows = await Promise.all(tasks);

  return rows;
}
