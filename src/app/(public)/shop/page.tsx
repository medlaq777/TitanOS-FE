"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faShoppingBag, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { productsService } from "@/features/products/products.service";
import { Product } from "@/features/products/products.types";
import { getApiErrorMessage } from "@/services/api";
import { ProductListCard } from "@/components/public/ProductListCard";
import { Pagination } from "@/components/ui/pagination";

const PAGE_SIZE = 8;

function recencyMs(p: Product): number {
  const raw = p.createdAt || p.updatedAt || "";
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : 0;
}

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const skipScrollRef = useRef(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await productsService.list();
        const visible = data.filter((p) => p.isPublished !== false);
        const list = visible.length ? visible : data;
        const sorted = [...list].sort((a, b) => recencyMs(b) - recencyMs(a));
        if (!cancelled) setProducts(sorted);
      } catch (e) {
        if (!cancelled) setError(getApiErrorMessage(e, "Catalog unavailable"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));

  useEffect(() => {
    setPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (skipScrollRef.current) {
      skipScrollRef.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  const pagedProducts = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return products.slice(start, start + PAGE_SIZE);
  }, [products, page]);

  const meta = useMemo(() => {
    const n = products.length;
    const countLabel = n === 1 ? "1 product" : `${n} products`;
    if (n === 0) return countLabel;
    return `${countLabel} · ${PAGE_SIZE} per page`;
  }, [products.length]);

  const rangeLabel = useMemo(() => {
    const n = products.length;
    if (n === 0) return "";
    const start = (page - 1) * PAGE_SIZE + 1;
    const end = Math.min(page * PAGE_SIZE, n);
    return `Showing ${start}–${end} of ${n}`;
  }, [products.length, page]);

  return (
    <main className="min-h-screen bg-background pb-20 pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 md:px-12">
        <header className="mb-12 border-b border-white/10 pb-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-primary/35 bg-primary/10">
                <FontAwesomeIcon icon={faShoppingBag} className="h-7 w-7 text-primary" />
              </div>
              <div>
                <p className="font-headline text-[10px] font-bold uppercase tracking-[0.35em] text-primary">Official store</p>
                <h1 className="mt-2 font-headline text-4xl font-black uppercase tracking-tighter text-on-surface md:text-5xl">
                  Shop
                </h1>
                <p className="mt-3 max-w-xl font-body text-sm leading-relaxed text-on-surface-variant">
                  Kits, merch, and club products. Prices, stock, and images come straight from the catalog.
                </p>
                {!loading && !error ? (
                  <div className="mt-4 space-y-1">
                    <p className="font-body text-xs uppercase tracking-widest text-on-surface-variant/80">{meta}</p>
                    {rangeLabel ? (
                      <p className="font-body text-[10px] uppercase tracking-widest text-on-surface-variant/60">
                        {rangeLabel}
                        {totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ""}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        {loading ?
        <div className="flex items-center gap-3 py-20 text-xs uppercase tracking-widest text-on-surface-variant">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-primary" />
            Loading catalog…
          </div> :
        null}
        {error ?
        <div className="border border-error/30 bg-error/5 p-4 text-xs uppercase tracking-widest text-error">{error}</div> :
        null}

        {!loading && !error ? (
          <>
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {pagedProducts.map((p, i) => (
                <ProductListCard key={p._id} product={p} priority={i < 4} />
              ))}
              {products.length === 0 ? (
                <div className="col-span-full border border-outline-variant/30 py-16 text-center text-sm text-on-surface-variant">
                  No products in the catalog yet.
                </div>
              ) : null}
            </div>
            {products.length > 0 ? (
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
                className="mt-10 border-t border-outline-variant/30 pt-6"
              />
            ) : null}
          </>
        ) : null}
      </div>
    </main>);

}
