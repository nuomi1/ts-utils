import { runCommand } from "citty";
import type { BooleanArgDef, EnumArgDef, PositionalArgDef } from "citty";
import { expect, test } from "vite-plus/test";
import { z } from "zod";

import { defineCommand } from "../../src/citty/define-command.ts";

test("defineCommand maps zod schema and meta to citty args", () => {
  const command = defineCommand({
    args: z.object({
      format: z
        .enum(["json", "text"])
        .default("json")
        .meta({
          alias: "f",
          description: "output format",
        } as EnumArgDef),
      issuer: z.enum(["南山", "福田"]).meta({
        type: "positional",
        valueHint: "南山",
      } as PositionalArgDef),
      verbose: z
        .boolean()
        .optional()
        .meta({
          negativeDescription: "disable verbose",
        } as BooleanArgDef),
      year: z.coerce
        .number()
        .int()
        .meta({
          description: "year",
          type: "positional",
        } as PositionalArgDef),
    }),
    meta: { name: "demo" },
  });

  expect(command.args).toEqual({
    format: {
      alias: "f",
      default: "json",
      description: "output format",
      options: ["json", "text"],
      required: false,
      type: "enum",
    },
    issuer: {
      required: true,
      type: "positional",
      valueHint: "南山",
    },
    verbose: {
      negativeDescription: "disable verbose",
      required: false,
      type: "boolean",
    },
    year: {
      description: "year",
      required: true,
      type: "positional",
    },
  });
});

test("defineCommand passes parsed args to run, setup and cleanup", async () => {
  const calls: string[] = [];
  const command = defineCommand({
    args: z.object({
      count: z.coerce.number().int().default(1),
    }),
    cleanup({ args }): void {
      calls.push(`cleanup:${args.count}`);
    },
    run({ args }): void {
      calls.push(`run:${args.count}`);
    },
    setup({ args }): void {
      calls.push(`setup:${args.count}`);
    },
  });

  await runCommand(command, { rawArgs: ["--count", "3"] });

  expect(calls).toEqual(["setup:3", "run:3", "cleanup:3"]);
});

test("defineCommand rejects args that fail citty or zod validation", async () => {
  const command = defineCommand({
    args: z.object({
      format: z.enum(["json", "text"]).default("json"),
      year: z.coerce
        .number()
        .int()
        .meta({
          type: "positional",
        } as PositionalArgDef),
    }),
    run(): void {},
  });

  await expect(runCommand(command, { rawArgs: ["--format", "xml", "2026"] })).rejects.toThrow(
    /Invalid value for argument/,
  );
  await expect(runCommand(command, { rawArgs: ["abc"] })).rejects.toThrow(/expected number/);
});
