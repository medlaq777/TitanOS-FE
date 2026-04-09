"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { articlesService } from "@/features/articles/articles.service";
import { Article } from "@/features/articles/articles.types";
import { getApiErrorMessage } from "@/services/api";
import { articleCoverSrc } from "@/lib/article-display";
import { ArticleFullDetails } from "@/components/public/ArticleFullDetails";

export default function PublicArticleDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await articlesService.getArticleById(id);
        if (!cancelled) setArticle(data);
      } catch (e) {
        if (!cancelled) setError(getApiErrorMessage(e, "Article not found"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const coverSrc = article ? articleCoverSrc(article) : "";

  return (
    <main className="min-h-screen bg-background pb-24 pt-28">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 md:px-12">
        <Link
          href="/articles"
          className="mb-8 inline-flex items-center gap-2 font-headline text-[10px] font-bold uppercase tracking-[0.25em] text-on-surface-variant transition-colors hover:text-primary"
        >
          <FontAwesomeIcon icon={faArrowLeft} className="h-3 w-3" aria-hidden />
          All articles
        </Link>

        {loading ? (
          <div className="flex items-center gap-3 py-20 text-xs uppercase tracking-widest text-on-surface-variant">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-primary" />
            Loading article…
          </div>
        ) : null}
        {error ? (
          <div className="border border-error/30 bg-error/5 p-4 text-sm text-error">{error}</div>
        ) : null}

        {article && !loading && !error ? (
          <article className="overflow-hidden border border-outline-variant/30 bg-surface-container-low/60 shadow-[0_20px_50px_rgba(0,0,0,0.35)]">
            <ArticleFullDetails article={article} coverImage={coverSrc} titleLevel="h1" />
          </article>
        ) : null}
      </div>
    </main>
  );
}
