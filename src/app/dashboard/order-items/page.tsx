"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { AdminModuleShell } from "@/components/dashboard/AdminModuleShell";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faListUl, faPlus, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { orderItemsService } from "@/features/order-items/order-items.service";
import { OrderItem } from "@/features/order-items/order-items.types";
import { ordersService } from "@/features/orders/orders.service";
import { productsService } from "@/features/products/products.service";
import { DataTable, TableCell, TableHeadRow, TableHeaderCell } from "@/components/ui/table";
import { getApiErrorMessage } from "@/services/api";
import { orderItemFormSchema, OrderItemFormValues } from "@/schemas/order-item.schema";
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
import {
  buildOrderSummaryMap,
  buildProductNameMap,
  fetchUserLabelMap,
  lookupLabel,
  shortObjectId } from
"@/lib/dashboard-labels";
import { matchesAdminSearch } from "@/lib/admin-table-search";
import { invalidateDashboardNavCountsCache } from "@/lib/dashboard-nav-counts";
import { AdminTableSection, AdminTableToolbar } from "@/components/dashboard/AdminTableToolbar";
import { useDashboardTableSort } from "@/hooks/useDashboardTableSort";
import { sortRows, compareText, compareNum } from "@/lib/sort-utils";

const orderItemDefaults: OrderItemFormValues = { orderId: "", productId: "", quantity: "1", unitPriceCents: "0" };
const PAGE_SIZE = 5;

type OrderItemSortKey = "order" | "product" | "qty" | "unit" | "sub";

function formatMoney(cents: number, currency = "EUR") {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(cents / 100);
}

