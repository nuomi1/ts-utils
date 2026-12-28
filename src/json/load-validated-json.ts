import { readdir } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { join } from "node:path";

import pMap from "p-map";
import type { z } from "zod";

import { readValidatedJSON } from "@/src/json/read-validated-json.ts";

const CONCURRENCY = Math.max(1, Math.floor(availableParallelism() / 2));

/** Read and validate every JSON file under a directory in sorted path order. */
export async function loadValidatedJSON<T>(dirPath: string, schema: z.ZodType<T>): Promise<T[]> {
  const entries = await readdir(dirPath, { recursive: true, withFileTypes: true });

  const filePaths = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted((a, b) => a.localeCompare(b));

  const rows = await pMap(
    filePaths,
    async (filePath) => {
      const { validated } = await readValidatedJSON(filePath, schema);

      return validated;
    },
    { concurrency: CONCURRENCY },
  );

  return rows;
}
