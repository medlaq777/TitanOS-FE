"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { AdminModuleShell } from "@/components/dashboard/AdminModuleShell";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPeopleGroup, faPlus, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { teamsService } from "@/features/teams/teams.service";
import type { Team } from "@/features/teams/teams.types";
import { DataTable, TableCell, TableHeadRow, TableHeaderCell } from "@/components/ui/table";
import { getApiErrorMessage } from "@/services/api";
import {
  teamFormSchema,
  teamFormDefaults,
  teamFormToApiBody,
  teamToFormValues,
  type TeamFormValues } from
"@/schemas/team.schema";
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
import { publicMediaSrc } from "@/lib/media-url";
import { matchesAdminSearch } from "@/lib/admin-table-search";
import { invalidateDashboardNavCountsCache } from "@/lib/dashboard-nav-counts";
import { AdminTableSection, AdminTableToolbar } from "@/components/dashboard/AdminTableToolbar";
import { useDashboardTableSort } from "@/hooks/useDashboardTableSort";
import { sortRows, compareText } from "@/lib/sort-utils";

const PAGE_SIZE = 5;

type TeamSortKey = "name" | "shortName" | "city" | "stadium" | "status";

export default function TeamsAdminPage() {
  const [rows, setRows] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Team | null>(null);
  const [preview, setPreview] = useState<DashboardPreviewState>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { sortKey, dir, toggleSort } = useDashboardTableSort<TeamSortKey>();

  const filtered = useMemo(() => {
    return rows.filter((t) =>
    matchesAdminSearch(search, t._id, t.name, t.shortName, t.city, t.stadium, t.status, t.country)
    );
  }, [rows, search]);

  const sortedFiltered = useMemo(
    () =>
    sortRows(filtered, sortKey, dir, {
      name: (a, b) => compareText(a.name, b.name),
      shortName: (a, b) => compareText(a.shortName, b.shortName),
      city: (a, b) => compareText(a.city, b.city),
      stadium: (a, b) => compareText(a.stadium, b.stadium),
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

  const form = useForm<TeamFormValues>({
    resolver: zodResolver(teamFormSchema),
    defaultValues: teamFormDefaults()
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await teamsService.list();
      setRows(data);
    } catch (e) {
      setError(getApiErrorMessage(e, "Failed to load teams"));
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
    form.reset(teamFormDefaults());
  };

  const openCreate = () => {
    setEditing(null);
    form.reset(teamFormDefaults());
    setOpen(true);
  };

  const openEdit = (t: Team) => {
    setEditing(t);
    form.reset(teamToFormValues(t));
    setOpen(true);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = teamFormToApiBody(values);
    try {
      if (editing) {
        await teamsService.update(editing._id, payload);
        await notifySuccess("Team updated");
        invalidateDashboardNavCountsCache();
      } else {
        await teamsService.create(payload);
        await notifySuccess("Team created");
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
      title: "Delete team?",
      text: "This removes the club record from TitanOS.",
      confirmButtonText: "Delete"
    });
    if (!ok) return;
    try {
      await teamsService.remove(id);
      await notifySuccess("Team deleted");
      invalidateDashboardNavCountsCache();
      void load();
    } catch (e) {
      await notifyError("Delete failed", getApiErrorMessage(e, "Request failed"));
    }
  };

  return (
    <RoleGuard route="/dashboard/teams">
      <AdminModuleShell
        icon={faPeopleGroup}
        title="Teams"
        subtitle="Club profile, venue, and branding — TitanOS API: name, stadium, colors, logo URL, status (active / inactive)."
        dashboardRoute="/dashboard/teams"
        statLabel="Total teams">
        
        {loading ?
        <div className="flex items-center gap-3 py-12 font-headline text-xs uppercase tracking-widest text-neutral-400">
            <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin text-primary" />
            Loading…
          </div> :
        null}
        {error ?
        <div className="border border-error/30 bg-error/5 p-4 font-headline text-xs uppercase tracking-widest text-error">{error}</div> :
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
              searchPlaceholder="Search by name, city, stadium…"
              searchLabel="Search teams"
              actions={
              <DashboardIconButton icon={faPlus} label="New team" variant="primary" onClick={openCreate} />
              } />

            }>
            
            <DataTable>
              <thead className="bg-black/20">
                <TableHeadRow>
                  <TableHeaderCell className="w-14"> </TableHeaderCell>
                  <TableHeaderCell>Name</TableHeaderCell>
                  <TableHeaderCell>Short</TableHeaderCell>
                  <TableHeaderCell>City</TableHeaderCell>
                  <TableHeaderCell>Stadium</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell />
                </TableHeadRow>
              </thead>
              <tbody>
                {paged.map((t) => {
                  const logo = t.logoUrl ? publicMediaSrc(t.logoUrl) : null;
                  return (
                    <tr key={t._id} className="border-t border-outline-variant/20">
                      <TableCell className="w-14">
                        {logo ?

                        <img src={logo} alt="" className="h-9 w-9 border border-outline-variant/30 object-cover" /> :

                        <span className="block h-9 w-9 border border-outline-variant/20 bg-black/20" />
                        }
                      </TableCell>
                      <TableCell className="font-headline text-sm uppercase">{t.name}</TableCell>
                      <TableCell className="text-sm text-neutral-300">{t.shortName ?? "—"}</TableCell>
                      <TableCell className="text-sm text-neutral-300">{t.city ?? "—"}</TableCell>
                      <TableCell className="max-w-[10rem] truncate text-sm text-neutral-300" title={t.stadium ?? undefined}>
                        {t.stadium ?? "—"}
                      </TableCell>
                      <TableCell className="text-xs uppercase tracking-wider text-neutral-400">{t.status ?? "active"}</TableCell>
                      <TableCell>
                        <RowEditDelete
                          onPreview={() =>
                          setPreview({
                            title: `Team · ${t.name}`,
                            record: toPreviewRecord(t)
                          })
                          }
                          onEdit={() => openEdit(t)}
                          onDelete={() => void remove(t._id)} />
                        
                      </TableCell>
                    </tr>);

                })}
                {sortedFiltered.length === 0 ?
                <tr>
                    <TableCell colSpan={7} className="py-10 text-center text-xs uppercase tracking-widest text-neutral-500">
                      {rows.length === 0 ?
                    "No teams yet. Create one or seed the API." :
                    "No teams match your search."}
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
          title={editing ? "Edit team" : "Create team"}
          description="Maps to TitanOS team model (club metadata and venue).">
          
          <form onSubmit={onSubmit} className="max-h-[min(70vh,560px)] space-y-4 overflow-y-auto pr-1">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input id="team-name" label="Name" {...form.register("name")} />
              <Input id="team-short" label="Short name" {...form.register("shortName")} />
            </div>
          <div>
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">Status</label>
              <select className={dashboardSelectClassName} {...form.register("status")}>
                <option value="active">active</option>
                <option value="inactive">inactive</option>
              </select>
            </div>
            <Input id="team-logo" label="Logo URL (https…)" {...form.register("logoUrl")} />
            <Input id="team-colors" label="Colors (comma-separated hex or names)" {...form.register("colorsCsv")} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input id="team-city" label="City" {...form.register("city")} />
              <Input id="team-country" label="Country" {...form.register("country")} />
          </div>
            <Input id="team-stadium" label="Stadium" {...form.register("stadium")} />
            <div className="grid gap-4 sm:grid-cols-3">
              <Input id="team-capacity" label="Stadium capacity" type="text" inputMode="numeric" {...form.register("stadiumCapacity")} />
              <Input id="team-founded" label="Founded (year)" type="text" inputMode="numeric" {...form.register("founded")} />
              <Input id="team-trophies" label="Trophy count" type="text" inputMode="numeric" {...form.register("trophyCount")} />
        </div>
            <Input id="team-slogan" label="Slogan" {...form.register("slogan")} />
                <div>
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">Description</label>
              <textarea className={dashboardTextareaClassName} rows={3} {...form.register("description")} />
                </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={closeModal}>
                Cancel
              </Button>
              <Button type="submit">{editing ? "Save" : "Create"}</Button>
            </div>
          </form>
        </Modal>
      </AdminModuleShell>
    </RoleGuard>);

}
