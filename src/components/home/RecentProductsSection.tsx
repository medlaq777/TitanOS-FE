"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faShoppingBag, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { productsService } from "@/features/products/products.service";
import { Product } from "@/features/products/products.types";
import { getApiErrorMessage } from "@/services/api";
import { publicMediaSrc } from "@/lib/media-url";
import { formatMoney } from "@/lib/format-money";

const MAX_ITEMS = 4;

function recencyMs(p: Product): number {
  const raw = p.createdAt || p.updatedAt || "";
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : 0;
}

export function RecentProductsSection() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await productsService.list();
        const visible = data.filter((p) => p.isPublished !== false);
        const list = visible.length ? visible : data;
        const sorted = [...list].sort((a, b) => recencyMs(b) - recencyMs(a)).slice(0, MAX_ITEMS);
        if (!cancelled) setProducts(sorted);
      } catch (e) {
        if (!cancelled) setError(getApiErrorMessage(e, "Could not load products"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="relative overflow-hidden bg-surface-container-lowest py-16 md:py-24">
      <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 bg-primary/5 blur-[100px] md:h-96 md:w-96 md:blur-[120px]" />
      <div className="mb-10 flex flex-col gap-4 px-4 sm:flex-row sm:items-end sm:justify-between sm:px-6 md:mb-14 md:px-12">
        <div>
          <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.35em] text-primary md:text-xs md:tracking-[0.4em]">
            Club shop
          </span>
          <h2 className="font-headline text-2xl font-black uppercase tracking-tighter sm:text-3xl md:text-4xl">
            Recent products
          </h2>
          <p className="mt-2 max-w-lg font-body text-sm text-on-surface-variant">
            New and updated items from the official store — same catalog as the shop.
          </p>
        </div>
        <Link
          href="/shop"
          className="inline-flex shrink-0 items-center gap-2 self-start text-[10px] font-black uppercase tracking-[0.2em] text-primary transition-colors hover:text-primary-container sm:self-auto md:text-xs">
          
          View shop
          <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
        </Link>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 md:px-12">
        {loading ?
        <div className="flex items-center gap-3 py-16 text-xs uppercase tracking-widest text-on-surface-variant">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-primary" />
            Loading products…
          </div> :
        null}
        {error ?
        <div className="border border-error/30 bg-error/5 p-4 text-xs uppercase tracking-widest text-error">{error}</div> :
        null}

        {!loading && !error && products.length === 0 ?
        <div className="border border-outline-variant/25 bg-surface-container-low/40 p-10 text-center text-sm text-on-surface-variant">
            No products in the catalog yet.{" "}
            <Link href="/shop" className="font-semibold text-primary hover:underline">
              Open the shop
            </Link>{" "}
            when items are live.
          </div> :
        null}

        {!loading && !error && products.length > 0 ?
        <div className="grid grid-cols-2 gap-px bg-outline-variant/20 md:grid-cols-4">
            {products.map((p) => {
            const imgSrc = publicMediaSrc(p.imageUrl);
            return (
              <Link
                key={p._id}
                href={`/shop/${p._id}`}
                className="group flex min-h-[11rem] flex-col bg-surface-container-lowest transition-colors hover:bg-surface-container-low md:min-h-[13rem]">
                
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-container-high">
                  {imgSrc ?

                  <img
                    src={imgSrc}
                    alt=""
                    className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-100" /> :


                  <div className="flex h-full w-full items-center justify-center text-on-surface-variant/40">
                      <FontAwesomeIcon icon={faShoppingBag} className="h-10 w-10" />
                    </div>
                  }
                </div>
                <div className="flex flex-1 flex-col justify-between gap-2 p-4">
                  <h3 className="line-clamp-2 font-headline text-xs font-bold uppercase leading-snug tracking-tight text-on-surface transition-colors group-hover:text-primary md:text-sm">
                    {p.name}
                  </h3>
                  <p className="font-headline text-sm font-black text-primary">
                    {formatMoney(p.priceCents, p.currency ?? "EUR")}
                  </p>
                </div>
              </Link>);

          })}
          </div> :
        null}
      </div>
    </section>);

}
