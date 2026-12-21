import { defineCommand as defineCittyCommand } from "citty";
import type {
  ArgDef,
  ArgsDef,
  BooleanArgDef,
  CommandContext,
  CommandDef,
  EnumArgDef,
  PositionalArgDef,
  StringArgDef,
} from "citty";
import { z } from "zod";

const ArgMetaSchema = z.object({
  alias: z.union([z.string(), z.array(z.string())]).optional(),
  description: z.string().optional(),
  valueHint: z.string().optional(),
});

/** Meta for boolean arguments, following citty `BooleanArgDef`. */
export const BooleanArgMetaSchema = ArgMetaSchema.extend({
  negativeDescription: z.string().optional(),
});

/** Meta for enum arguments, following citty `EnumArgDef`. */
export const EnumArgMetaSchema = ArgMetaSchema;

/** Meta for positional arguments, following citty `PositionalArgDef`. */
export const PositionalArgMetaSchema = ArgMetaSchema.omit({ alias: true }).extend({
  type: z.literal("positional"),
});

/** Meta for string arguments, following citty `StringArgDef`. */
export const StringArgMetaSchema = ArgMetaSchema;

const ArgDefaultSchema = z.union([z.boolean(), z.number(), z.string()]);

/** Zod schema describing the arguments of a command. */
export type CittyCommandArgs = z.ZodObject<z.ZodRawShape>;

/** Command context whose arguments are parsed and typed by the zod schema. */
export type CittyCommandContext<T extends CittyCommandArgs = CittyCommandArgs> = Omit<
  CommandContext,
  "args"
> & {
  args: z.output<T>;
};

/** Command definition accepted by `defineCommand`, with zod args instead of citty args. */
export type CittyCommandDef<T extends CittyCommandArgs = CittyCommandArgs> = Omit<
  CommandDef,
  "args" | "cleanup" | "run" | "setup"
> & {
  args: T;
  cleanup?: (context: CittyCommandContext<T>) => void | Promise<void>;
  run?: (context: CittyCommandContext<T>) => void | Promise<void>;
  setup?: (context: CittyCommandContext<T>) => void | Promise<void>;
};

type UnwrappedArg = {
  defaultValue?: z.output<typeof ArgDefaultSchema>;
  inner: z.core.$ZodType;
  meta: z.core.GlobalMeta;
  optional: boolean;
};

function unwrapArg(schema: z.core.$ZodType): UnwrappedArg {
  const meta = z.globalRegistry.get(schema) ?? {};

  if (schema instanceof z.ZodOptional) {
    const inner = unwrapArg(schema.unwrap());

    return { ...inner, meta: { ...inner.meta, ...meta }, optional: true };
  }

  if (schema instanceof z.ZodNullable) {
    const inner = unwrapArg(schema.unwrap());

    return { ...inner, meta: { ...inner.meta, ...meta } };
  }

  if (schema instanceof z.ZodDefault || schema instanceof z.ZodPrefault) {
    const inner = unwrapArg(schema.unwrap());
    const rawDefault = schema.def.defaultValue;
    const resolvedDefault = typeof rawDefault === "function" ? rawDefault() : rawDefault;
    const parsedDefault = ArgDefaultSchema.safeParse(resolvedDefault);
    const defaultValue = parsedDefault.success ? parsedDefault.data : inner.defaultValue;

    return {
      ...inner,
      defaultValue,
      meta: { ...inner.meta, ...meta },
      optional: true,
    };
  }

  return { inner: schema, meta, optional: false };
}

function toArgDef(field: z.core.$ZodType): ArgDef {
  const { defaultValue, inner, meta, optional } = unwrapArg(field);
  const positionalMeta = PositionalArgMetaSchema.safeParse(meta);

  if (positionalMeta.success) {
    const positionalArg: PositionalArgDef = {
      ...positionalMeta.data,
      required: !optional,
    };

    if (defaultValue !== undefined) {
      positionalArg.default = String(defaultValue);
    }

    return positionalArg;
  }

  if (inner instanceof z.ZodBoolean) {
    const booleanArg: BooleanArgDef = {
      ...BooleanArgMetaSchema.parse(meta),
      required: !optional,
      type: "boolean",
    };

    if (typeof defaultValue === "boolean") {
      booleanArg.default = defaultValue;
    }

    return booleanArg;
  }

  if (inner instanceof z.ZodEnum) {
    const options = inner.options.map((option) => String(option));
    const enumArg: EnumArgDef = {
      ...EnumArgMetaSchema.parse(meta),
      options,
      required: !optional,
      type: "enum",
    };

    if (defaultValue !== undefined) {
      const fallback = String(defaultValue);

      if (options.includes(fallback)) {
        enumArg.default = fallback;
      }
    }

    return enumArg;
  }

  const stringArg: StringArgDef = {
    ...StringArgMetaSchema.parse(meta),
    required: !optional,
    type: "string",
  };

  if (defaultValue !== undefined) {
    stringArg.default = String(defaultValue);
  }

  return stringArg;
}

function toArgsDef(schema: CittyCommandArgs): ArgsDef {
  const args: ArgsDef = {};

  for (const [name, field] of Object.entries(schema.shape)) {
    args[name] = toArgDef(field);
  }

  return args;
}

function parseContext<T extends CittyCommandArgs>(
  schema: T,
  context: CommandContext,
): CittyCommandContext<T> {
  const args = schema.parse(context.args);

  return { ...context, args };
}

/** Wrap citty's `defineCommand` with a zod schema for command arguments. */
export function defineCommand<T extends CittyCommandArgs>(def: CittyCommandDef<T>): CommandDef {
  const { args: schema, cleanup, run, setup, ...rest } = def;
  const command: CommandDef = defineCittyCommand({ ...rest, args: toArgsDef(schema) });

  if (cleanup !== undefined) {
    command.cleanup = (context): void | Promise<void> => cleanup(parseContext(schema, context));
  }
  if (run !== undefined) {
    command.run = (context): void | Promise<void> => run(parseContext(schema, context));
  }
  if (setup !== undefined) {
    command.setup = (context): void | Promise<void> => setup(parseContext(schema, context));
  }

  return command;
}
