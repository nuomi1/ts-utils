#!/usr/bin/env node
import { execFile } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { promisify } from "node:util";

import { runMain } from "citty";
import { z } from "zod";

import { defineCommand } from "@/src/citty/define-command.ts";
import { stringify } from "@/src/json/canonical-json.ts";

const MAX_BUFFER = 10 * 1024 * 1024;

const execFileAsync = promisify(execFile);

const JobSchema = z.enum(["a-share"]);

const SymbolSchema = z.object({
  asset_type: JobSchema,
  currency: z.string(),
  end_date: z.string().nullable(),
  exchange: z.enum(["SH", "SZ", "BJ"]),
  last_delivery_date: z.string().nullable(),
  last_trade_date: z.string().nullable(),
  list_date: z.string().nullable(),
  name: z.string(),
  thscode: z.string(),
  ticker: z.string(),
});

const SymbolListResponseSchema = z.object({
  command: z.literal("symbol.list"),
  data: z.object({
    item: z.array(SymbolSchema),
    timestamp: z.number(),
  }),
  meta: z.object({
    count: z.number(),
    request_id: z.string(),
    schema_version: z.string(),
    source: z.string(),
    truncated: z.boolean(),
  }),
  ok: z.literal(true),
});

type Job = z.infer<typeof JobSchema>;
type Symbol = z.infer<typeof SymbolSchema>;
type SymbolListResponse = z.infer<typeof SymbolListResponseSchema>;

async function downloadSymbolList(job: Job): Promise<SymbolListResponse> {
  const { stdout } = await execFileAsync(
    "hithink-finance",
    ["symbol", "list", "--asset-type", job, "--limit", "10000"],
    { maxBuffer: MAX_BUFFER },
  );
  const data = JSON.parse(stdout);
  const response = SymbolListResponseSchema.parse(data);

  return response;
}

async function writeSymbolFiles(job: Job, symbols: Symbol[]): Promise<void> {
  const sortedSymbols = symbols.toSorted((a, b) => a.thscode.localeCompare(b.thscode));
  const groups = new Map<string, Symbol[]>();

  for (const symbol of sortedSymbols) {
    const prefix = symbol.ticker.slice(0, 3);
    const group = groups.get(prefix);

    if (group === undefined) {
      groups.set(prefix, [symbol]);
    } else {
      group.push(symbol);
    }
  }

  const outputDir = resolve("data", "jsons", "finance", "symbol", job);
  await mkdir(outputDir, { recursive: true });

  const entries = [...groups.entries()].toSorted(([a], [b]) => a.localeCompare(b));
  const writes = entries.map(async ([prefix, group]) => {
    const filePath = resolve(outputDir, `${prefix}.json`);
    await writeFile(filePath, stringify(group));
  });

  await Promise.all(writes);
}

const main = defineCommand({
  args: z.object({
    job: JobSchema.meta({
      description: "Download job, mapped to hithink-finance --asset-type",
      type: "positional",
    }),
  }),
  meta: {
    description: "Download finance symbol list data",
    name: "download-finance-symbols",
  },
  async run({ args }) {
    const response = await downloadSymbolList(args.job);
    await writeSymbolFiles(args.job, response.data.item);
  },
});

await runMain(main);
