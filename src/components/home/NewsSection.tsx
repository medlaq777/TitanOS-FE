"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faChevronLeft, faChevronRight, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { articlesService } from "@/features/articles/articles.service";
import type { Article } from "@/features/articles/articles.types";
import { getApiErrorMessage } from "@/services/api";
import {
  articleCoverPlaceholder,
  articleIsPublished,
  articleRecencyMs,
  excerptFromContent,
  formatArticleDate } from
"@/lib/article-display";
import { publicMediaSrc } from "@/lib/media-url";

const MAX_ITEMS = 4;

function imageFromArticle(article: Article): string {
  const record = article as Article & { image?: string; imageUrl?: string; cover?: string };
  const direct = record.imageUrl || record.image || record.cover;
  if (typeof direct === "string" && direct.trim()) return publicMediaSrc(direct) ?? direct.trim();

  const content = article.content || "";
  const m = content.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (m?.[1]) return publicMediaSrc(m[1]) ?? m[1];

  return articleCoverPlaceholder(article._id);
}

export function NewsSection() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pauseAuto, setPauseAuto] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await articlesService.getArticles();
        const published = data.filter(articleIsPublished);
        const list = published.length ? published : data;
        const sorted = [...list].sort((a, b) => articleRecencyMs(b) - articleRecencyMs(a)).slice(0, MAX_ITEMS);
        if (!cancelled) setArticles(sorted);
      } catch (e) {
        if (!cancelled) setError(getApiErrorMessage(e, "Could not load articles"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const slides = useMemo(
    () =>
      articles.map((item) => ({
        ...item,
        image: imageFromArticle(item),
        dateLabel: formatArticleDate(item),
        excerpt: excerptFromContent(item.content ?? "", 180),
      })),
    [articles]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [slides.length]);

  useEffect(() => {
    if (pauseAuto) return;
    if (slides.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [pauseAuto, slides.length]);

  const goPrev = () => {
    if (slides.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };
  const goNext = () => {
    if (slides.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section className="bg-surface py-16 md:py-24">
      <div className="mb-8 flex items-end justify-between gap-4 px-4 sm:px-6 md:mb-12 md:px-12">
        <div>
          <h2 className="font-headline text-2xl font-black uppercase tracking-tighter sm:text-3xl md:text-4xl">
            Club news
          </h2>
          <p className="mt-2 max-w-md font-body text-sm text-on-surface-variant">
            Latest stories from the club — pulled live from the site.
          </p>
          <div className="mt-3 h-1 w-12 bg-primary md:w-20" />
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <Link
            href="/articles"
            className="hidden items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-primary transition-colors hover:text-primary-container sm:inline-flex md:text-xs">
            See all
            <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
          </Link>
          <Link href="/articles" className="sm:hidden" aria-label="See all club news">
            <FontAwesomeIcon
              icon={faArrowRight}
              className="text-lg text-primary transition-transform hover:scale-110" />
            
          </Link>
        </div>
      </div>

      <div className="px-4 sm:px-6 md:px-12">
        {loading ?
        <div className="flex items-center gap-3 py-16 text-xs uppercase tracking-widest text-on-surface-variant">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-primary" />
            Loading articles…
          </div> :
        null}
        {error ?
        <div className="border border-error/30 bg-error/5 p-4 text-xs uppercase tracking-widest text-error">{error}</div> :
        null}

        {!loading && !error && articles.length === 0 ?
        <div className="border border-outline-variant/25 bg-surface-container-low/40 p-10 text-center text-sm text-on-surface-variant">
            No articles yet.{" "}
            <Link href="/articles" className="font-semibold text-primary hover:underline">
              Browse articles
            </Link>{" "}
            when they are published.
          </div> :
        null}
      </div>

      {!loading && !error && slides.length > 0 ?
      <div
        className="px-4 sm:px-6 md:px-12"
        onMouseEnter={() => setPauseAuto(true)}
        onMouseLeave={() => setPauseAuto(false)}>
        <div className="relative overflow-hidden border border-outline-variant/30 bg-surface-container-low/70">
          <div
            className="flex transition-transform duration-700 ease-out"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}>
            {slides.map((item, index) =>
            <article key={item._id} className="min-w-full">
                <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr]">
                  <div className="relative h-64 sm:h-72 md:h-80 lg:h-[28rem] overflow-hidden bg-surface-container-high">
                    <Image
                    className="object-cover object-[center_28%] opacity-90"
                    src={item.image}
                    alt=""
                    fill
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    priority={index === 0} />
                  
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/15 to-transparent" />
                    <div className="absolute left-4 top-4 bg-primary px-3 py-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-black">
                        Feature story
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col justify-between p-6 sm:p-8 md:p-10">
                    <div>
                      {item.dateLabel ?
                    <span className="mb-3 block font-body text-[10px] font-bold uppercase tracking-widest text-primary">{item.dateLabel}</span> :
                    null}
                      <h3 className="font-headline text-2xl font-black uppercase leading-tight tracking-tight text-on-surface sm:text-3xl">
                        {item.title}
                      </h3>
                      <p className="mt-4 font-body text-sm leading-relaxed text-on-surface-variant sm:text-base">
                        {item.excerpt}
                      </p>
                    </div>
                    <div className="mt-6 flex items-center justify-between">
                      <Link
                      href={`/articles/${item._id}`}
                      className="inline-flex items-center gap-2 border border-primary/30 bg-primary/10 px-4 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-primary transition-all hover:border-primary hover:bg-primary/20 hover:gap-3">
                      
                        Read article <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                      </Link>
                      <span className="text-[10px] uppercase tracking-widest text-neutral-500">
                        {index + 1}/{slides.length}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            )}
          </div>

          {slides.length > 1 ?
          <>
            <button
              type="button"
              onClick={goPrev}
              className="absolute left-3 top-1/2 h-10 w-10 -translate-y-1/2 border border-white/20 bg-black/35 text-white transition hover:bg-black/60"
              aria-label="Previous article">
              <FontAwesomeIcon icon={faChevronLeft} />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="absolute right-3 top-1/2 h-10 w-10 -translate-y-1/2 border border-white/20 bg-black/35 text-white transition hover:bg-black/60"
              aria-label="Next article">
              <FontAwesomeIcon icon={faChevronRight} />
            </button>
          </> :
          null}
        </div>

        {slides.length > 1 ?
        <div className="mt-4 flex items-center justify-center gap-2">
            {slides.map((_, i) =>
          <button
            key={i}
            type="button"
            onClick={() => setActiveIndex(i)}
            className={`h-1.5 transition-all ${i === activeIndex ? "w-8 bg-primary" : "w-4 bg-outline-variant/60 hover:bg-outline-variant"}`}
            aria-label={`Go to slide ${i + 1}`} />
          )}
          </div> :
        null}
      </div> :
      null}
    </section>);

}
