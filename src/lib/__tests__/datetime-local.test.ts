import { toDatetimeLocalInput } from "@/lib/datetime-local";

describe("toDatetimeLocalInput", () => {
  it("returns empty string for missing or invalid iso", () => {
    expect(toDatetimeLocalInput(undefined)).toBe("");
    expect(toDatetimeLocalInput("invalid")).toBe("");
  });

  it("returns YYYY-MM-DDTHH:mm in local timezone", () => {
    const out = toDatetimeLocalInput("2024-06-15T14:30:00.000Z");
    expect(out).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });
});
