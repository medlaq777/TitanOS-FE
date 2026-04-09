"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { AdminModuleShell } from "@/components/dashboard/AdminModuleShell";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faImages, faPlus, faSpinner, faUpload } from "@fortawesome/free-solid-svg-icons";
import {
  formValuesToApiCreate,
  formValuesToApiUpdate,
  galleriesService } from
"@/features/galleries/galleries.service";
import { Gallery } from "@/features/galleries/galleries.types";
import { matchesService } from "@/features/matches/matches.service";
import { DataTable, TableCell, TableHeadRow, TableHeaderCell } from "@/components/ui/table";
import { getApiErrorMessage } from "@/services/api";
import { galleryFormSchema, GalleryFormValues } from "@/schemas/gallery.schema";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { DashboardIconButton } from "@/components/dashboard/DashboardIconButton";
import { confirmAction, notifyError, notifySuccess } from "@/utils/alerts";
import { RowEditDelete } from "@/components/dashboard/RowEditDelete";
import {
  DashboardPreviewHost,
  toPreviewRecord,
  type DashboardPreviewState } from
"@/components/dashboard/RecordPreviewModal";
import { buildMatchLabelMap, formatMatchLabel, lookupLabel, shortObjectId } from "@/lib/dashboard-labels";
import type { Match } from "@/features/matches/matches.types";
import { dashboardSelectClassName } from "@/lib/dashboard-field-classes";
import { cn } from "@/lib/utils";
import { publicMediaSrc } from "@/lib/media-url";
import { uploadFileToStorage } from "@/features/storage/storage.service";
import { matchesAdminSearch } from "@/lib/admin-table-search";
import { invalidateDashboardNavCountsCache } from "@/lib/dashboard-nav-counts";
import { AdminTableSection, AdminTableToolbar } from "@/components/dashboard/AdminTableToolbar";
import { useDashboardTableSort } from "@/hooks/useDashboardTableSort";
import { sortRows, compareText } from "@/lib/sort-utils";

const galleryDefaults: GalleryFormValues = {
  title: "",
  matchId: "",
  coverImageUrl: "",
  mediaType: "image"
};
const PAGE_SIZE = 5;

type GallerySortKey = "title" | "match";

function normalizeGalleryMediaType(raw: string | undefined): "image" | "video" {
  const s = (raw ?? "").toLowerCase();
  return s === "video" ? "video" : "image";
}

function coverSrc(g: Gallery): string | undefined {
  const raw = g.coverImageUrl ?? g.url;
  if (!raw) return undefined;
  return publicMediaSrc(raw) ?? raw;
}

