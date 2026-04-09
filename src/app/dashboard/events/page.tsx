"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { AdminModuleShell } from "@/components/dashboard/AdminModuleShell";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarDays, faPlus, faSpinner, faUpload } from "@fortawesome/free-solid-svg-icons";
import { eventsService } from "@/features/events/events.service";
import { TitanEvent } from "@/features/events/events.types";
import { useAuth } from "@/contexts/AuthContext";
import { formatEventDateTime } from "@/lib/event-display";
import { DataTable, TableCell, TableHeadRow, TableHeaderCell } from "@/components/ui/table";
import { getApiErrorMessage } from "@/services/api";
import { eventFormSchema, EventFormValues } from "@/schemas/event.schema";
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
import { dashboardSelectClassName, dashboardTextareaClassName } from "@/lib/dashboard-field-classes";
import { cn } from "@/lib/utils";
import { toDatetimeLocalInput } from "@/lib/datetime-local";
import { matchesAdminSearch } from "@/lib/admin-table-search";
import { invalidateDashboardNavCountsCache } from "@/lib/dashboard-nav-counts";
import { AdminTableSection, AdminTableToolbar } from "@/components/dashboard/AdminTableToolbar";
import { useDashboardTableSort } from "@/hooks/useDashboardTableSort";
import { sortRows, compareText, compareIsoDate } from "@/lib/sort-utils";
import { uploadFileToStorage } from "@/features/storage/storage.service";
import { publicMediaSrc } from "@/lib/media-url";

const eventDefaults: EventFormValues = {
  title: "",
  description: "",
  venue: "",
  imageUrl: "",
  startsAt: "",
  endsAt: "",
  status: "SCHEDULED",
  capacity: ""
};
const PAGE_SIZE = 5;

type EventSortKey = "title" | "venue" | "starts" | "status";

