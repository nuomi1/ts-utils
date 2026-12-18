/**
 * Return a shallow copy of `input` with a non-enumerable getter property computed from the copy.
 * The computed property is readable at runtime but omitted from JSON serialization.
 */
export function withComputedProperty<T extends object, K extends PropertyKey, V>(
  input: T,
  key: K,
  get: (input: T) => V,
): T & { readonly [P in K]: V } {
  // defineProperty cannot be expressed in the return type, so cast to the constructed shape
  const output = { ...input } as T & { readonly [P in K]: V };

  Object.defineProperty(output, key, {
    get: () => get(output),
  });

  return output;
}
