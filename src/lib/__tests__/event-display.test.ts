import { formatEventDateTime, formatEventDateTimeRange } from "@/lib/event-display";

describe("formatEventDateTime", () => {
  it("returns em dash for missing or invalid iso", () => {
    expect(formatEventDateTime(undefined)).toBe("—");
    expect(formatEventDateTime("not-a-date")).toBe("—");
  });

  it("formats valid iso to locale string", () => {
    const s = formatEventDateTime("2024-03-15T12:00:00.000Z");
    expect(s).not.toBe("—");
    expect(s.length).toBeGreaterThan(4);
  });
});

describe("formatEventDateTimeRange", () => {
  it("returns start only when end missing", () => {
    const start = "2024-01-01T10:00:00.000Z";
    expect(formatEventDateTimeRange(start, undefined)).toBe(formatEventDateTime(start));
  });

  it("joins start and end with arrow", () => {
    const out = formatEventDateTimeRange("2024-01-01T10:00:00.000Z", "2024-01-02T10:00:00.000Z");
    expect(out).toContain("→");
  });
});
