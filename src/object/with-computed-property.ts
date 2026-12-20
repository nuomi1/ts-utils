/**
 * Return a shallow copy of `input` with a non-enumerable getter property computed from the copy.
 * The computed property is readable at runtime but omitted from JSON serialization.
 */
export function withComputedProperty<T extends object, K extends PropertyKey, V>(
  input: T,
  key: K,
  get: (input: T) => V,
): T & { readonly [P in K]: V } {
  const output: T = { ...input };
  defineComputedProperty(output, key, get);

  return output;
}

function defineComputedProperty<T extends object, K extends PropertyKey, V>(
  target: T,
  key: K,
  get: (input: T) => V,
): asserts target is T & { readonly [P in K]: V } {
  Object.defineProperty(target, key, {
    get: () => get(target),
  });
}
