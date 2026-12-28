import { writeFile } from "node:fs/promises";

import type { z } from "zod";

import { stringify } from "@/src/json/canonical-json.ts";
import { readValidatedJSON } from "@/src/json/read-validated-json.ts";

/**
 * Parse a JSON file with the given schema and rewrite it as canonical JSON only when the content
 * changes.
 */
export async function formatJSONFile<T>(filePath: string, schema: z.ZodType<T>): Promise<boolean> {
  const { text, validated } = await readValidatedJSON(filePath, schema);
  const canonical = stringify(validated);

  if (canonical === text) {
    return false;
  }

  await writeFile(filePath, canonical);

  return true;
}
