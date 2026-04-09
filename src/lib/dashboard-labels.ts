import { usersService } from "@/features/users/users.service";
import type { UserDocument } from "@/features/users/users.types";
import type { Article } from "@/features/articles/articles.types";
import type { Product } from "@/features/products/products.types";
import type { Match } from "@/features/matches/matches.types";
import type { TitanEvent } from "@/features/events/events.types";
import type { Order } from "@/features/orders/orders.types";


export function shortObjectId(id: string | undefined | null): string {
  if (!id) return "—";
  if (id.length <= 14) return id;
  return `…${id.slice(-8)}`;
}

export function userDisplayName(u: Pick<UserDocument, "firstName" | "lastName" | "email"> | undefined): string {
  if (!u) return "";
  const name = [u.firstName, u.lastName].filter(Boolean).join(" ").trim();
  if (name) return name;
  return u.email;
}

let userLabelMapCache: Map<string, string> | null = null;
let userLabelMapInFlight: Promise<Map<string, string>> | null = null;


export function invalidateUserLabelMapCache(): void {
  userLabelMapCache = null;
  userLabelMapInFlight = null;
}


export async function fetchUserLabelMap(): Promise<Map<string, string>> {
  if (userLabelMapCache) {
    return new Map(userLabelMapCache);
  }
  if (userLabelMapInFlight) {
    const m = await userLabelMapInFlight;
    return new Map(m);
  }

  userLabelMapInFlight = (async () => {
    const map = new Map<string, string>();
    const limit = 200;
    let page = 1;
    let totalPages = 1;
    let guard = 0;
    do {
      const res = await usersService.getUsers({ page, limit });
      for (const u of res.items) {
        map.set(u._id, userDisplayName(u));
      }
      totalPages = Math.max(1, res.pagination.totalPages);
      page++;
      guard++;
    } while (page <= totalPages && guard < 50);
    userLabelMapCache = map;
    return map;
  })();

  try {
    const m = await userLabelMapInFlight;
    return new Map(m);
  } catch (e) {
    userLabelMapCache = null;
    throw e;
  } finally {
    userLabelMapInFlight = null;
  }
}

export function lookupLabel(map: Map<string, string>, id: string | undefined | null): string {
  if (!id) return "—";
  return map.get(id) ?? shortObjectId(id);
}

export function buildArticleTitleMap(articles: Article[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const a of articles) {
    m.set(a._id, a.title);
  }
  return m;
}

export function buildProductNameMap(products: Product[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const p of products) {
    m.set(p._id, p.name);
  }
  return m;
}

export function formatMatchLabel(m: Match): string {
  const d = new Date(m.scheduledAt);
  const dateStr = Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const vs = m.matchLocation === "AWAY" ? "@" : "vs";
  return `${vs} ${m.opponentName}${dateStr ? ` · ${dateStr}` : ""}`;
}

export function buildMatchLabelMap(matches: Match[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const x of matches) {
    m.set(x._id, formatMatchLabel(x));
  }
  return m;
}

export function buildEventTitleMap(events: TitanEvent[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const e of events) {
    m.set(e._id, e.title);
  }
  return m;
}


export function orderSummaryLine(o: Order, userMap: Map<string, string>): string {
  const who = lookupLabel(userMap, o.userId);
  return `${who} · ${o.status}`;
}

export function buildOrderSummaryMap(orders: Order[], userMap: Map<string, string>): Map<string, string> {
  const m = new Map<string, string>();
  for (const o of orders) {
    m.set(o._id, orderSummaryLine(o, userMap));
  }
  return m;
}
