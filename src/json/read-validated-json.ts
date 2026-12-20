import { readFile } from "node:fs/promises";

import type { z } from "zod";

/** Read a JSON file and return its raw text alongside the schema-validated data. */
export async function readValidatedJSON<T>(
  filePath: string,
  schema: z.ZodType<T>,
): Promise<{ text: string; validated: T }> {
  const text = await readFile(filePath, "utf8");
  const data = JSON.parse(text);
  const validated = schema.parse(data);

  return { text, validated };
}
