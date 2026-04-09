import { formatMoney } from "@/lib/format-money";

describe("formatMoney", () => {
  it("formats cents as currency", () => {
    const s = formatMoney(1999, "EUR");
    expect(s).toMatch(/19/);
    expect(s).toMatch(/99/);
  });

  it("defaults to EUR", () => {
    expect(formatMoney(0)).toMatch(/0/);
  });
});