export default function GalleriesPage() {
  const galleryFileRef = useRef<HTMLInputElement>(null);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [coverDropActive, setCoverDropActive] = useState(false);

  const [rows, setRows] = useState<Gallery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Gallery | null>(null);
  const [preview, setPreview] = useState<DashboardPreviewState>(null);
  const [matchMap, setMatchMap] = useState<Map<string, string>>(() => new Map());
  const [matchesList, setMatchesList] = useState<Match[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { sortKey, dir, toggleSort } = useDashboardTableSort<GallerySortKey>();

  const sortedMatches = useMemo(() => {
    return [...matchesList].sort((a, b) => {
      const ta = new Date(a.scheduledAt).getTime();
      const tb = new Date(b.scheduledAt).getTime();
      return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
    });
  }, [matchesList]);

  const filtered = useMemo(() => {
    return rows.filter((g) =>
    matchesAdminSearch(
      search,
      g._id,
      g.title,
      g.matchId,
      g.mediaType,
      g.url,
      g.coverImageUrl,
      lookupLabel(matchMap, g.matchId ?? "")
    )
    );
  }, [rows, search, matchMap]);

  const sortedFiltered = useMemo(
    () =>
    sortRows(filtered, sortKey, dir, {
      title: (a, b) => compareText(a.title, b.title),
      match: (a, b) =>
      compareText(lookupLabel(matchMap, a.matchId ?? ""), lookupLabel(matchMap, b.matchId ?? ""))
    }),
    [filtered, sortKey, dir, matchMap]
  );

  const totalPages = Math.max(1, Math.ceil(sortedFiltered.length / PAGE_SIZE));
  const paged = useMemo(
    () => sortedFiltered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [sortedFiltered, page]
  );

  useEffect(() => {
    setPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  useEffect(() => {
    setPage(1);
  }, [sortKey, dir]);

  const form = useForm<GalleryFormValues>({
    resolver: zodResolver(galleryFormSchema),
    defaultValues: galleryDefaults
  });

  const coverImageUrlWatch = form.watch("coverImageUrl");
  const mediaTypeWatch = form.watch("mediaType");

  const applyUploadedFile = async (file: File) => {
    setGalleryUploading(true);
    try {
      const { url } = await uploadFileToStorage(file, "galleries");
      const isVideo = file.type.startsWith("video/");
      form.setValue("coverImageUrl", url, { shouldValidate: true, shouldDirty: true });
      form.setValue("mediaType", isVideo ? "video" : "image", { shouldValidate: true, shouldDirty: true });
      await notifySuccess("File uploaded — cover URL is set.");
    } catch (err) {
      await notifyError("Upload failed", getApiErrorMessage(err, "Request failed"));
    } finally {
      setGalleryUploading(false);
    }
  };

  const onGalleryFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await applyUploadedFile(file);
  };

  const onCoverDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCoverDropActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      void notifyError("Invalid file", "Drop an image or video file.");
      return;
    }
    await applyUploadedFile(file);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, matches] = await Promise.all([
      galleriesService.list(),
      matchesService.getMatches().catch(() => [])]
      );
      setRows(data);
      setMatchesList(matches);
      setMatchMap(buildMatchLabelMap(matches));
    } catch (e) {
      setError(getApiErrorMessage(e, "Failed to load galleries"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const closeModal = () => {
    setOpen(false);
    setEditing(null);
    form.reset(galleryDefaults);
  };

  const openCreate = () => {
    setEditing(null);
    form.reset(galleryDefaults);
    setOpen(true);
  };

  const openEdit = (g: Gallery) => {
    setEditing(g);
    form.reset({
      title: g.title,
      matchId: g.matchId ?? "",
      coverImageUrl: g.coverImageUrl ?? g.url ?? "",
      mediaType: normalizeGalleryMediaType(g.mediaType)
    });
    setOpen(true);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (editing) {
        await galleriesService.update(editing._id, formValuesToApiUpdate(values));
        await notifySuccess("Gallery updated");
        invalidateDashboardNavCountsCache();
      } else {
        await galleriesService.create(formValuesToApiCreate(values));
        await notifySuccess("Gallery created");
        invalidateDashboardNavCountsCache();
      }
      closeModal();
      void load();
    } catch (e) {
      await notifyError(editing ? "Update failed" : "Create failed", getApiErrorMessage(e, "Request failed"));
    }
  });

  const remove = async (id: string) => {
    const ok = await confirmAction({
      title: "Delete gallery?",
      text: "This gallery will be removed.",
      confirmButtonText: "Delete"
    });
    if (!ok) return;
    try {
      await galleriesService.remove(id);
      await notifySuccess("Gallery deleted");
      invalidateDashboardNavCountsCache();
      void load();
    } catch (e) {
      await notifyError("Delete failed", getApiErrorMessage(e, "Request failed"));
    }
  };

  return (
    <RoleGuard route="/dashboard/galleries">
      <AdminModuleShell
        icon={faImages}
        title="Galleries"
        subtitle="Match-linked media (API: title, URL, media type, match)."
        dashboardRoute="/dashboard/galleries"
        statLabel="Total galleries">
        
        {loading ?
        <div className="flex items-center gap-3 text-neutral-400 text-xs uppercase tracking-widest py-12">
            <FontAwesomeIcon icon={faSpinner} className="w-4 h-4 animate-spin text-primary" />
            Loading…
          </div> :
        null}
        {error ?
        <div className="border border-error/30 bg-error/5 text-error text-xs uppercase tracking-widest p-4">{error}</div> :
        null}

        {!loading && !error ?
        <>
            <AdminTableSection
            toolbar={
            <AdminTableToolbar
              searchValue={search}
              onSearchChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              searchPlaceholder="Search by title, match, media…"
              searchLabel="Search galleries"
              actions={
              <DashboardIconButton icon={faPlus} label="New gallery" variant="primary" onClick={openCreate} />
              } />

            }>
            
            <DataTable>
              <thead className="bg-black/20">
                <TableHeadRow>
                  <TableHeaderCell>Title</TableHeaderCell>
                  <TableHeaderCell>Cover</TableHeaderCell>
                  <TableHeaderCell>Match</TableHeaderCell>
                  <TableHeaderCell />
                </TableHeadRow>
              </thead>
              <tbody>
                {paged.map((g) => {
                  const src = coverSrc(g);
                  return (
                    <tr key={g._id} className="border-t border-outline-variant/20">
                      <TableCell className="font-headline uppercase text-sm">{g.title}</TableCell>
                      <TableCell className="max-w-[200px]">
                        {src ?
                        <div className="flex items-center gap-2 min-w-0">
                            <img
                            src={src}
                            alt=""
                            className="h-10 w-14 shrink-0 object-cover border border-outline-variant/30 bg-black/20" />
                          
                            <span className="text-xs text-neutral-500 truncate" title={src}>
                              {src}
                            </span>
                          </div> :

                        "—"
                        }
                      </TableCell>
                      <TableCell className="min-w-0 max-w-[220px] text-xs truncate" title={g.matchId ?? undefined}>
                        {g.matchId ? lookupLabel(matchMap, g.matchId) : "—"}
                      </TableCell>
                      <TableCell>
                        <RowEditDelete
                          onPreview={() =>
                          setPreview({
                            title: `Gallery · ${g.title}`,
                            record: toPreviewRecord(g),
                            publicHref: g.matchId ? `/matches/${g.matchId}` : undefined,
                            publicLabel: g.matchId ? "Open match page" : undefined
                          })
                          }
                          onEdit={() => openEdit(g)}
                          onDelete={() => void remove(g._id)} />
                        
                      </TableCell>
                    </tr>);

                })}
                {sortedFiltered.length === 0 ?
                <tr>
                    <TableCell colSpan={4} className="py-10 text-center text-xs uppercase tracking-widest text-neutral-500">
                      {rows.length === 0 ?
                    "No galleries returned from the API yet." :
                    "No galleries match your search."}
                    </TableCell>
                  </tr> :
                null}
              </tbody>
            </DataTable>
          </AdminTableSection>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </> :
        null}

        <DashboardPreviewHost preview={preview} onClose={() => setPreview(null)} />

        <Modal
          open={open}
          onClose={closeModal}
          title={editing ? "Edit gallery" : "Create gallery"}
          description="Add a cover by uploading to storage (recommended) or paste a media URL. The API stores that URL on the gallery record.">
          
          <form
            onSubmit={onSubmit}
            className="flex max-h-[min(68vh,440px)] flex-col overflow-hidden sm:max-h-[min(72vh,480px)]">
            
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain pr-1 [scrollbar-gutter:stable]">
            <Input id="gal-title" label="Title" {...form.register("title")} />
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">
                Cover image or video
              </label>
              <p className="text-[10px] text-neutral-500 mb-2 leading-relaxed">
                Upload or paste a URL. Files go to the <span className="text-neutral-400">galleries</span> folder in storage.
              </p>
              <input
                  ref={galleryFileRef}
                  type="file"
                  accept="image/*,video/*"
                  className="sr-only"
                  tabIndex={-1}
                  aria-label="Choose image or video file for gallery cover"
                  onChange={onGalleryFile} />
                
              <div
                  role="button"
                  tabIndex={0}
                  aria-disabled={galleryUploading}
                  onClick={() => {
                    if (!galleryUploading) galleryFileRef.current?.click();
                  }}
                  onKeyDown={(e) => {
                    if (galleryUploading) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      galleryFileRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setCoverDropActive(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setCoverDropActive(false);
                  }}
                  onDrop={onCoverDrop}
                  className={cn(
                    "w-full cursor-pointer border border-dashed px-3 py-4 text-center transition-colors rounded-none",
                    "bg-black/10 hover:bg-black/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    coverDropActive ? "border-primary bg-primary/10" : "border-outline-variant/60",
                    galleryUploading && "pointer-events-none cursor-not-allowed opacity-60"
                  )}>
                  
                {galleryUploading ?
                  <span className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-neutral-300">
                    <FontAwesomeIcon icon={faSpinner} className="w-4 h-4 animate-spin text-primary" />
                    Uploading…
                  </span> :

                  <span className="flex flex-col items-center gap-1.5 text-[11px] uppercase tracking-widest text-neutral-400">
                    <FontAwesomeIcon icon={faUpload} className="w-5 h-5 text-primary/80" />
                    <span>Drop here or click to browse</span>
                    <span className="text-[10px] font-normal normal-case tracking-normal text-neutral-500">
                      Images & video (e.g. PNG, WebP, MP4)
                    </span>
                  </span>
                  }
              </div>
              {coverImageUrlWatch?.trim() ?
                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start">
                  <div className="shrink-0 overflow-hidden border border-outline-variant/40 bg-black/30">
                    {mediaTypeWatch === "video" ?
                    <video
                      src={publicMediaSrc(coverImageUrlWatch) ?? coverImageUrlWatch}
                      className="h-16 w-28 object-cover sm:h-20 sm:w-36"
                      muted
                      playsInline
                      preload="metadata" /> :



                    <img
                      src={publicMediaSrc(coverImageUrlWatch) ?? coverImageUrlWatch}
                      alt=""
                      className="h-16 w-28 object-cover sm:h-20 sm:w-36" />

                    }
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-[10px] uppercase tracking-widest text-neutral-500">Preview</p>
                    <p className="line-clamp-2 break-all font-mono text-[10px] text-neutral-400" title={coverImageUrlWatch}>
                      {coverImageUrlWatch}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      className="rounded-none px-0 text-[10px] uppercase tracking-widest text-error hover:text-error"
                      onClick={() => {
                        form.setValue("coverImageUrl", "", { shouldValidate: true, shouldDirty: true });
                      }}>
                      
                      Clear cover
                    </Button>
                  </div>
                </div> :
                null}
              <div className="mt-3">
                <Input
                    id="gal-cover"
                    label="Or paste media URL"
                    placeholder="https://…"
                    {...form.register("coverImageUrl")} />
                  
              </div>
              {form.formState.errors.coverImageUrl ?
                <p className="mt-1 text-xs text-error">{form.formState.errors.coverImageUrl.message}</p> :
                null}
            </div>
            <div>
              <label htmlFor="gal-match" className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">
                Match
              </label>
              <select
                  id="gal-match"
                  {...form.register("matchId")}
                  className={dashboardSelectClassName}>
                  
                <option value="">Choose a match…</option>
                {editing?.matchId && !sortedMatches.some((m) => m._id === editing.matchId) ?
                  <option value={editing.matchId}>
                    {lookupLabel(matchMap, editing.matchId)} ({shortObjectId(editing.matchId)})
                  </option> :
                  null}
                {sortedMatches.map((m) =>
                  <option key={m._id} value={m._id}>
                    {formatMatchLabel(m)}
                  </option>
                  )}
              </select>
              {form.formState.errors.matchId ?
                <p className="mt-1 text-xs text-error">{form.formState.errors.matchId.message}</p> :
                null}
              {sortedMatches.length === 0 ?
                <p className="mt-2 text-[10px] uppercase tracking-widest text-neutral-500">
                  No matches loaded — check the API or try refreshing the page.
                </p> :
                null}
            </div>
            <div>
              <label htmlFor="gal-type" className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">
                Media type
              </label>
              <p className="text-[10px] text-neutral-500 mb-2">
                Set automatically when you upload; adjust here if you pasted a URL.
              </p>
              <select id="gal-type" {...form.register("mediaType")} className={dashboardSelectClassName}>
                <option value="image">image</option>
                <option value="video">video</option>
              </select>
            </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-outline-variant/30 bg-surface-container-low/98 pt-4 mt-4 -mx-6 px-6">
              <Button type="button" variant="ghost" className="rounded-none" onClick={closeModal}>
                Cancel
              </Button>
              <Button type="submit" className="rounded-none bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary">
                {editing ? "Save" : "Create"}
              </Button>
            </div>
          </form>
        </Modal>
      </AdminModuleShell>
    </RoleGuard>);

}
