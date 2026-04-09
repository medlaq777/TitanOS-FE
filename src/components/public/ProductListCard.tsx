import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faShoppingBag } from "@fortawesome/free-solid-svg-icons";
import type { Product } from "@/features/products/products.types";
import { publicMediaSrc } from "@/lib/media-url";
import { formatMoney } from "@/lib/format-money";

function stockLabel(stock: number | undefined): { text: string; className: string } {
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

type Props = {
  product: Product;
  /** First grid items: pass `true` so LCP image loads eagerly. */
  priority?: boolean;
};

export function ProductListCard({ product, priority }: Props) {
  const imgSrc = publicMediaSrc(product.imageUrl);
  const pill = stockLabel(product.stock);
  const currency = product.currency ?? "EUR";

  return (
    <Link
      href={`/shop/${product._id}`}
      className="group flex flex-col overflow-hidden border border-outline-variant/30 bg-surface-container-low/60 transition-all duration-300 hover:border-primary/45 hover:shadow-[0_20px_50px_rgba(0,0,0,0.35)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-container-high">
        {imgSrc ? (
          <Image
            src={imgSrc}
            alt=""
            fill
            className="object-cover object-[center_28%] opacity-90 transition-all duration-500 group-hover:scale-[1.02] group-hover:opacity-100"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
            priority={priority}
          />
        ) : (
          <div className="flex h-full min-h-[8rem] w-full flex-col items-center justify-center gap-2 text-on-surface-variant/35">
            <FontAwesomeIcon icon={faShoppingBag} className="h-12 w-12" />
            <span className="text-[10px] font-bold uppercase tracking-widest">No image</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
        <span className="absolute left-3 top-3 bg-primary px-2.5 py-1 font-headline text-[9px] font-black uppercase tracking-widest text-black md:left-4 md:top-4 md:text-[10px]">
          Product
        </span>
        <span
          className={`absolute right-3 top-3 border px-2.5 py-1 font-headline text-[9px] font-black uppercase tracking-widest md:text-[10px] ${pill.className}`}
        >
          {pill.text}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5 md:p-6">
        <h2 className="font-headline text-lg font-bold uppercase leading-snug tracking-tight text-on-surface transition-colors group-hover:text-primary md:text-xl">
          {product.name}
        </h2>
        {product.description ? (
          <p className="line-clamp-2 flex-1 font-body text-sm leading-relaxed text-on-surface-variant">{product.description}</p>
        ) : (
          <p className="line-clamp-2 flex-1 font-body text-sm italic text-on-surface-variant/60">Official club product</p>
        )}
        <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/80">Price</p>
            <p className="font-headline text-xl font-black text-primary md:text-2xl">{formatMoney(product.priceCents, currency)}</p>
            <p className="text-[10px] uppercase tracking-wider text-on-surface-variant/60">{currency}</p>
          </div>
          <span className="inline-flex items-center gap-2 font-headline text-[10px] font-black uppercase tracking-[0.2em] text-primary transition-all group-hover:gap-3">
            Details
            <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
          </span>
        </div>
      </div>
    </Link>
  );
}
