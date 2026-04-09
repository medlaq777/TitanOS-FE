"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { AdminModuleShell } from "@/components/dashboard/AdminModuleShell";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faReceipt, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { ordersService } from "@/features/orders/orders.service";
import { Order } from "@/features/orders/orders.types";
import { DataTable, TableCell, TableHeadRow, TableHeaderCell } from "@/components/ui/table";
import { getApiErrorMessage } from "@/services/api";
import { orderFormSchema, OrderFormValues } from "@/schemas/order.schema";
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
import { fetchUserLabelMap, lookupLabel, shortObjectId } from "@/lib/dashboard-labels";
import { matchesAdminSearch } from "@/lib/admin-table-search";
import { invalidateDashboardNavCountsCache } from "@/lib/dashboard-nav-counts";
import { AdminTableSection, AdminTableToolbar } from "@/components/dashboard/AdminTableToolbar";
import { sortRows, compareText, compareNum, compareIsoDate, type SortDirection } from "@/lib/sort-utils";

function formatMoney(cents: number, currency = "EUR") {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(cents / 100);
}

const orderDefaults: OrderFormValues = {
  userId: "",
  status: "PENDING",
  totalCents: "",
  currency: "EUR"
};
const PAGE_SIZE = 5;

type OrderSortKey = "order" | "customer" | "status" | "total" | "placed";

