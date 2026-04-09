import { coerceArray } from "@/lib/coerce-api";

describe("coerceArray", () => {
  it("returns the same array when payload is an array", () => {
    const arr = [{ id: 1 }, { id: 2 }];
    expect(coerceArray(arr)).toBe(arr);
  });

  it("unwraps items from a wrapped object", () => {
    expect(coerceArray({ items: [1, 2] })).toEqual([1, 2]);
  });

  it("unwraps results from a wrapped object", () => {
    expect(coerceArray({ results: ["a"] })).toEqual(["a"]);
  });

  it("unwraps data from a wrapped object", () => {
    expect(coerceArray({ data: [{ x: 1 }] })).toEqual([{ x: 1 }]);
  });

  it("returns empty array for null/undefined", () => {
    expect(coerceArray(null)).toEqual([]);
    expect(coerceArray(undefined)).toEqual([]);
  });

  it("returns empty array for primitives", () => {
    expect(coerceArray("x")).toEqual([]);
    expect(coerceArray(42)).toEqual([]);
  });
});
