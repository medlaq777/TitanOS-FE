"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { AdminModuleShell } from "@/components/dashboard/AdminModuleShell";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faIdCard, faPlus, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { loyaltyService } from "@/features/loyalty/loyalty.service";
import { LoyaltyRecord } from "@/features/loyalty/loyalty.types";
import { DataTable, TableCell, TableHeadRow, TableHeaderCell } from "@/components/ui/table";
import { getApiErrorMessage } from "@/services/api";
import {
  loyaltyFormSchema,
  LOYALTY_LEVELS,
  normalizeLevelForForm,
  type LoyaltyFormValues } from
"@/schemas/loyalty.schema";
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
import { dashboardSelectClassName } from "@/lib/dashboard-field-classes";
import { fetchUserLabelMap, lookupLabel } from "@/lib/dashboard-labels";
import { matchesAdminSearch } from "@/lib/admin-table-search";
import { invalidateDashboardNavCountsCache } from "@/lib/dashboard-nav-counts";
import { AdminTableSection, AdminTableToolbar } from "@/components/dashboard/AdminTableToolbar";
import { sortRows, compareText, compareNum, compareIsoDate, type SortDirection } from "@/lib/sort-utils";

const loyaltyDefaults: LoyaltyFormValues = {
  userId: "",
  points: 0,
  level: "BRONZE"
};
const PAGE_SIZE = 5;

type LoyaltySortKey = "member" | "level" | "points" | "rewards" | "lastActivity";

