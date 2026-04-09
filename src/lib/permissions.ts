import { EffectiveRole } from "@/features/auth/auth.types";



export type DashboardRoute =
"/dashboard" |
"/dashboard/users" |
"/dashboard/loyalty" |
"/dashboard/products" |
"/dashboard/categories" |
"/dashboard/orders" |
"/dashboard/order-items" |
"/dashboard/matches" |
"/dashboard/events" |
"/dashboard/teams" |
"/dashboard/articles" |
"/dashboard/galleries";

export const ROUTE_PERMISSIONS: Record<DashboardRoute, EffectiveRole[]> = {
  "/dashboard": ["ADMIN"],
  "/dashboard/users": ["ADMIN"],
  "/dashboard/loyalty": ["ADMIN"],
  "/dashboard/products": ["ADMIN"],
  "/dashboard/categories": ["ADMIN"],
  "/dashboard/orders": ["ADMIN"],
  "/dashboard/order-items": ["ADMIN"],
  "/dashboard/matches": ["ADMIN"],
  "/dashboard/events": ["ADMIN"],
  "/dashboard/teams": ["ADMIN"],
  "/dashboard/articles": ["ADMIN"],
  "/dashboard/galleries": ["ADMIN"]
};



export type AccountRoute =
"/account/profile" |
"/account/orders" |
"/account/loyalty" |
"/account/events";

export const ACCOUNT_ROUTE_PERMISSIONS: Record<AccountRoute, EffectiveRole[]> = {
  "/account/profile": ["ADMIN", "USER"],
  "/account/orders": ["ADMIN", "USER"],
  "/account/loyalty": ["ADMIN", "USER"],
  "/account/events": ["ADMIN", "USER"]
};

export type GuardedRoute = DashboardRoute | AccountRoute;



export type PermissionAction = "create" | "read" | "update" | "delete" | "manage";

export type ResourceKey =
"users" |
"loyalty" |
"products" |
"categories" |
"orders" |
"orderItems" |
"matches" |
"events" |
"teams" |
"articles" |
"galleries";

type ActionMatrix = Partial<Record<PermissionAction, EffectiveRole[]>>;

const adminOnly: EffectiveRole[] = ["ADMIN"];

export const ACTION_PERMISSIONS: Record<ResourceKey, ActionMatrix> = {
  users: { manage: adminOnly, create: adminOnly, read: adminOnly, update: adminOnly, delete: adminOnly },
  loyalty: { manage: adminOnly, create: adminOnly, read: adminOnly, update: adminOnly, delete: adminOnly },
  products: { manage: adminOnly, create: adminOnly, read: adminOnly, update: adminOnly, delete: adminOnly },
  categories: { manage: adminOnly, create: adminOnly, read: adminOnly, update: adminOnly, delete: adminOnly },
  orders: { manage: adminOnly, create: adminOnly, read: adminOnly, update: adminOnly, delete: adminOnly },
  orderItems: { manage: adminOnly, create: adminOnly, read: adminOnly, update: adminOnly, delete: adminOnly },
  matches: { manage: adminOnly, create: adminOnly, read: adminOnly, update: adminOnly, delete: adminOnly },
  events: { manage: adminOnly, create: adminOnly, read: adminOnly, update: adminOnly, delete: adminOnly },
  teams: { manage: adminOnly, create: adminOnly, read: adminOnly, update: adminOnly, delete: adminOnly },
  articles: { manage: adminOnly, create: adminOnly, read: adminOnly, update: adminOnly, delete: adminOnly },
  galleries: { manage: adminOnly, create: adminOnly, read: adminOnly, update: adminOnly, delete: adminOnly }
};



export function hasRouteAccess(role: EffectiveRole, route: GuardedRoute): boolean {
  if (route.startsWith("/account")) {
    return ACCOUNT_ROUTE_PERMISSIONS[route as AccountRoute]?.includes(role) ?? false;
  }
  return ROUTE_PERMISSIONS[route as DashboardRoute]?.includes(role) ?? false;
}

export function getAccessibleRoutes(role: EffectiveRole): GuardedRoute[] {
  const dash = (Object.entries(ROUTE_PERMISSIONS) as [DashboardRoute, EffectiveRole[]][])
    .filter(([, roles]) => roles.includes(role))
    .map(([route]) => route);
  const acct = (Object.entries(ACCOUNT_ROUTE_PERMISSIONS) as [AccountRoute, EffectiveRole[]][])
    .filter(([, roles]) => roles.includes(role))
    .map(([route]) => route);
  return [...dash, ...acct];
}

export function canPerformAction(
role: EffectiveRole,
resource: ResourceKey,
action: PermissionAction)
: boolean {
  const matrix = ACTION_PERMISSIONS[resource];
  if (!matrix) return false;
  if (matrix.manage?.includes(role)) return true;
  return matrix[action]?.includes(role) ?? false;
}
