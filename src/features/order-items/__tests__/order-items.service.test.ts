import { normalizeOrderItem } from "@/features/order-items/order-items.service";

describe("normalizeOrderItem", () => {
  it("converts decimal unitPrice and subtotal to cents", () => {
    const row = normalizeOrderItem({
      _id: "507f1f77bcf86cd799439011",
      orderId: "507f1f77bcf86cd799439012",
      productId: "507f1f77bcf86cd799439013",
      quantity: 2,
      unitPrice: 12.5,
      subtotal: 25,
    });
    expect(row.unitPriceCents).toBe(1250);
    expect(row.subtotalCents).toBe(2500);
    expect(row.quantity).toBe(2);
  });

  it("derives subtotal from quantity × unit when missing", () => {
    const row = normalizeOrderItem({
      _id: "507f1f77bcf86cd799439011",
      orderId: "507f1f77bcf86cd799439012",
      productId: "507f1f77bcf86cd799439013",
      quantity: 3,
      unitPrice: 10,
    });
    expect(row.subtotalCents).toBe(3000);
  });
});