function formatActivity(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export default function DashboardLoyaltyPage() {
  const [rows, setRows] = useState<LoyaltyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<LoyaltyRecord | null>(null);
  const [preview, setPreview] = useState<DashboardPreviewState>(null);
  const [userMap, setUserMap] = useState<Map<string, string>>(() => new Map());
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<LoyaltySortKey>("points");
  const [dir, setDir] = useState<SortDirection>("desc");

  const filtered = useMemo(() => {
    return rows.filter((m) =>
    matchesAdminSearch(
      search,
      m._id,
      m.userId,
      m.level,
      String(m.points),
      String(m.rewards.length),
      lookupLabel(userMap, m.userId),
      m.lastActivity,
      m.planName,
      m.status ?? ""
    )
    );
  }, [rows, search, userMap]);

  const sortedFiltered = useMemo(
    () =>
    sortRows(filtered, sortKey, dir, {
      member: (a, b) =>
      compareText(lookupLabel(userMap, a.userId), lookupLabel(userMap, b.userId)),
      level: (a, b) => compareText(a.level, b.level),
      points: (a, b) => compareNum(a.points, b.points),
      rewards: (a, b) => compareNum(a.rewards.length, b.rewards.length),
      lastActivity: (a, b) => compareIsoDate(a.lastActivity, b.lastActivity)
    }),
    [filtered, sortKey, dir, userMap]
  );

  const totalPages = Math.max(1, Math.ceil(sortedFiltered.length / PAGE_SIZE));
  const paged = useMemo(
    () => sortedFiltered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [sortedFiltered, page]
  );

  const rangeLabel = useMemo(() => {
    if (sortedFiltered.length === 0) return "0 of 0";
    const start = (page - 1) * PAGE_SIZE + 1;
    const end = Math.min(page * PAGE_SIZE, sortedFiltered.length);
    return `${start} – ${end} of ${sortedFiltered.length}`;
  }, [sortedFiltered.length, page]);

  useEffect(() => {
    setPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  useEffect(() => {
    setPage(1);
  }, [sortKey, dir]);

  const form = useForm<LoyaltyFormValues>({
    resolver: zodResolver(loyaltyFormSchema),
    defaultValues: loyaltyDefaults
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, users] = await Promise.all([
      loyaltyService.list(),
      fetchUserLabelMap().catch(() => new Map<string, string>())]
      );
      setRows(data);
      setUserMap(users);
    } catch (e) {
      setError(getApiErrorMessage(e, "Failed to load loyalty program records"));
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
    form.reset(loyaltyDefaults);
  };

  const openCreate = () => {
    setEditing(null);
    form.reset(loyaltyDefaults);
    setOpen(true);
  };

  const openEdit = (m: LoyaltyRecord) => {
    setEditing(m);
    form.reset({
      userId: m.userId,
      points: m.points,
      level: normalizeLevelForForm(m.level)
    });
    setOpen(true);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (editing) {
        await loyaltyService.update(editing._id, {
          points: values.points,
          level: values.level
        });
        await notifySuccess("Loyalty program updated");
        invalidateDashboardNavCountsCache();
      } else {
        await loyaltyService.create({
          userId: values.userId,
          points: values.points,
          level: values.level
        });
        await notifySuccess("Loyalty program created");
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
      title: "Remove loyalty record?",
      text: "This loyalty program record will be deleted.",
      confirmButtonText: "Delete"
    });
    if (!ok) return;
    try {
      await loyaltyService.remove(id);
      await notifySuccess("Loyalty program removed");
      invalidateDashboardNavCountsCache();
      void load();
    } catch (e) {
      await notifyError("Delete failed", getApiErrorMessage(e, "Request failed"));
    }
  };

  const removeRow = (id: string) => void remove(id);

  return (
    <RoleGuard route="/dashboard/loyalty">
      <AdminModuleShell
        icon={faIdCard}
        title="Loyalty Program"
        subtitle="Tiers, points, rewards, and last activity per member."
        dashboardRoute="/dashboard/loyalty"
        totalCount={rows.length}
        statLabel="Total loyalty records">
        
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
              searchPlaceholder="Search by member, level, points, rewards…"
              searchLabel="Search loyalty records"
              extras={
              <div className="min-w-[11rem] max-w-xs">
                      <label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                        Sort
                      </label>
                      <select
                  value={`${sortKey}:${dir}`}
                  onChange={(e) => {
                    const [key, direction] = e.target.value.split(":") as [LoyaltySortKey, SortDirection];
                    setSortKey(key);
                    setDir(direction);
                    setPage(1);
                  }}
                  className={dashboardSelectClassName}>
                  
                        <option value="points:desc">Points high-low</option>
                        <option value="points:asc">Points low-high</option>
                        <option value="level:asc">Level A-Z</option>
                        <option value="member:asc">Member A-Z</option>
                        <option value="rewards:desc">Rewards high-low</option>
                        <option value="lastActivity:desc">Recent activity</option>
                      </select>
                    </div>
              }
              actions={
              <DashboardIconButton icon={faPlus} label="New loyalty record" variant="primary" onClick={openCreate} />
              } />

            }>
            
              <DataTable>
                <thead className="bg-black/20">
                  <TableHeadRow>
                    <TableHeaderCell>Member</TableHeaderCell>
                    <TableHeaderCell>Level</TableHeaderCell>
                    <TableHeaderCell>Points</TableHeaderCell>
                    <TableHeaderCell>Rewards</TableHeaderCell>
                    <TableHeaderCell>Last activity</TableHeaderCell>
                    <TableHeaderCell />
                  </TableHeadRow>
                </thead>
                <tbody>
                  {paged.map((m) =>
                <tr key={m._id} className="border-t border-outline-variant/20">
                      <TableCell className="min-w-0 max-w-[220px] text-sm text-on-surface truncate" title={m.userId}>
                        {lookupLabel(userMap, m.userId)}
                      </TableCell>
                      <TableCell className="font-headline text-xs uppercase tracking-wider text-on-surface">{m.level}</TableCell>
                      <TableCell className="tabular-nums">{m.points}</TableCell>
                      <TableCell className="tabular-nums text-neutral-400">{m.rewards.length}</TableCell>
                      <TableCell className="text-xs text-neutral-500 whitespace-nowrap">{formatActivity(m.lastActivity)}</TableCell>
                      <TableCell>
                        <RowEditDelete
                      onPreview={() =>
                      setPreview({
                        title: `Loyalty · ${m.level} · ${m.points} pts`,
                        record: toPreviewRecord(m)
                      })
                      }
                      onEdit={() => openEdit(m)}
                      onDelete={() => removeRow(m._id)}
                      deleteActionLabel="Remove" />
                    
                      </TableCell>
                    </tr>
                )}
                  {sortedFiltered.length === 0 ?
                <tr>
                      <TableCell colSpan={6} className="py-10 text-center text-xs uppercase tracking-widest text-neutral-500">
                        {rows.length === 0 ?
                    "No loyalty records returned from the API yet." :
                    "No loyalty records match your search."}
                      </TableCell>
                    </tr> :
                null}
                </tbody>
              </DataTable>
            </AdminTableSection>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 tabular-nums">{rangeLabel}</p>
              <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </div>
          </> :
        null}

        <DashboardPreviewHost preview={preview} onClose={() => setPreview(null)} />

        <Modal
          open={open}
          onClose={closeModal}
          title={editing ? "Edit loyalty record" : "Create loyalty record"}
          description="Matches titanos-api loyalty model: userId, points, level.">
          
          <form onSubmit={onSubmit} className="space-y-4">
            <Input id="loyalty-userId" label="User ID" {...form.register("userId")} disabled={!!editing} />
            {form.formState.errors.userId?.message ?
            <p className="text-[10px] text-error uppercase tracking-widest">{form.formState.errors.userId.message}</p> :
            null}
            <Input
              id="loyalty-points"
              label="Points"
              type="number"
              min={0}
              step={1}
              {...form.register("points", { valueAsNumber: true })} />
            
            {form.formState.errors.points?.message ?
            <p className="text-[10px] text-error uppercase tracking-widest">{String(form.formState.errors.points.message)}</p> :
            null}
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Level</label>
              <select {...form.register("level")} className={dashboardSelectClassName}>
                {LOYALTY_LEVELS.map((lvl) =>
                <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                )}
              </select>
            </div>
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
