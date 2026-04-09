import type { Article } from "@/features/articles/articles.types";
import { publicMediaSrc } from "@/lib/media-url";

const ARTICLE_COVER_PLACEHOLDERS = [
"/images/article-1.jpg",
"/images/article-2.jpg",
"/images/article-3.jpg"] as
const;

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(31, h) + s.charCodeAt(i) | 0;
  }
  return Math.abs(h);
}


export function articleCoverPlaceholder(articleId: string): string {
  const i = hashString(articleId) % ARTICLE_COVER_PLACEHOLDERS.length;
  return ARTICLE_COVER_PLACEHOLDERS[i]!;
}

export function articleCoverSrc(article: Article): string {
  const record = article as Article & { image?: string; imageUrl?: string; cover?: string };
  const candidate = record.imageUrl ?? record.image ?? record.cover;
  if (typeof candidate === "string" && candidate.trim()) {
    return publicMediaSrc(candidate) ?? candidate.trim();
  }
  return articleCoverPlaceholder(article._id);
}

export function articleIsPublished(a: Article): boolean {
  return String(a.status ?? "").toUpperCase() === "PUBLISHED";
}

export function excerptFromContent(htmlOrText: string, max = 180): string {
  const plain = (htmlOrText ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (plain.length <= max) return plain;
  return `${plain.slice(0, max).trim()}…`;
}

export function formatArticleDate(a: Article): string {
  const raw = a.publishedAt || a.createdAt || "";
  const t = Date.parse(raw);
  if (!Number.isFinite(t)) return "";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(t);
}

export function formatArticleDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const t = Date.parse(iso);
  return Number.isFinite(t) ? new Date(t).toLocaleString() : "—";
}

export function articleContentIsHtml(s: string): boolean {
  return /<\/?[a-z][\s\S]*>/i.test(s);
}

export function articleRecencyMs(a: Article): number {
  const raw = a.createdAt || a.publishedAt || a.updatedAt || "";
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : 0;
}
