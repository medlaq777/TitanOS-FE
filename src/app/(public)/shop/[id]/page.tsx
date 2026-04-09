"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faShoppingBag, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { productsService } from "@/features/products/products.service";
import { Product } from "@/features/products/products.types";
import { getApiErrorMessage } from "@/services/api";
import { publicMediaSrc } from "@/lib/media-url";
import { formatMoney } from "@/lib/format-money";


function stockPill(stock: number | undefined): {text: string;className: string;} {
  if (stock === undefined) {
    return { text: "Available", className: "bg-white/5 text-on-surface-variant border-white/10" };
  }
  if (stock <= 0) {
    return { text: "Out of stock", className: "bg-error/15 text-error border-error/25" };
  }
  if (stock <= 5) {
    return { text: `Only ${stock} left`, className: "bg-amber-500/15 text-amber-200 border-amber-500/30" };
  }
  return { text: "In stock", className: "bg-emerald-500/10 text-emerald-200 border-emerald-500/25" };
}

function stockDetail(stock: number | undefined): {text: string;className: string;} {
  if (stock === undefined) {
    return { text: "Ask the club for availability", className: "text-on-surface-variant" };
  }
  if (stock <= 0) {
    return { text: "Currently out of stock", className: "text-error" };
  }
  if (stock <= 5) {
    return { text: `Only ${stock} left in stock`, className: "text-amber-200" };
  }
  return { text: `${stock} in stock`, className: "text-emerald-200" };
}

export default function ProductDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await productsService.getById(id);
        if (!cancelled) setProduct(data);
      } catch (e) {
        if (!cancelled) setError(getApiErrorMessage(e, "Product not found"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const imgSrc = product ? publicMediaSrc(product.imageUrl) : undefined;
  const currency = product?.currency ?? "EUR";
  const stock = product ? stockDetail(product.stock) : null;
  const pill = product ? stockPill(product.stock) : null;

  return (
    <main className="min-h-screen bg-background pb-24 pt-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 md:px-12">
        <Link
          href="/shop"
          className="mb-10 inline-flex items-center gap-2 font-headline text-[10px] font-bold uppercase tracking-[0.25em] text-on-surface-variant transition-colors hover:text-primary">
          
          <FontAwesomeIcon icon={faArrowLeft} className="h-3 w-3" />
          Back to shop
        </Link>

        {loading ?
        <div className="flex items-center gap-3 py-20 text-xs uppercase tracking-widest text-on-surface-variant">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-primary" />
            Loading product…
          </div> :
        null}
        {error ?
        <div className="border border-error/30 bg-error/5 p-4 text-sm text-error">{error}</div> :
        null}

        {product && !loading ?
        <div className="overflow-hidden border border-outline-variant/30 bg-surface-container-low/60 shadow-[0_20px_50px_rgba(0,0,0,0.35)]">
            <div className="h-1 w-full bg-gradient-to-r from-primary-container/85 via-primary/30 to-transparent" />
            <div className="grid lg:grid-cols-2 lg:gap-0">
              <div className="relative aspect-[4/5] min-h-[280px] overflow-hidden bg-surface-container-high lg:aspect-auto lg:min-h-[min(560px,70vh)]">
                {imgSrc ? (
                  <Image
                    src={imgSrc}
                    alt=""
                    fill
                    className="object-cover object-[center_28%] opacity-90"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    priority
                  />
                ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-on-surface-variant/35">
                    <FontAwesomeIcon icon={faShoppingBag} className="h-20 w-20" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">No image</span>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background/90 to-transparent opacity-80" />
                {pill ?
              <span
                className={`absolute right-3 top-3 border px-2 py-1 font-headline text-[9px] font-black uppercase tracking-widest md:text-[10px] ${pill.className}`}>
                
                    {pill.text}
                  </span> :
              null}
              </div>
              <div className="flex flex-col justify-center gap-8 border-t border-white/5 p-6 md:p-10 lg:border-l lg:border-t-0 lg:p-12">
              <div>
                <p className="font-headline text-[10px] font-bold uppercase tracking-[0.35em] text-primary">Official product</p>
                <h1 className="mt-3 font-headline text-3xl font-black uppercase leading-tight tracking-tighter text-on-surface md:text-4xl">
                  {product.name}
                </h1>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Price</p>
                <p className="mt-1 font-headline text-4xl font-black text-primary md:text-5xl">
                  {formatMoney(product.priceCents, currency)}
                </p>
                <p className="mt-1 text-xs uppercase tracking-wider text-on-surface-variant/70">{currency}</p>
              </div>
              {stock ? <p className={`text-sm font-semibold ${stock.className}`}>{stock.text}</p> : null}
              {product.description ?
              <div>
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Description</p>
                  <p className="font-body text-base leading-relaxed text-on-surface-variant">{product.description}</p>
                </div> :
              null}
              {product.categoryId || product.slug ?
              <div className="border-t border-white/10 pt-6 font-body text-xs text-on-surface-variant/80">
                  {product.slug ?
                <p>
                      <span className="text-on-surface-variant/60">URL slug:</span>{" "}
                      <span className="font-mono text-on-surface-variant">{product.slug}</span>
                    </p> :
                null}
                  {product.categoryId ?
                <p className={product.slug ? "mt-2" : ""}>
                      <span className="text-on-surface-variant/60">Category:</span>{" "}
                      <span className="font-mono text-on-surface-variant">{product.categoryId}</span>
                    </p> :
                null}
                </div> :
              null}
            </div>
            </div>
          </div> :
        null}
      </div>
    </main>);

}