export default function OrderItemsPage() {
  const [rows, setRows] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<OrderItem | null>(null);
  const [preview, setPreview] = useState<DashboardPreviewState>(null);
  const [orderMap, setOrderMap] = useState<Map<string, string>>(() => new Map());
  const [productMap, setProductMap] = useState<Map<string, string>>(() => new Map());
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { sortKey, dir, toggleSort } = useDashboardTableSort<OrderItemSortKey>();

  const filtered = useMemo(() => {
    return rows.filter((row) =>
    matchesAdminSearch(
      search,
      row._id,
      row.orderId,
      row.productId,
      orderMap.get(row.orderId),
      lookupLabel(productMap, row.productId),
      row.quantity
    )
    );
  }, [rows, search, orderMap, productMap]);

  const sortedFiltered = useMemo(
    () =>
    sortRows(filtered, sortKey, dir, {
      order: (a, b) =>
      compareText(orderMap.get(a.orderId) ?? a.orderId, orderMap.get(b.orderId) ?? b.orderId),
      product: (a, b) =>
      compareText(lookupLabel(productMap, a.productId), lookupLabel(productMap, b.productId)),
      qty: (a, b) => compareNum(a.quantity, b.quantity),
      unit: (a, b) => compareNum(a.unitPriceCents, b.unitPriceCents),
      sub: (a, b) => compareNum(a.subtotalCents, b.subtotalCents)
    }),
    [filtered, sortKey, dir, orderMap, productMap]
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

  const form = useForm<OrderItemFormValues>({
    resolver: zodResolver(orderItemFormSchema),
    defaultValues: orderItemDefaults
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, userMap, orders, products] = await Promise.all([
      orderItemsService.list(),
      fetchUserLabelMap().catch(() => new Map<string, string>()),
      ordersService.list().catch(() => []),
      productsService.list().catch(() => [])]
      );
      setRows(data);
      setOrderMap(buildOrderSummaryMap(orders, userMap));
      setProductMap(buildProductNameMap(products));
    } catch (e) {
      setError(getApiErrorMessage(e, "Failed to load order items"));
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
    form.reset(orderItemDefaults);
  };

  const openCreate = () => {
    setEditing(null);
    form.reset(orderItemDefaults);
    setOpen(true);
  };

  const openEdit = (row: OrderItem) => {
    setEditing(row);
    form.reset({
      orderId: row.orderId,
      productId: row.productId,
      quantity: String(row.quantity),
      unitPriceCents: String(row.unitPriceCents)
    });
    setOpen(true);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const payload = {
        orderId: values.orderId,
        productId: values.productId,
        quantity: Number(values.quantity),
        unitPriceCents: Number(values.unitPriceCents)
      };
      if (editing) {
        await orderItemsService.update(editing._id, payload);
        await notifySuccess("Order item updated");
        invalidateDashboardNavCountsCache();
      } else {
        await orderItemsService.create(payload);
        await notifySuccess("Order item created");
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
      title: "Remove line item?",
      text: "This order line will be deleted.",
      confirmButtonText: "Delete"
    });
    if (!ok) return;
    try {
      await orderItemsService.remove(id);
      await notifySuccess("Line item removed");
      invalidateDashboardNavCountsCache();
      void load();
    } catch (e) {
      await notifyError("Delete failed", getApiErrorMessage(e, "Request failed"));
    }
  };

  return (
    <RoleGuard route="/dashboard/order-items">
      <AdminModuleShell
        icon={faListUl}
        title="Order items"
        subtitle="Line-level commerce records linking orders to products."
        dashboardRoute="/dashboard/order-items"
        statLabel="Total line items">
        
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
              searchPlaceholder="Search by order, product, ids…"
              searchLabel="Search order items"
              actions={
              <DashboardIconButton icon={faPlus} label="Add line item" variant="primary" onClick={openCreate} />
              } />

            }>
            
            <DataTable>
              <thead className="bg-black/20">
                <TableHeadRow>
                  <TableHeaderCell>Order</TableHeaderCell>
                  <TableHeaderCell>Product</TableHeaderCell>
                  <TableHeaderCell>Qty</TableHeaderCell>
                  <TableHeaderCell>Unit</TableHeaderCell>
                  <TableHeaderCell>Subtotal</TableHeaderCell>
                  <TableHeaderCell />
                </TableHeadRow>
              </thead>
              <tbody>
                {paged.map((row) =>
                <tr key={row._id} className="border-t border-outline-variant/20">
                    <TableCell className="min-w-0 max-w-[280px] text-sm" title={row.orderId}>
                      <div className="truncate">{orderMap.get(row.orderId) ?? shortObjectId(row.orderId)}</div>
                    </TableCell>
                    <TableCell className="min-w-0 max-w-[220px] text-sm truncate" title={row.productId}>
                      {lookupLabel(productMap, row.productId)}
                    </TableCell>
                    <TableCell>{row.quantity}</TableCell>
                    <TableCell>{formatMoney(row.unitPriceCents)}</TableCell>
                    <TableCell className="tabular-nums whitespace-nowrap">{formatMoney(row.subtotalCents)}</TableCell>
                    <TableCell>
                      <RowEditDelete onEdit={() => openEdit(row)} onDelete={() => void remove(row._id)} deleteActionLabel="Remove" />
                    </TableCell>
                  </tr>
                )}
                {sortedFiltered.length === 0 ?
                <tr>
                    <TableCell colSpan={6} className="py-10 text-center text-xs uppercase tracking-widest text-neutral-500">
                      {rows.length === 0 ?
                    "No order items returned from the API yet." :
                    "No line items match your search."}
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
          title={editing ? "Edit order item" : "Create order item"}
          description="Attach a product line to an order.">
          
          <form onSubmit={onSubmit} className="space-y-4">
            <Input id="oi-order" label="Order ID" {...form.register("orderId")} />
            <Input id="oi-product" label="Product ID" {...form.register("productId")} />
            <Input id="oi-qty" label="Quantity" type="number" {...form.register("quantity")} />
            <Input id="oi-unit" label="Unit price (cents)" type="number" {...form.register("unitPriceCents")} />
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
