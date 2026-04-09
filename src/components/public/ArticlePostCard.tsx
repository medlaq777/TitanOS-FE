"use client";

import Link from "next/link";
import { MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight } from "@fortawesome/free-solid-svg-icons";
import type { Article } from "@/features/articles/articles.types";
import { useAuth } from "@/contexts/AuthContext";
import { ArticleFullDetails } from "./ArticleFullDetails";

type Props = {
  article: Article;
  coverImage: string;
  imagePriority?: boolean;
};

export function ArticlePostCard({ article, coverImage, imagePriority }: Props) {
  const router = useRouter();
  const { isAuthenticated, auth } = useAuth();
  const articleHref = `/articles/${article._id}`;
  const onReadMore = (event: MouseEvent<HTMLAnchorElement>) => {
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
    <article className="overflow-hidden border border-outline-variant/30 bg-surface-container-low/70 shadow-[0_0_0_1px_rgba(255,255,255,0.03)]">
      <ArticleFullDetails
        article={article}
        coverImage={coverImage}
        titleLevel="h2"
        bodyMode="excerpt"
        imagePriority={imagePriority}
      />
      <div className="border-t border-outline-variant/20 px-6 pb-8 pt-2 md:px-10 md:pb-10">
        <Link
          href={articleHref}
          onClick={onReadMore}
          className="inline-flex items-center gap-2 font-headline text-[10px] font-black uppercase tracking-[0.2em] text-primary transition-colors hover:text-primary-container"
        >
          Read full story
          <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
        </Link>
      </div>
    </article>
  );
}
