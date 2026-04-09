import {
  compareText,
  compareNum,
  compareBool,
  compareIsoDate,
  sortRows,
} from "@/lib/sort-utils";

describe("compareText", () => {
  it("sorts case-insensitively", () => {
    expect(compareText("b", "a")).toBeGreaterThan(0);
    expect(compareText("A", "b")).toBeLessThan(0);
  });

  it("treats undefined/null as empty", () => {
    expect(compareText(undefined, "")).toBe(0);
  });
});

describe("compareNum", () => {
  it("compares finite numbers", () => {
    expect(compareNum(1, 2)).toBe(-1);
    expect(compareNum(undefined, 1)).toBe(-1);
  });
});

describe("compareBool", () => {
  it("orders true after false", () => {
    expect(compareBool(true, false)).toBe(1);
  });
});

describe("compareIsoDate", () => {
  it("orders earlier dates first", () => {
    expect(compareIsoDate("2024-01-01T00:00:00.000Z", "2025-01-01T00:00:00.000Z")).toBeLessThan(0);
  });
});

describe("sortRows", () => {
  type Row = { name: string; n: number };
  const rows: Row[] = [
    { name: "b", n: 2 },
    { name: "a", n: 1 },
  ];

  it("returns a copy when sortKey is null", () => {
    const out = sortRows(rows, null, "asc", { name: (a, b) => compareText(a.name, b.name) });
    expect(out).not.toBe(rows);
    expect(out).toEqual(rows);
  });

  it("sorts by key when provided", () => {
    const out = sortRows(rows, "name", "asc", { name: (a, b) => compareText(a.name, b.name) });
    expect(out.map((r) => r.name)).toEqual(["a", "b"]);
  });

  it("reverses when dir is desc", () => {
    const out = sortRows(rows, "name", "desc", { name: (a, b) => compareText(a.name, b.name) });
    expect(out.map((r) => r.name)).toEqual(["b", "a"]);
  });
});
