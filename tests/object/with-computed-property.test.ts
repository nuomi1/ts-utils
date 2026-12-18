import { expect, test } from "vite-plus/test";

import { withComputedProperty } from "../../src/object/with-computed-property.ts";

test("withComputedProperty computes the value from the copied object", () => {
  const result = withComputedProperty({ a: 1, b: 2 }, "sum", (self) => self.a + self.b);

  expect(result.sum).toBe(3);
});

test("withComputedProperty defines a non-enumerable lazy getter", () => {
  const result = withComputedProperty({ a: 1, b: 2 }, "sum", (self) => self.a + self.b);

  expect(Object.keys(result)).not.toContain("sum");

  const descriptor = Object.getOwnPropertyDescriptor(result, "sum");
  expect(descriptor).toMatchObject({ configurable: false, enumerable: false });
  expect(typeof descriptor?.get).toBe("function");
});

test("withComputedProperty reflects later mutation of the copy", () => {
  const result = withComputedProperty({ a: 1, b: 2 }, "sum", (self) => self.a + self.b);

  result.a = 10;

  expect(result.sum).toBe(12);
});

test("withComputedProperty does not mutate the input object", () => {
  const input = { a: 1 };
  const result = withComputedProperty(input, "computed", () => 1);

  expect(result).not.toBe(input);
  expect(input).toEqual({ a: 1 });
  expect(Object.keys(input)).not.toContain("computed");
});

test("withComputedProperty omits the computed property from JSON serialization", () => {
  const result = withComputedProperty({ a: 1 }, "computed", (self) => self.a + 1);

  expect(JSON.stringify(result)).not.toContain("computed");
});
