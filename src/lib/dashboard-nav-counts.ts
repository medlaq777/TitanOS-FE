import { usersService } from "@/features/users/users.service";
import { loyaltyService } from "@/features/loyalty/loyalty.service";
import { productsService } from "@/features/products/products.service";
import { categoriesService } from "@/features/categories/categories.service";
import { ordersService } from "@/features/orders/orders.service";
import { orderItemsService } from "@/features/order-items/order-items.service";
import { matchesService } from "@/features/matches/matches.service";
import { eventsService } from "@/features/events/events.service";
import { teamsService } from "@/features/teams/teams.service";
import { articlesService } from "@/features/articles/articles.service";
import { galleriesService } from "@/features/galleries/galleries.service";
import type { DashboardRoute } from "@/lib/permissions";

const COUNTABLE_ROUTES: DashboardRoute[] = [
"/dashboard/users",
"/dashboard/loyalty",
"/dashboard/products",
"/dashboard/categories",
"/dashboard/orders",
"/dashboard/order-items",
"/dashboard/matches",
"/dashboard/events",
"/dashboard/teams",
"/dashboard/articles",
"/dashboard/galleries"];


let countsCache: Partial<Record<DashboardRoute, number>> | null = null;
let countsInflight: Promise<Partial<Record<DashboardRoute, number>>> | null = null;

let cacheEpoch = 0;

const invalidateListeners = new Set<() => void>();

function notifyInvalidateListeners(): void {
  invalidateListeners.forEach((fn) => {
    try {
      fn();
    } catch {

    }
  });
}


export function subscribeDashboardNavCountsInvalidate(onInvalidate: () => void): () => void {
  invalidateListeners.add(onInvalidate);
  return () => invalidateListeners.delete(onInvalidate);
}


export async function getDashboardNavCountsCached(): Promise<Partial<Record<DashboardRoute, number>>> {
  if (countsCache) return countsCache;
  if (!countsInflight) {
    const epochAtStart = cacheEpoch;
    countsInflight = fetchDashboardNavCounts().
    then((m) => {
      if (epochAtStart === cacheEpoch) {
        countsCache = m;
      }
      return m;
    }).
    finally(() => {
      countsInflight = null;
    });
  }
  return countsInflight;
}


export function invalidateDashboardNavCountsCache(): void {
  countsCache = null;
  countsInflight = null;
  cacheEpoch++;
  notifyInvalidateListeners();
}





export async function fetchDashboardNavCounts(): Promise<Partial<Record<DashboardRoute, number>>> {
  const settled = await Promise.allSettled([
  usersService.getUsers({ page: 1, limit: 1 }).then((r) => r.pagination.total),
  loyaltyService.list().then((r) => r.length),
  productsService.list().then((r) => r.length),
  categoriesService.list().then((r) => r.length),
  ordersService.list().then((r) => r.length),
  orderItemsService.list().then((r) => r.length),
  matchesService.fetchMatches().then((r) => r.length),
  eventsService.list().then((r) => r.length),
  teamsService.list().then((r) => r.length),
  articlesService.getArticles().then((r) => r.length),
  galleriesService.list().then((r) => r.length)]
  );

  const out: Partial<Record<DashboardRoute, number>> = {};
  settled.forEach((result, i) => {
    const route = COUNTABLE_ROUTES[i];
    if (result.status === "fulfilled" && route) {
      out[route] = result.value;
    }
  });
  return out;
}
