"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faNewspaper, faPlus, faSpinner, faExclamationTriangle,
  faTrash, faPen, faEye, faCircleCheck, faFilePen, faChartBar, faUpload } from
"@fortawesome/free-solid-svg-icons";
import { useArticles } from "@/contexts/ArticlesContext";
import { articlesService } from "@/features/articles/articles.service";
import { Article, ArticleStatus } from "@/features/articles/articles.types";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { canPerformAction } from "@/lib/permissions";
import { useAuth } from "@/contexts/AuthContext";
import { getEffectiveRole } from "@/features/auth/auth.types";
import { confirmAction, notifyError, notifySuccess } from "@/utils/alerts";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DashboardIconButton } from "@/components/dashboard/DashboardIconButton";
import { dashboardSelectClassName, dashboardTextareaClassName } from "@/lib/dashboard-field-classes";
import { cn } from "@/lib/utils";
import { useDashboardRouteCount } from "@/hooks/useDashboardRouteCount";
import { invalidateDashboardNavCountsCache } from "@/lib/dashboard-nav-counts";
import { DashboardStatLine } from "@/components/dashboard/DashboardStatLine";
import { uploadFileToStorage } from "@/features/storage/storage.service";
import { publicMediaSrc } from "@/lib/media-url";
import {
  DashboardPreviewHost,
  toPreviewRecord,
  type DashboardPreviewState } from
"@/components/dashboard/RecordPreviewModal";

const STATUS_STYLES: Record<ArticleStatus, string> = {
  DRAFT: "text-amber-400   bg-amber-400/10   border-amber-400/40",
  PUBLISHED: "text-emerald-400 bg-emerald-400/10 border-emerald-400/40"
};

const STATUS_ICON: Record<ArticleStatus, typeof faFilePen> = {
  DRAFT: faFilePen,
  PUBLISHED: faCircleCheck
};


function normalizeArticleStatus(raw: string | undefined): ArticleStatus {
  const s = String(raw ?? "").
  trim().
  toUpperCase();
  if (s === "PUBLISHED") return "PUBLISHED";
  return "DRAFT";
}

function toDatetimeLocalValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function createEmptyForm() {
  return {
    title: "",
    content: "",
    imageUrl: "",
    status: "DRAFT" as ArticleStatus,
    publishedAt: toDatetimeLocalValue(new Date())
  };
}

