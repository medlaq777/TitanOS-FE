"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { AdminModuleShell } from "@/components/dashboard/AdminModuleShell";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFolderTree, faPlus, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { categoriesService } from "@/features/categories/categories.service";
import { Category } from "@/features/categories/categories.types";
import { DataTable, TableCell, TableHeadRow, TableHeaderCell } from "@/components/ui/table";
import { getApiErrorMessage } from "@/services/api";
import { categoryFormSchema, CategoryFormValues } from "@/schemas/category.schema";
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
import { dashboardTextareaClassName } from "@/lib/dashboard-field-classes";
import { cn } from "@/lib/utils";
import { matchesAdminSearch } from "@/lib/admin-table-search";
import { invalidateDashboardNavCountsCache } from "@/lib/dashboard-nav-counts";
import { AdminTableSection, AdminTableToolbar } from "@/components/dashboard/AdminTableToolbar";
import { useDashboardTableSort } from "@/hooks/useDashboardTableSort";
import { sortRows, compareText, compareBool } from "@/lib/sort-utils";

const categoryDefaults: CategoryFormValues = { name: "", description: "", isActive: true };
const PAGE_SIZE = 5;

type CategorySortKey = "name" | "description" | "active";

export default function CategoriesPage() {
  const [rows, setRows] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [preview, setPreview] = useState<DashboardPreviewState>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { sortKey, dir, toggleSort } = useDashboardTableSort<CategorySortKey>();

  const filtered = useMemo(
    () => rows.filter((c) => matchesAdminSearch(search, c.name, c.description)),
    [rows, search]
  );

  const sortedFiltered = useMemo(
    () =>
    sortRows(filtered, sortKey, dir, {
      name: (a, b) => compareText(a.name, b.name),
      description: (a, b) => compareText(a.description, b.description),
      active: (a, b) => compareBool(a.isActive !== false, b.isActive !== false)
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

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: categoryDefaults
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await categoriesService.list();
      setRows(data);
    } catch (e) {
      setError(getApiErrorMessage(e, "Failed to load categories"));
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
    form.reset(categoryDefaults);
  };

  const openCreate = () => {
    setEditing(null);
    form.reset(categoryDefaults);
    setOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    form.reset({
      name: c.name,
      description: c.description ?? "",
      isActive: c.isActive !== false
    });
    setOpen(true);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const payload = {
        name: values.name,
        description: values.description,
        isActive: values.isActive
      };
      if (editing) {
        await categoriesService.update(editing._id, payload);
        await notifySuccess("Category updated");
        invalidateDashboardNavCountsCache();
      } else {
        await categoriesService.create(payload);
        await notifySuccess("Category created");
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
      title: "Delete category?",
      text: "Products referencing this category may need to be updated in the API.",
      confirmButtonText: "Delete"
    });
    if (!ok) return;
    try {
      await categoriesService.remove(id);
      await notifySuccess("Category deleted");
      invalidateDashboardNavCountsCache();
      void load();
    } catch (e) {
      await notifyError("Delete failed", getApiErrorMessage(e, "Request failed"));
    }
  };

  return (
    <RoleGuard route="/dashboard/categories">
      <AdminModuleShell
        icon={faFolderTree}
        title="Categories"
        subtitle="Product taxonomy for the TitanOS shop."
        dashboardRoute="/dashboard/categories"
        statLabel="Total categories">
        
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
              searchPlaceholder="Search by name or description…"
              searchLabel="Search categories"
              actions={
              <DashboardIconButton icon={faPlus} label="New category" variant="primary" onClick={openCreate} />
              } />

            }>
            
            <DataTable>
              <thead className="bg-black/20">
                <TableHeadRow>
                  <TableHeaderCell>Name</TableHeaderCell>
                  <TableHeaderCell>Description</TableHeaderCell>
                  <TableHeaderCell>Active</TableHeaderCell>
                  <TableHeaderCell />
                </TableHeadRow>
              </thead>
              <tbody>
                {paged.map((c) =>
                <tr key={c._id} className="border-t border-outline-variant/20">
                    <TableCell className="font-headline uppercase text-sm">{c.name}</TableCell>
                    <TableCell className="text-sm text-neutral-300 max-w-md truncate" title={c.description ?? undefined}>
                      {c.description ?? "—"}
                    </TableCell>
                    <TableCell>{c.isActive !== false ? "Yes" : "No"}</TableCell>
                    <TableCell>
                      <RowEditDelete
                      onPreview={() =>
                      setPreview({
                        title: `Category · ${c.name}`,
                        record: toPreviewRecord(c)
                      })
                      }
                      onEdit={() => openEdit(c)}
                      onDelete={() => void remove(c._id)} />
                    
                    </TableCell>
                  </tr>
                )}
                {sortedFiltered.length === 0 ?
                <tr>
                    <TableCell colSpan={4} className="py-10 text-center text-xs uppercase tracking-widest text-neutral-500">
                      {rows.length === 0 ?
                    "No categories returned from the API yet." :
                    "No categories match your search."}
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
          title={editing ? "Edit category" : "Create category"}
          description="Maps to the TitanOS category model (name, description, isActive).">
          
          <form onSubmit={onSubmit} className="space-y-4">
            <Input id="cat-name" label="Name" {...form.register("name")} />
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Description</label>
              <textarea
                {...form.register("description")}
                rows={3}
                className={cn(dashboardTextareaClassName, "min-h-0 resize-none")} />
              
            </div>
            <label className="flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-neutral-400">
              <input type="checkbox" {...form.register("isActive")} className="h-4 w-4 rounded-none border-outline-variant bg-transparent" />
              Active
            </label>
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
