import _stringify from "canonical-json";

/** Serialize a value as canonical JSON with 2-space indentation and a trailing newline. */
export function stringify(value: unknown): string {
  return (_stringify(value, undefined, 2) || "") + "\n";
}
