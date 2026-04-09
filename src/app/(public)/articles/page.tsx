"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faNewspaper, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { articlesService } from "@/features/articles/articles.service";
import { Article } from "@/features/articles/articles.types";
import { getApiErrorMessage } from "@/services/api";
import { articleCoverSrc, articleIsPublished, articleRecencyMs } from "@/lib/article-display";
import { ArticlePostCard } from "@/components/public/ArticlePostCard";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { usePublicFeedList } from "@/hooks/usePublicFeedList";

export default function PublicArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await articlesService.getArticles();
        const published = data.filter(articleIsPublished);
        const list = published.length ? published : data;
        const sorted = [...list].sort((a, b) => articleRecencyMs(b) - articleRecencyMs(a));
        if (!cancelled) setArticles(sorted);
      } catch (e) {
        if (!cancelled) setError(getApiErrorMessage(e, "Articles unavailable"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const {
    displayItems,
    showLoginGate,
    showPagination,
    page,
    setPage,
    totalPages,
    loginHref,
    asMember,
    authLoading,
    guestLimit,
    memberPageSize,
  } = usePublicFeedList(articles);

  const meta = useMemo(() => {
    const n = articles.length;
    return n === 1 ? "1 story" : `${n} stories`;
  }, [articles.length]);

  return (
    <main className="min-h-screen bg-background pb-20 pt-28">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 md:px-12">
        <header className="mb-12 border-b border-white/10 pb-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-primary/35 bg-primary/10">
                <FontAwesomeIcon icon={faNewspaper} className="h-7 w-7 text-primary" />
              </div>
              <div>
                <p className="font-headline text-[10px] font-bold uppercase tracking-[0.35em] text-primary">Club newsroom</p>
                <h1 className="mt-2 font-headline text-4xl font-black uppercase tracking-tighter text-on-surface md:text-5xl">
                  Articles
                </h1>
                <p className="mt-3 max-w-xl font-body text-sm leading-relaxed text-on-surface-variant">
                  Newest first. Guests see a preview; signed-in members can page through the full newsroom.
                </p>
                {!loading && !error ? (
                  <div className="mt-4 space-y-1">
                    <p className="font-body text-xs uppercase tracking-widest text-on-surface-variant/80">{meta}</p>
                    {!authLoading && !asMember && articles.length > guestLimit ? (
                      <p className="font-body text-[10px] uppercase tracking-widest text-on-surface-variant/60">
                        Preview: first {guestLimit} of {articles.length} — sign in for the rest
                      </p>
                    ) : null}
                    {asMember && articles.length > memberPageSize ? (
                      <p className="font-body text-[10px] uppercase tracking-widest text-on-surface-variant/60">
                        Page {page} of {totalPages} · {memberPageSize} per page
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        {loading ? (
          <div className="flex items-center gap-3 py-20 text-xs uppercase tracking-widest text-on-surface-variant">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-primary" />
            Loading articles…
          </div>
        ) : null}
        {error ? (
          <div className="border border-error/30 bg-error/5 p-4 text-xs uppercase tracking-widest text-error">{error}</div>
        ) : null}

        {!loading && !error ? (
          <>
            <div className="flex flex-col gap-10 md:gap-12">
              {displayItems.map((a, index) => (
                <ArticlePostCard
                  key={a._id}
                  article={a}
                  coverImage={articleCoverSrc(a)}
                  imagePriority={index < 2}
                />
              ))}
              {articles.length === 0 ? (
                <div className="border border-outline-variant/30 py-16 text-center text-sm text-on-surface-variant">
                  No published articles yet. Check back soon.
                </div>
              ) : null}
            </div>

            {showLoginGate ? (
              <div className="mt-10 flex flex-col items-center gap-4 border-t border-outline-variant/30 pt-10">
                <p className="text-center font-body text-xs uppercase tracking-widest text-on-surface-variant">
                  Sign in to read all {articles.length} articles and use pagination.
                </p>
                <Button asChild className="rounded-none font-headline text-xs font-black uppercase tracking-widest">
                  <Link href={loginHref}>Show more</Link>
                </Button>
              </div>
            ) : null}

            {showPagination ? (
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
    </main>
  );
}
