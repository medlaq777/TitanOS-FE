"use client";

import Image from "next/image";
import Link from "next/link";
import { MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faEye } from "@fortawesome/free-solid-svg-icons";
import type { Article } from "@/features/articles/articles.types";
import { useAuth } from "@/contexts/AuthContext";
import { excerptFromContent, formatArticleDate } from "@/lib/article-display";

type Props = {
  article: Article;
  coverImage: string;
  priority?: boolean;
};

export function ArticleListCard({ article, coverImage, priority }: Props) {
  const router = useRouter();
  const { isAuthenticated, auth } = useAuth();
  const dateLabel = formatArticleDate(article);
  const excerpt = excerptFromContent(article.content ?? "");
  const views = typeof article.views === "number" ? article.views : null;
  const articleHref = `/articles/${article._id}`;
  const onOpenArticle = (event: MouseEvent<HTMLAnchorElement>) => {
    if (auth.isLoading) {
      event.preventDefault();
      return;
    }
    if (!isAuthenticated) {
      event.preventDefault();
      router.push(`/auth/login?from=${encodeURIComponent(articleHref)}`);
    }
  };

  return (
    <Link
      href={articleHref}
      onClick={onOpenArticle}
      className="group flex flex-col overflow-hidden border border-outline-variant/30 bg-surface-container-low/60 transition-all duration-300 hover:border-primary/45 hover:shadow-[0_20px_50px_rgba(0,0,0,0.35)]">
      
      <div className="relative aspect-[16/10] overflow-hidden bg-surface-container-high">
        <Image
          src={coverImage}
          alt=""
          fill
          className="object-cover object-[center_28%] opacity-90 transition-all duration-500 group-hover:scale-[1.02] group-hover:opacity-100"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          priority={priority} />
        
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
        <span className="absolute left-3 top-3 bg-primary px-2.5 py-1 font-headline text-[9px] font-black uppercase tracking-widest text-black md:left-4 md:top-4 md:text-[10px]">
          Article
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5 md:p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
          <span className="border border-primary/40 bg-primary/15 px-2 py-0.5 font-black text-primary">
            {article.status}
          </span>
          {dateLabel ? <time dateTime={article.publishedAt ?? article.createdAt}>{dateLabel}</time> : null}
          {views != null ?
          <span className="inline-flex items-center gap-1 text-primary/90">
              <FontAwesomeIcon icon={faEye} className="h-3 w-3" />
              {views.toLocaleString()} views
            </span> :
          null}
        </div>
        <h2 className="font-headline text-lg font-bold uppercase leading-snug tracking-tight text-on-surface transition-colors group-hover:text-primary md:text-xl">
          {article.title}
        </h2>
        {excerpt ?
        <p className="line-clamp-3 flex-1 font-body text-sm leading-relaxed text-on-surface-variant">{excerpt}</p> :
        null}
        <span className="inline-flex items-center gap-2 pt-1 font-headline text-[10px] font-black uppercase tracking-[0.2em] text-primary transition-all group-hover:gap-3">
          Read full story
          <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
        </span>
      </div>
    </Link>);

}
