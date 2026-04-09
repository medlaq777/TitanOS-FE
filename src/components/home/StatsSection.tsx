"use client";

import { useEffect, useState } from "react";
import { fetchMatchesPublic } from "@/features/matches/matches.service";
import { articlesService } from "@/features/articles/articles.service";
import { productsService } from "@/features/products/products.service";

type CountState = number | null;

function formatCount(n: CountState): string {
  return n === null ? "—" : String(n);
}

export function StatsSection() {
  const [fixtures, setFixtures] = useState<CountState>(null);
  const [articles, setArticles] = useState<CountState>(null);
  const [products, setProducts] = useState<CountState>(null);

  useEffect(() => {
    void Promise.allSettled([
      fetchMatchesPublic().then((r) => r.length),
      articlesService.getArticles().then((r) => r.length),
      productsService.list().then((r) => r.length),
    ]).then((results) => {
      setFixtures(results[0].status === "fulfilled" ? results[0].value : null);
      setArticles(results[1].status === "fulfilled" ? results[1].value : null);
      setProducts(results[2].status === "fulfilled" ? results[2].value : null);
    });
  }, []);

  return (
    <section className="border-t border-white/5 bg-surface px-4 py-14 sm:px-6 md:px-12 md:py-20">
      <div className="mx-auto max-w-7xl">
        <p className="mb-6 text-center text-[10px] font-bold uppercase tracking-[0.3em] text-on-surface-variant md:mb-8 md:text-left">
          From your TitanOS API
        </p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          <div className="col-span-2 flex flex-col justify-center bg-primary-container p-6 md:col-span-1 md:p-8">
            <h4 className="font-headline text-4xl font-black text-on-primary-container sm:text-5xl md:text-6xl">
              {formatCount(fixtures)}
            </h4>
            <p className="mt-2 font-headline text-xs font-bold uppercase text-on-primary-container/80 md:text-sm">
              Fixtures
            </p>
          </div>
          <div className="bg-surface-container p-5 md:p-8">
            <h4 className="font-headline text-2xl font-bold sm:text-3xl md:text-4xl">{formatCount(articles)}</h4>
            <p className="mt-1 font-body text-[10px] uppercase text-on-surface-variant md:mt-2 md:text-xs">
              Articles
            </p>
          </div>
          <div className="bg-surface-container p-5 md:p-8">
            <h4 className="font-headline text-2xl font-bold sm:text-3xl md:text-4xl">{formatCount(products)}</h4>
            <p className="mt-1 font-body text-[10px] uppercase text-on-surface-variant md:mt-2 md:text-xs">
              Shop products
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
