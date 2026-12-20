import { readFile, readdir } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { join } from "node:path";

import pMap from "p-map";
import type { z } from "zod";

const CONCURRENCY = Math.max(1, Math.floor(availableParallelism() / 2));

/** Read and validate every JSON file under a directory in sorted path order. */
export async function loadValidatedJSON<T>(dir: string, schema: z.ZodType<T>): Promise<T[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });

  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted((a, b) => a.localeCompare(b));

  const rows = await pMap(
    files,
    async (file) => {
      const text = await readFile(file, "utf8");
      const data = JSON.parse(text);
      const validated = schema.parse(data);

      return validated;
    },
    { concurrency: CONCURRENCY },
  );

  return rows;
}