export default function OrdersPage() {
  const [rows, setRows] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Order | null>(null);
  const [preview, setPreview] = useState<DashboardPreviewState>(null);
  const [userMap, setUserMap] = useState<Map<string, string>>(() => new Map());
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<OrderSortKey>("placed");
  const [dir, setDir] = useState<SortDirection>("desc");

  const filtered = useMemo(() => {
    return rows.filter((o) =>
    matchesAdminSearch(
      search,
      o._id,
      o.userId,
      o.status,
      lookupLabel(userMap, o.userId),
      o.placedAt,
      o.createdAt,
      o.paymentMethod,
      o.shippingAddress
    )
    );
  }, [rows, search, userMap]);

  const sortedFiltered = useMemo(
    () =>
    sortRows(filtered, sortKey, dir, {
      order: (a, b) => compareText(a._id, b._id),
      customer: (a, b) => compareText(lookupLabel(userMap, a.userId), lookupLabel(userMap, b.userId)),
      status: (a, b) => compareText(a.status, b.status),
      total: (a, b) => compareNum(a.totalCents, b.totalCents),
      placed: (a, b) => compareIsoDate(a.placedAt ?? a.createdAt, b.placedAt ?? b.createdAt)
    }),
    [filtered, sortKey, dir, userMap]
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

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: orderDefaults
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, users] = await Promise.all([
      ordersService.list(),
      fetchUserLabelMap().catch(() => new Map<string, string>())]
      );
      setRows(data);
      setUserMap(users);
    } catch (e) {
      setError(getApiErrorMessage(e, "Failed to load orders"));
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
    form.reset(orderDefaults);
  };

  const openCreate = () => {
    setEditing(null);
    form.reset(orderDefaults);
    setOpen(true);
  };

  const openEdit = (o: Order) => {
    setEditing(o);
    form.reset({
      userId: o.userId,
      status: o.status,
      totalCents: String(o.totalCents),
      currency: o.currency ?? "EUR"
    });
    setOpen(true);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const payload = {
        userId: values.userId,
        status: values.status,
        totalCents: Number(values.totalCents),
        currency: values.currency?.trim() || undefined
      };
      if (editing) {
        await ordersService.update(editing._id, payload);
        await notifySuccess("Order updated");
        invalidateDashboardNavCountsCache();
      } else {
        await ordersService.create(payload);
        await notifySuccess("Order created");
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
      title: "Delete order?",
      text: "This order will be removed. Line items may need manual cleanup depending on API rules.",
      confirmButtonText: "Delete"
    });
    if (!ok) return;
    try {
      await ordersService.remove(id);
      await notifySuccess("Order deleted");
      invalidateDashboardNavCountsCache();
      void load();
    } catch (e) {
      await notifyError("Delete failed", getApiErrorMessage(e, "Request failed"));
    }
  };

  return (
    <RoleGuard route="/dashboard/orders">
      <AdminModuleShell
        icon={faReceipt}
        title="Orders"
        subtitle="Commerce orders tied to users; line items are managed under Order items."
        dashboardRoute="/dashboard/orders"
        statLabel="Total orders">
        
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
              searchPlaceholder="Search by order id, customer, status…"
              searchLabel="Search orders"
              extras={
              <div className="min-w-[11rem] max-w-xs">
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                      Sort
                    </label>
                    <select
                  value={`${sortKey}:${dir}`}
                  onChange={(e) => {
                    const [key, direction] = e.target.value.split(":") as [OrderSortKey, SortDirection];
                    setSortKey(key);
                    setDir(direction);
                    setPage(1);
                  }}
                  className={dashboardSelectClassName}>
                  
                      <option value="placed:desc">Newest first</option>
                      <option value="placed:asc">Oldest first</option>
                      <option value="total:desc">Total high-low</option>
                      <option value="total:asc">Total low-high</option>
                      <option value="status:asc">Status A-Z</option>
                      <option value="customer:asc">Customer A-Z</option>
                    </select>
                  </div>
              }
              actions={
              <DashboardIconButton icon={faPlus} label="New order" variant="primary" onClick={openCreate} />
              } />

            }>
            
            <DataTable>
              <thead className="bg-black/20">
                <TableHeadRow>
                  <TableHeaderCell>Order</TableHeaderCell>
                  <TableHeaderCell>Customer</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Total</TableHeaderCell>
                  <TableHeaderCell>Placed</TableHeaderCell>
                  <TableHeaderCell>Payment</TableHeaderCell>
                  <TableHeaderCell>Shipping</TableHeaderCell>
                  <TableHeaderCell />
                </TableHeadRow>
              </thead>
              <tbody>
                {paged.map((o) =>
                <tr key={o._id} className="border-t border-outline-variant/20">
                    <TableCell className="font-mono text-xs" title={o._id}>
                      #{shortObjectId(o._id)}
                    </TableCell>
                    <TableCell className="min-w-0 max-w-[220px] text-sm truncate" title={o.userId}>
                      {lookupLabel(userMap, o.userId)}
                    </TableCell>
                    <TableCell>{o.status}</TableCell>
                    <TableCell>{formatMoney(o.totalCents, o.currency ?? "EUR")}</TableCell>
                    <TableCell className="text-xs text-neutral-500">
                      {o.placedAt || o.createdAt ?
                    new Date(o.placedAt ?? o.createdAt!).toLocaleString() :
                    "—"}
                    </TableCell>
                    <TableCell className="text-xs text-neutral-400" title={o.paymentMethod ?? undefined}>
                      {o.paymentMethod ?? "—"}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs text-neutral-400" title={o.shippingAddress ?? undefined}>
                      {o.shippingAddress?.trim() ? o.shippingAddress : "—"}
                    </TableCell>
                    <TableCell>
                      <RowEditDelete
                      onPreview={() =>
                      setPreview({
                        title: `Order · ${shortObjectId(o._id)}`,
                        record: toPreviewRecord(o)
                      })
                      }
                      onEdit={() => openEdit(o)}
                      onDelete={() => void remove(o._id)} />
                    
                    </TableCell>
                  </tr>
                )}
                {sortedFiltered.length === 0 ?
                <tr>
                    <TableCell colSpan={8} className="py-10 text-center text-xs uppercase tracking-widest text-neutral-500">
                      {rows.length === 0 ?
                    "No orders returned from the API yet." :
                    "No orders match your search."}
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
          title={editing ? "Edit order" : "Create order"}
          description="Maps to the TitanOS order entity.">
          
          <form onSubmit={onSubmit} className="space-y-4">
            <Input id="order-user" label="User ID" {...form.register("userId")} disabled={!!editing} />
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Status</label>
              <select {...form.register("status")} className={dashboardSelectClassName}>
                <option value="PENDING">PENDING</option>
                <option value="PAID">PAID</option>
                <option value="SHIPPED">SHIPPED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>
            <Input id="order-total" label="Total (cents)" type="number" {...form.register("totalCents")} />
            <Input id="order-currency" label="Currency (ISO)" {...form.register("currency")} placeholder="EUR" />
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
