import { normalizeOrder } from "@/features/orders/orders.service";

describe("normalizeOrder", () => {
  it("maps totalAmount dollars to totalCents", () => {
    const o = normalizeOrder({
      _id: "507f1f77bcf86cd799439011",
      userId: "507f1f77bcf86cd799439012",
      status: "PENDING",
      totalAmount: 42.5,
    });
    expect(o.totalCents).toBe(4250);
    expect(o.status).toBe("PENDING");
  });

  it("reads shipping and payment from API", () => {
    const o = normalizeOrder({
      _id: "507f1f77bcf86cd799439011",
      userId: "507f1f77bcf86cd799439012",
      status: "PAID",
      totalAmount: 10,
      shippingAddress: "1 Main St",
      paymentMethod: "card",
    });
    expect(o.shippingAddress).toBe("1 Main St");
    expect(o.paymentMethod).toBe("card");
  });

  it("maps orderDate to placedAt", () => {
    const o = normalizeOrder({
      _id: "507f1f77bcf86cd799439011",
      userId: "507f1f77bcf86cd799439012",
      status: "PENDING",
      totalAmount: 0,
      orderDate: "2024-06-01T12:00:00.000Z",
    });
    expect(o.placedAt).toBe("2024-06-01T12:00:00.000Z");
  });
});
