import { readdir } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { join } from "node:path";

import pMap from "p-map";
import type { z } from "zod";

import { readValidatedJSON } from "./read-validated-json.ts";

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
      const { validated } = await readValidatedJSON(file, schema);

      return validated;
    },
    { concurrency: CONCURRENCY },
  );

  return rows;
}
