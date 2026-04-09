"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faHashtag } from "@fortawesome/free-solid-svg-icons";
import type { Article } from "@/features/articles/articles.types";
import {
  articleContentIsHtml,
  excerptFromContent,
  formatArticleDate,
  formatArticleDateTime,
} from "@/lib/article-display";

function MetaRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 border-b border-outline-variant/30 py-3 last:border-b-0 sm:grid sm:grid-cols-[minmax(0,8rem)_1fr] sm:gap-4 sm:py-2.5">
      <dt className="font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">{label}</dt>
      <dd className="mt-1 font-body text-sm leading-relaxed text-on-surface sm:mt-0">{children}</dd>
    </div>
  );
}

type Props = {
  article: Article;
  coverImage: string;
  titleLevel?: "h1" | "h2";
  /** `excerpt` for one-column feed cards; `full` on the article detail page. */
  bodyMode?: "full" | "excerpt";
  imagePriority?: boolean;
};

export function ArticleFullDetails({
  article,
  coverImage,
  titleLevel = "h1",
  bodyMode = "full",
  imagePriority,
}: Props) {
  const TitleTag = titleLevel;
  const dateLabel = formatArticleDate(article);
  const views = typeof article.views === "number" ? article.views : null;
  const priority = imagePriority ?? titleLevel === "h1";
  const titleClassName =
    bodyMode === "excerpt"
      ? "mt-6 font-headline text-2xl font-black uppercase leading-tight tracking-tight text-on-surface md:text-3xl"
      : "mt-6 font-headline text-3xl font-black uppercase leading-tight tracking-tighter text-on-surface md:text-4xl";
  const previewText = bodyMode === "excerpt" ? excerptFromContent(article.content ?? "", 280) : "";
  const frameClassName = "aspect-[16/10]";
  const imageClassName = "object-cover object-[center_28%] opacity-90";

  return (
    <>
      <div className="h-1 w-full bg-gradient-to-r from-primary-container/85 via-primary/30 to-transparent" />

      <div className={`relative ${frameClassName} overflow-hidden bg-surface-container-high`}>
        <Image
          src={coverImage}
          alt=""
          fill
          className={imageClassName}
          sizes="(max-width: 768px) 100vw, 48rem"
          priority={priority}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
        <span className="absolute left-3 top-3 bg-primary px-2.5 py-1 font-headline text-[9px] font-black uppercase tracking-widest text-black md:left-4 md:top-4 md:text-[10px]">
          Article
        </span>
      </div>

      <div className="border-b border-white/5 px-6 py-8 md:px-10 md:py-10">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
          <span className="border border-primary/40 bg-primary/15 px-2.5 py-1 font-black text-primary">
            {article.status}
          </span>
          {dateLabel ? (
            <time dateTime={article.publishedAt ?? article.createdAt ?? undefined}>{dateLabel}</time>
          ) : null}
          {views != null ? (
            <span className="inline-flex items-center gap-1 text-primary/90">
              <FontAwesomeIcon icon={faEye} className="h-3 w-3" aria-hidden />
              {views.toLocaleString()} views
            </span>
          ) : null}
        </div>
        <TitleTag className={titleClassName}>{article.title}</TitleTag>
      </div>

      <div className="px-6 py-6 md:px-10">
        <dl className="rounded-lg border border-outline-variant/25 bg-surface-container-lowest/50 px-4 py-2 md:px-5">
          <MetaRow label="Status">{article.status}</MetaRow>
          <MetaRow label="Published">{formatArticleDateTime(article.publishedAt)}</MetaRow>
          <MetaRow label="Created">{formatArticleDateTime(article.createdAt)}</MetaRow>
          <MetaRow label="Updated">{formatArticleDateTime(article.updatedAt)}</MetaRow>
          <MetaRow label="Views">{views != null ? views.toLocaleString() : "—"}</MetaRow>
          <MetaRow label="Article ID">
            <span className="inline-flex flex-wrap items-center gap-2">
              <FontAwesomeIcon icon={faHashtag} className="h-3 w-3 text-primary" aria-hidden />
              <span className="font-mono text-[11px] text-on-surface-variant">{article._id}</span>
            </span>
          </MetaRow>
        </dl>
      </div>

      {bodyMode === "excerpt" ? (
        <div className="px-6 pb-6 pt-2 md:px-10">
          <p className="mb-3 font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
            Preview
          </p>
          {previewText ? (
            <p className="line-clamp-6 font-body text-sm leading-relaxed text-on-surface-variant">{previewText}</p>
          ) : (
            <p className="font-body text-sm italic text-on-surface-variant/70">
              Open the article for the full story.
            </p>
          )}
        </div>
      ) : (
        <div className="px-6 pb-10 pt-2 md:px-10 md:pb-12">
          <p className="mb-4 font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
            Story
          </p>
          {articleContentIsHtml(article.content) ? (
            <div
              className="article-body max-w-none text-on-surface-variant [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-primary/40 [&_blockquote]:pl-4 [&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:font-headline [&_h2]:text-xl [&_h2]:font-bold [&_h2]:uppercase [&_h2]:text-on-surface [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:font-headline [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-on-surface [&_li]:mb-1 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-4 [&_p]:leading-relaxed [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6"
              dangerouslySetInnerHTML={{ __html: article.content }}
            />
          ) : (
            <div className="whitespace-pre-wrap font-body text-base leading-relaxed text-on-surface-variant">
              {article.content}
            </div>
          )}
        </div>
      )}
    </>
  );
}
