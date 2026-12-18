import { readFile, writeFile } from "node:fs/promises";

import type { z } from "zod";

import { stringify } from "./canonical-json.ts";

/**
 * Parse a JSON file with the given schema and rewrite it as canonical JSON only when the content
 * changes.
 */
export async function formatJSONFile<T>(filePath: string, schema: z.ZodType<T>): Promise<boolean> {
  const text = await readFile(filePath, "utf8");
  const data = JSON.parse(text);
  const validated = schema.parse(data);
  const canonical = stringify(validated);

  if (canonical === text) {
    return false;
  }

  await writeFile(filePath, canonical);

  return true;
}