export default function ArticlesPage() {
  const createCoverFileRef = useRef<HTMLInputElement>(null);
  const editCoverFileRef = useRef<HTMLInputElement>(null);

  const { auth } = useAuth();
  const effectiveRole = auth.user ? getEffectiveRole(auth.user) : null;
  const canRead = effectiveRole ? canPerformAction(effectiveRole, 'articles', 'read') : false;
  const canCreate = effectiveRole ? canPerformAction(effectiveRole, 'articles', 'create') : false;
  const canDelete = effectiveRole ? canPerformAction(effectiveRole, 'articles', 'delete') : false;

  const totalArticles = useDashboardRouteCount("/dashboard/articles");

  const { articlesState, fetchArticles, createArticle, updateArticle, deleteArticle } = useArticles();
  const { articles, isLoading, error } = articlesState;

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ArticleStatus | "ALL">("ALL");

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(createEmptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createUploadingCover, setCreateUploadingCover] = useState(false);
  const [createDropActive, setCreateDropActive] = useState(false);

  const [editTarget, setEditTarget] = useState<Article | null>(null);
  const [editForm, setEditForm] = useState(createEmptyForm);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
  const [isLoadingEditDetails, setIsLoadingEditDetails] = useState(false);
  const [editUploadingCover, setEditUploadingCover] = useState(false);
  const [editDropActive, setEditDropActive] = useState(false);
  const [preview, setPreview] = useState<DashboardPreviewState>(null);

  const refreshArticles = useCallback(() => {
    if (!canRead) return;
    void fetchArticles();
  }, [canRead, fetchArticles]);

  useEffect(() => {
    void refreshArticles();
  }, [refreshArticles]);

  const visible = articles.filter((a) => {
    const matchesSearch = search === "" || a.title.toLowerCase().includes(search.toLowerCase()) || a.content.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "ALL" || a.status === filter;
    return matchesSearch && matchesFilter;
  });

  const draftCount = articles.filter((a) => a.status === 'DRAFT').length;
  const publishedCount = articles.filter((a) => a.status === 'PUBLISHED').length;

  const uploadCoverImage = async (file: File, mode: "create" | "edit") => {
    if (!file.type.startsWith("image/")) {
      await notifyError("Invalid file", "Drop/select an image file.");
      return;
    }

    if (mode === "create") setCreateUploadingCover(true);else
    setEditUploadingCover(true);
    try {
      const { url } = await uploadFileToStorage(file, "media");
      if (mode === "create") {
        setForm((prev) => ({ ...prev, imageUrl: url }));
      } else {
        setEditForm((prev) => ({ ...prev, imageUrl: url }));
      }
      await notifySuccess("Cover uploaded");
    } catch (error) {
      await notifyError("Upload failed", String(error));
    } finally {
      if (mode === "create") setCreateUploadingCover(false);else
      setEditUploadingCover(false);
    }
  };

  const onCreateCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await uploadCoverImage(file, "create");
  };

  const onEditCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await uploadCoverImage(file, "edit");
  };

  const onCreateDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCreateDropActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await uploadCoverImage(file, "create");
  };

  const onEditDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setEditDropActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await uploadCoverImage(file, "edit");
  };

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const result = await createArticle({
      title: form.title,
      content: form.content,
      imageUrl: form.imageUrl.trim(),
      status: form.status,
      publishedAt: new Date(form.publishedAt).toISOString()
    });
    setIsSubmitting(false);
    if (!result.success) {
      await notifyError("Failed to create article", result.error ?? "");
      return;
    }
    await notifySuccess("Article created");
    invalidateDashboardNavCountsCache();
    setForm(createEmptyForm());
    setShowCreate(false);
  };

  const openEdit = async (article: Article) => {
    setEditTarget(article);
    setIsLoadingEditDetails(true);
    setEditForm({
      title: article.title,
      content: article.content,
      imageUrl: "",
      status: article.status,
      publishedAt: article.publishedAt ? toDatetimeLocalValue(new Date(article.publishedAt)) : toDatetimeLocalValue(new Date())
    });
    try {
      const full = await articlesService.getArticleById(article._id);
      setEditForm({
        title: full.title ?? article.title,
        content: full.content ?? article.content,
        imageUrl:
          ((full as Article & { imageUrl?: string }).imageUrl ??
            (article as Article & { imageUrl?: string }).imageUrl ??
            ""),
        status: normalizeArticleStatus(full.status ?? article.status),
        publishedAt: full.publishedAt ?
          toDatetimeLocalValue(new Date(full.publishedAt)) :
          article.publishedAt ?
          toDatetimeLocalValue(new Date(article.publishedAt)) :
          toDatetimeLocalValue(new Date())
      });
    } catch {
      // keep row-level values if details endpoint fails
    } finally {
      setIsLoadingEditDetails(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editTarget) return;
    setIsSubmittingEdit(true);
    const result = await updateArticle(editTarget._id, {
      title: editForm.title,
      content: editForm.content,
      imageUrl: editForm.imageUrl.trim(),
      status: editForm.status,
      publishedAt: new Date(editForm.publishedAt).toISOString()
    });
    setIsSubmittingEdit(false);
    if (!result.success) {
      await notifyError("Update failed", result.error ?? "");
      return;
    }
    await notifySuccess("Article updated");
    invalidateDashboardNavCountsCache();
    setEditTarget(null);
  };

  const handleDelete = async (id: string) => {
    const confirmed = await confirmAction({
      title: "Delete this article?",
      text: "This article will be removed permanently.",
      confirmButtonText: "Delete article"
    });
    if (!confirmed) return;
    const result = await deleteArticle(id);
    if (!result.success) {
      await notifyError("Delete failed", result.error ?? "Failed to delete article.");
      return;
    }
    await notifySuccess("Article deleted");
    invalidateDashboardNavCountsCache();
  };

  const handlePublish = async (id: string) => {
    try {
      await articlesService.publishArticle(id);
      void refreshArticles();
    } catch {
      await notifyError("Failed to publish article", "");
    }
  };

  return (
    <RoleGuard route="/dashboard/articles">
      <div className="space-y-8 animate-in fade-in duration-500">

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-outline-variant/30 pb-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <FontAwesomeIcon icon={faNewspaper} className="w-6 h-6 text-primary drop-shadow-[0_0_5px_rgba(255,84,80,0.5)]" />
              <h1 className="text-3xl font-headline font-black tracking-tighter uppercase">Articles</h1>
            </div>
            <p className="text-neutral-400 font-body text-xs tracking-widest uppercase">
              TitanOS editorial content — drafts, publish workflow, and visibility
            </p>
            <DashboardStatLine label="Total articles" value={totalArticles} />
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {(['ALL', 'PUBLISHED', 'DRAFT'] as const).map((f) =>
            <button key={f} onClick={() => setFilter(f)}
            className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded border transition-colors ${
            filter === f ?
            'bg-primary/20 border-primary/60 text-primary' :
            'border-outline-variant/30 text-neutral-400 hover:border-primary/30 hover:text-neutral-200'}`
            }>
                {f}
              </button>
            )}
            {canCreate &&
            <DashboardIconButton
              icon={faPlus}
              label="New article"
              variant="primarySoft"
              onClick={() => setShowCreate(true)} />

            }
          </div>
        </div>

        <div className="glass-panel bg-surface-container-low/80 border border-outline-variant/30 p-4">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or content..." />
          
        </div>

        {!isLoading && !error && articles.length > 0 &&
        <div className="flex gap-6 text-xs font-body text-neutral-400">
            <span><span className="text-emerald-400 font-bold">{publishedCount}</span> published</span>
            <span><span className="text-amber-400 font-bold">{draftCount}</span> drafts</span>
          </div>
        }

        {!canRead &&
        <div className="h-40 flex flex-col items-center justify-center gap-3 bg-surface-container border border-outline-variant/30 rounded">
            <FontAwesomeIcon icon={faExclamationTriangle} className="w-6 h-6 text-neutral-500" />
            <span className="text-neutral-400 font-headline text-xs tracking-widest uppercase">You do not have access to articles.</span>
          </div>
        }
        {canRead && isLoading &&
        <div className="h-64 flex flex-col items-center justify-center gap-3">
            <FontAwesomeIcon icon={faSpinner} className="w-8 h-8 text-primary animate-spin" />
            <span className="text-neutral-500 font-headline text-xs tracking-widest uppercase">Loading articles...</span>
          </div>
        }
        {canRead && error &&
        <div className="h-40 flex flex-col items-center justify-center gap-3 bg-surface-container border border-error/30 rounded">
            <FontAwesomeIcon icon={faExclamationTriangle} className="w-6 h-6 text-error" />
            <span className="text-error font-headline text-xs tracking-widest uppercase">{error}</span>
          </div>
        }
        {canRead && !isLoading && !error && visible.length === 0 &&
        <div className="h-64 flex items-center justify-center bg-surface-container border border-outline-variant/30 rounded">
            <span className="text-neutral-500 font-headline text-xs tracking-widest uppercase">No articles found.</span>
          </div>
        }

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {canRead &&
          !isLoading &&
          !error &&
          visible.map((article) => {
            const status = normalizeArticleStatus(article.status);
            const statusIcon = STATUS_ICON[status];
            return (
              <div key={article._id}
              className="bg-surface-container border border-outline-variant/30 relative overflow-hidden group hover:border-primary/50 transition-colors flex flex-col">
              <div className="h-1 w-full bg-gradient-to-r from-primary/40 to-transparent" />

              <div className="p-6 flex flex-col gap-3 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 border rounded uppercase tracking-widest flex items-center gap-1.5 ${STATUS_STYLES[status]}`}>
                    <FontAwesomeIcon icon={statusIcon} className="w-2.5 h-2.5" />
                    {status}
                  </span>
                  {article.views !== undefined &&
                    <span className="flex items-center gap-1 text-[10px] text-neutral-500" title="Views">
                      <FontAwesomeIcon icon={faChartBar} className="w-2.5 h-2.5" />
                      {article.views}
                    </span>
                    }
                </div>

                <h2 className="text-base font-headline font-bold tracking-wide uppercase text-on-surface line-clamp-2">
                  {article.title}
                </h2>

                <p className="text-sm text-neutral-400 font-body line-clamp-3 flex-1">
                  {article.content}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-outline-variant/20">
                  <span className="text-[10px] text-neutral-600 uppercase tracking-widest">
                    {article.publishedAt ?
                      new Date(article.publishedAt).toLocaleDateString() :
                      article.createdAt ?
                      new Date(article.createdAt).toLocaleDateString() :
                      '—'}
                  </span>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <DashboardIconButton
                        type="button"
                        icon={faEye}
                        label="Preview"
                        variant="rowPreview"
                        onClick={() =>
                        setPreview({
                          title: "Article",
                          record: toPreviewRecord(article),
                          ...(status === "PUBLISHED" ?
                          { publicHref: `/articles/${article._id}` } :
                          {})
                        })
                        } />
                      
                    {canCreate && status === "DRAFT" &&
                      <button onClick={() => handlePublish(article._id)}
                      className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 uppercase tracking-widest flex items-center gap-1">
                        <FontAwesomeIcon icon={faCircleCheck} className="w-3 h-3" />
                        Publish
                      </button>
                      }
                    {canCreate &&
                      <button onClick={() => void openEdit(article)} className="text-neutral-400 hover:text-white p-1">
                        <FontAwesomeIcon icon={faPen} className="w-3 h-3" />
                      </button>
                      }
                    {canDelete &&
                      <button onClick={() => handleDelete(article._id)} className="text-error hover:text-red-400 p-1">
                        <FontAwesomeIcon icon={faTrash} className="w-3 h-3" />
                      </button>
                      }
                  </div>
                </div>
              </div>
            </div>);

          })}
        </div>

        <DashboardPreviewHost preview={preview} onClose={() => setPreview(null)} />

        <Modal
          open={showCreate}
          onClose={() => setShowCreate(false)}
          title="New Article"
          description="Create a new TitanOS article.">
          
          <form onSubmit={handleCreate} className="space-y-4">
            <Input
              label="Title"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              required
              placeholder="Article title" />
            <Input
              label="Cover Image URL"
              value={form.imageUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
              placeholder="https://example.com/cover.jpg" />
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Upload cover image</label>
              <input
                ref={createCoverFileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                tabIndex={-1}
                onChange={onCreateCoverFile} />
              <div
                role="button"
                tabIndex={0}
                aria-disabled={createUploadingCover}
                onClick={() => !createUploadingCover && createCoverFileRef.current?.click()}
                onKeyDown={(e) => {
                  if (createUploadingCover) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    createCoverFileRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCreateDropActive(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCreateDropActive(false);
                }}
                onDrop={onCreateDrop}
                className={cn(
                  "w-full cursor-pointer border border-dashed px-3 py-4 text-center transition-colors rounded-none",
                  createDropActive ? "border-primary bg-primary/10" : "border-outline-variant/60",
                  createUploadingCover && "pointer-events-none cursor-not-allowed opacity-60"
                )}>
                {createUploadingCover ?
                <span className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-neutral-300">
                    <FontAwesomeIcon icon={faSpinner} className="w-4 h-4 animate-spin text-primary" />
                    Uploading…
                  </span> :
                <span className="flex flex-col items-center gap-1.5 text-[11px] uppercase tracking-widest text-neutral-400">
                    <FontAwesomeIcon icon={faUpload} className="w-5 h-5 text-primary/80" />
                    <span>Drop image here or click to browse</span>
                  </span>}
              </div>
              {form.imageUrl.trim() ?
              <div className="mt-2 flex items-center gap-3">
                  <img src={publicMediaSrc(form.imageUrl) ?? form.imageUrl} alt="" className="h-16 w-24 object-cover border border-outline-variant/40 bg-black/20" />
                  <Button type="button" variant="ghost" className="rounded-none text-[10px] uppercase tracking-widest text-error hover:text-error" onClick={() => setForm((prev) => ({ ...prev, imageUrl: "" }))}>
                    Clear cover
                  </Button>
                </div> :
              null}
            </div>
            
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Content</label>
              <textarea
                value={form.content}
                onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
                required
                rows={5}
                placeholder="Write your article content here..."
                className={cn(dashboardTextareaClassName, "resize-none")} />
              
            </div>
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as ArticleStatus }))}
                className={dashboardSelectClassName}>
                
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
              </select>
            </div>
            <Input
              label="Published At"
              type="datetime-local"
              value={form.publishedAt}
              onChange={(e) => setForm((prev) => ({ ...prev, publishedAt: e.target.value }))}
              required />
            
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" className="rounded-none" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-none bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary disabled:opacity-60">
                
                {isSubmitting ? "Creating..." : "Create"}
              </Button>
            </div>
          </form>
        </Modal>

        <Modal
          open={Boolean(editTarget)}
          onClose={() => setEditTarget(null)}
          title="Edit Article"
          description="Update article content and status.">
          
          {editTarget &&
          <form onSubmit={handleEditSubmit} className="space-y-4">
              {isLoadingEditDetails ?
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-neutral-500">
                  <FontAwesomeIcon icon={faSpinner} className="w-3 h-3 animate-spin" />
                  Loading full article details...
                </div> :
            null}
              <Input
              label="Title"
              value={editForm.title}
              onChange={(e) => setEditForm((prev) => ({ ...prev, title: e.target.value }))}
              required />
              <Input
              label="Cover Image URL"
              value={editForm.imageUrl}
              onChange={(e) => setEditForm((prev) => ({ ...prev, imageUrl: e.target.value }))} />
              <div>
                <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Upload cover image</label>
                <input
                  ref={editCoverFileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={onEditCoverFile} />
                <div
                  role="button"
                  tabIndex={0}
                  aria-disabled={editUploadingCover}
                  onClick={() => !editUploadingCover && editCoverFileRef.current?.click()}
                  onKeyDown={(e) => {
                    if (editUploadingCover) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      editCoverFileRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setEditDropActive(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setEditDropActive(false);
                  }}
                  onDrop={onEditDrop}
                  className={cn(
                    "w-full cursor-pointer border border-dashed px-3 py-4 text-center transition-colors rounded-none",
                    editDropActive ? "border-primary bg-primary/10" : "border-outline-variant/60",
                    editUploadingCover && "pointer-events-none cursor-not-allowed opacity-60"
                  )}>
                  {editUploadingCover ?
                  <span className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-neutral-300">
                      <FontAwesomeIcon icon={faSpinner} className="w-4 h-4 animate-spin text-primary" />
                      Uploading…
                    </span> :
                  <span className="flex flex-col items-center gap-1.5 text-[11px] uppercase tracking-widest text-neutral-400">
                      <FontAwesomeIcon icon={faUpload} className="w-5 h-5 text-primary/80" />
                      <span>Drop image here or click to browse</span>
                    </span>}
                </div>
                {editForm.imageUrl.trim() ?
                <div className="mt-2 flex items-center gap-3">
                    <img src={publicMediaSrc(editForm.imageUrl) ?? editForm.imageUrl} alt="" className="h-16 w-24 object-cover border border-outline-variant/40 bg-black/20" />
                    <Button type="button" variant="ghost" className="rounded-none text-[10px] uppercase tracking-widest text-error hover:text-error" onClick={() => setEditForm((prev) => ({ ...prev, imageUrl: "" }))}>
                      Clear cover
                    </Button>
                  </div> :
                null}
              </div>
            
              <div>
                <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Content</label>
                <textarea
                value={editForm.content}
                onChange={(e) => setEditForm((prev) => ({ ...prev, content: e.target.value }))}
                required
                rows={5}
                className={cn(dashboardTextareaClassName, "resize-none")} />
              
              </div>
              <div>
                <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Status</label>
                <select
                value={editForm.status}
                onChange={(e) => setEditForm((prev) => ({ ...prev, status: e.target.value as ArticleStatus }))}
                className={dashboardSelectClassName}>
                
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                </select>
              </div>
              <Input
              label="Published At"
              type="datetime-local"
              value={editForm.publishedAt}
              onChange={(e) => setEditForm((prev) => ({ ...prev, publishedAt: e.target.value }))}
              required />
            
              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="ghost" className="rounded-none" onClick={() => setEditTarget(null)}>
                  Cancel
                </Button>
                <Button
                type="submit"
                disabled={isSubmittingEdit}
                className="rounded-none bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary disabled:opacity-60">
                
                  {isSubmittingEdit ? "Saving..." : "Save"}
                </Button>
              </div>
            </form>
          }
        </Modal>

      </div>
    </RoleGuard>);

}
