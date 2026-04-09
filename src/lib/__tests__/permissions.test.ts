import {
  hasRouteAccess,
  getAccessibleRoutes,
  canPerformAction,
  ROUTE_PERMISSIONS,
  ACCOUNT_ROUTE_PERMISSIONS,
} from "@/lib/permissions";

describe("hasRouteAccess", () => {
  it("allows ADMIN on dashboard routes", () => {
    expect(hasRouteAccess("ADMIN", "/dashboard/products")).toBe(true);
  });

  it("denies USER on dashboard routes", () => {
    expect(hasRouteAccess("USER", "/dashboard")).toBe(false);
  });

  it("allows both roles on account routes", () => {
    expect(hasRouteAccess("ADMIN", "/account/profile")).toBe(true);
    expect(hasRouteAccess("USER", "/account/orders")).toBe(true);
  });
});

describe("getAccessibleRoutes", () => {
  it("returns only account routes for USER", () => {
    const routes = getAccessibleRoutes("USER");
    expect(routes.every((r) => r.startsWith("/account"))).toBe(true);
    expect(routes).toContain("/account/profile");
  });

  it("returns dashboard and account routes for ADMIN", () => {
    const routes = getAccessibleRoutes("ADMIN");
    expect(routes).toContain("/dashboard");
    expect(routes).toContain("/account/profile");
  });
});

describe("canPerformAction", () => {
  it("grants ADMIN full resource access", () => {
    expect(canPerformAction("ADMIN", "articles", "read")).toBe(true);
    expect(canPerformAction("ADMIN", "articles", "delete")).toBe(true);
  });

  it("denies USER on admin resources", () => {
    expect(canPerformAction("USER", "products", "read")).toBe(false);
  });
});

describe("route permission maps", () => {
  it("covers every dashboard route key", () => {
    const keys = Object.keys(ROUTE_PERMISSIONS);
    expect(keys).toContain("/dashboard/galleries");
    expect(keys.length).toBeGreaterThan(5);
  });

  it("covers account routes", () => {
    expect(Object.keys(ACCOUNT_ROUTE_PERMISSIONS)).toEqual(
      expect.arrayContaining(["/account/profile", "/account/events"])
    );
  });
});