export default function EventsPage() {
  const eventFileRef = useRef<HTMLInputElement>(null);
  const { auth } = useAuth();
  const [rows, setRows] = useState<TitanEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TitanEvent | null>(null);
  const [preview, setPreview] = useState<DashboardPreviewState>(null);
  const [eventUploading, setEventUploading] = useState(false);
  const [imageDropActive, setImageDropActive] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { sortKey, dir, toggleSort } = useDashboardTableSort<EventSortKey>();

  const filtered = useMemo(() => {
    return rows.filter((ev) =>
    matchesAdminSearch(
      search,
      ev._id,
      ev.title,
      ev.description,
      ev.venue,
      ev.status,
      formatEventDateTime(ev.startsAt)
    )
    );
  }, [rows, search]);

  const sortedFiltered = useMemo(
    () =>
    sortRows(filtered, sortKey, dir, {
      title: (a, b) => compareText(a.title, b.title),
      venue: (a, b) => compareText(a.venue, b.venue),
      starts: (a, b) => compareIsoDate(a.startsAt, b.startsAt),
      status: (a, b) => compareText(a.status, b.status)
    }),
    [filtered, sortKey, dir]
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

  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: eventDefaults
  });
  const imageUrlWatch = form.watch("imageUrl");

  const applyUploadedImage = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      await notifyError("Invalid file", "Drop/select an image file.");
      return;
    }
    setEventUploading(true);
    try {
      const { url } = await uploadFileToStorage(file, "media");
      form.setValue("imageUrl", url, { shouldValidate: true, shouldDirty: true });
      await notifySuccess("Image uploaded");
    } catch (e) {
      await notifyError("Upload failed", getApiErrorMessage(e, "Request failed"));
    } finally {
      setEventUploading(false);
    }
  };

  const onEventFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await applyUploadedImage(file);
  };

  const onEventImageDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImageDropActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await applyUploadedImage(file);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await eventsService.list();
      setRows(data);
    } catch (e) {
      setError(getApiErrorMessage(e, "Failed to load events"));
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
    form.reset(eventDefaults);
  };

  const openCreate = () => {
    setEditing(null);
    form.reset(eventDefaults);
    setOpen(true);
  };

  const openEdit = async (ev: TitanEvent) => {
    setEditing(ev);
    form.reset({
      title: ev.title,
      description: ev.description ?? "",
      venue: ev.venue ?? "",
      imageUrl: ev.imageUrl ?? "",
      startsAt: toDatetimeLocalInput(ev.startsAt),
      endsAt: toDatetimeLocalInput(ev.endsAt),
      status: ev.status,
      capacity: ev.capacity != null ? String(ev.capacity) : ""
    });
    try {
      const full = await eventsService.getById(ev._id);
      form.reset({
        title: full.title,
        description: full.description ?? "",
        venue: full.venue ?? "",
        imageUrl: full.imageUrl ?? "",
        startsAt: toDatetimeLocalInput(full.startsAt),
        endsAt: toDatetimeLocalInput(full.endsAt),
        status: full.status,
        capacity: full.capacity != null ? String(full.capacity) : ""
      });
    } catch {
      // keep current values if detail fetch fails
    }
    setOpen(true);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const userId = auth.user?.id ?? "";
    if (!editing && !userId) {
      await notifyError("Cannot create event", "You must be signed in with a valid user id.");
      return;
    }
    try {
      const base = {
        title: values.title,
        description: values.description,
        venue: values.venue,
        imageUrl: values.imageUrl?.trim() || undefined,
        startsAt: new Date(values.startsAt).toISOString(),
        endsAt: values.endsAt ? new Date(values.endsAt).toISOString() : undefined,
        status: values.status,
        capacity: values.capacity && values.capacity.trim() !== "" ? Number(values.capacity) : undefined
      };
      if (editing) {
        await eventsService.update(editing._id, base);
        await notifySuccess("Event updated");
        invalidateDashboardNavCountsCache();
      } else {
        await eventsService.create({ userId, ...base });
        await notifySuccess("Event created");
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
      title: "Delete event?",
      text: "This event will be removed.",
      confirmButtonText: "Delete"
    });
    if (!ok) return;
    try {
      await eventsService.remove(id);
      await notifySuccess("Event deleted");
      invalidateDashboardNavCountsCache();
      void load();
    } catch (e) {
      await notifyError("Delete failed", getApiErrorMessage(e, "Request failed"));
    }
  };

  return (
    <RoleGuard route="/dashboard/events">
      <AdminModuleShell
        icon={faCalendarDays}
        title="Events"
        subtitle="Stadium and club events for TitanOS fans."
        dashboardRoute="/dashboard/events"
        statLabel="Total events">
        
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
              searchPlaceholder="Search by title, venue, status…"
              searchLabel="Search events"
              actions={
              <DashboardIconButton icon={faPlus} label="New event" variant="primary" onClick={openCreate} />
              } />

            }>
            
            <DataTable>
              <thead className="bg-black/20">
                <TableHeadRow>
                  <TableHeaderCell>Title</TableHeaderCell>
                  <TableHeaderCell>Venue</TableHeaderCell>
                  <TableHeaderCell>Starts</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell />
                </TableHeadRow>
              </thead>
              <tbody>
                {paged.map((ev) =>
                <tr key={ev._id} className="border-t border-outline-variant/20">
                    <TableCell className="font-headline uppercase text-sm">{ev.title}</TableCell>
                    <TableCell className="text-xs text-neutral-500">{ev.venue ?? "—"}</TableCell>
                    <TableCell className="text-xs">{formatEventDateTime(ev.startsAt)}</TableCell>
                    <TableCell>{ev.status}</TableCell>
                    <TableCell>
                      <RowEditDelete
                      onPreview={() =>
                      setPreview({
                        title: `Event · ${ev.title}`,
                        record: toPreviewRecord(ev),
                        publicHref: `/events/${ev._id}`
                      })
                      }
                      onEdit={() => void openEdit(ev)}
                      onDelete={() => void remove(ev._id)} />
                    
                    </TableCell>
                  </tr>
                )}
                {sortedFiltered.length === 0 ?
                <tr>
                    <TableCell colSpan={5} className="py-10 text-center text-xs uppercase tracking-widest text-neutral-500">
                      {rows.length === 0 ?
                    "No events returned from the API yet." :
                    "No events match your search."}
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
          title={editing ? "Edit event" : "Create event"}
          description="Schedule a TitanOS event window.">
          
          <form onSubmit={onSubmit} className="space-y-4">
            <Input id="ev-title" label="Title" {...form.register("title")} />
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Description</label>
              <textarea
                {...form.register("description")}
                rows={3}
                className={cn(dashboardTextareaClassName, "min-h-0 resize-none")} />
              
            </div>
            <Input id="ev-venue" label="Venue" {...form.register("venue")} />
            <Input id="ev-image" label="Image URL" placeholder="https://..." {...form.register("imageUrl")} />
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">
                Upload event image
              </label>
              <input
                ref={eventFileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                tabIndex={-1}
                onChange={onEventFile} />
              <div
                role="button"
                tabIndex={0}
                aria-disabled={eventUploading}
                onClick={() => {
                  if (!eventUploading) eventFileRef.current?.click();
                }}
                onKeyDown={(e) => {
                  if (eventUploading) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    eventFileRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setImageDropActive(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setImageDropActive(false);
                }}
                onDrop={onEventImageDrop}
                className={cn(
                  "w-full cursor-pointer border border-dashed px-3 py-4 text-center transition-colors rounded-none",
                  imageDropActive ? "border-primary bg-primary/10" : "border-outline-variant/60",
                  eventUploading && "pointer-events-none cursor-not-allowed opacity-60"
                )}>
                {eventUploading ?
                <span className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-neutral-300">
                    <FontAwesomeIcon icon={faSpinner} className="w-4 h-4 animate-spin text-primary" />
                    Uploading…
                  </span> :
                <span className="flex flex-col items-center gap-1.5 text-[11px] uppercase tracking-widest text-neutral-400">
                    <FontAwesomeIcon icon={faUpload} className="w-5 h-5 text-primary/80" />
                    <span>Drop image here or click to browse</span>
                  </span>}
              </div>
              {imageUrlWatch?.trim() ?
              <div className="mt-2 flex items-center gap-3">
                  <img
                    src={publicMediaSrc(imageUrlWatch) ?? imageUrlWatch}
                    alt=""
                    className="h-16 w-24 object-cover border border-outline-variant/40 bg-black/20" />
                  <Button
                    type="button"
                    variant="ghost"
                    className="rounded-none text-[10px] uppercase tracking-widest text-error hover:text-error"
                    onClick={() => form.setValue("imageUrl", "", { shouldValidate: true, shouldDirty: true })}>
                    Clear image
                  </Button>
                </div> :
              null}
            </div>
            <Input id="ev-start" label="Starts at" type="datetime-local" {...form.register("startsAt")} />
            <Input id="ev-end" label="Ends at" type="datetime-local" {...form.register("endsAt")} />
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Status</label>
              <select {...form.register("status")} className={dashboardSelectClassName}>
                <option value="SCHEDULED">SCHEDULED</option>
                <option value="LIVE">LIVE</option>
                <option value="ENDED">ENDED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>
            <Input id="ev-cap" label="Capacity" type="number" {...form.register("capacity")} />
            <div className="flex justify-end gap-3 pt-2">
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
