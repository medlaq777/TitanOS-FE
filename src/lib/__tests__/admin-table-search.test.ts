import { matchesAdminSearch } from "@/lib/admin-table-search";

describe("matchesAdminSearch", () => {
  it("returns true for empty query", () => {
    expect(matchesAdminSearch("", "hello", 42)).toBe(true);
    expect(matchesAdminSearch("   ", "x")).toBe(true);
  });

  it("matches case-insensitively across fields", () => {
    expect(matchesAdminSearch("foo", "bar", "FOObaz")).toBe(true);
  });

  it("returns false when no field matches", () => {
    expect(matchesAdminSearch("zzz", "a", "b", null, undefined)).toBe(false);
  });

  it("coerces numbers and booleans to string", () => {
    expect(matchesAdminSearch("42", 100, 42)).toBe(true);
    expect(matchesAdminSearch("true", false, true)).toBe(true);
  });
});
