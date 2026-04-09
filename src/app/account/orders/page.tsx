"use client";

import { useCallback, useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faReceipt, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { ordersService } from "@/features/orders/orders.service";
import { Order } from "@/features/orders/orders.types";

function formatLineItems(o: Order): string {
  const items = o.lineItems;
  if (items?.length) {
    return items.map((it) => it.quantity > 1 ? `${it.productName} ×${it.quantity}` : it.productName).join(", ");
  }
  return "—";
}
import { DataTable, TableCell, TableHeadRow, TableHeaderCell } from "@/components/ui/table";
import { getApiErrorMessage } from "@/services/api";

function formatMoney(cents: number, currency = "EUR") {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(cents / 100);
}

export default function AccountOrdersPage() {
  const [rows, setRows] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ordersService.listMine();
      setRows(data);
    } catch (e) {
      setError(getApiErrorMessage(e, "Unable to load your orders"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <RoleGuard route="/account/orders">
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <FontAwesomeIcon icon={faReceipt} className="w-6 h-6 text-primary" />
            <h1 className="text-4xl font-headline font-black tracking-tighter uppercase">My orders</h1>
          </div>
          <p className="text-neutral-400 font-body text-sm tracking-wide">TitanOS shop purchases tied to your account.</p>
        </div>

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
        <div className="glass-panel bg-surface-container-low/70 border border-outline-variant/30 overflow-hidden">
            <DataTable>
              <thead className="bg-black/20">
                <TableHeadRow>
                  <TableHeaderCell>Products</TableHeaderCell>
                  <TableHeaderCell>Order</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Total</TableHeaderCell>
                  <TableHeaderCell>Placed</TableHeaderCell>
                </TableHeadRow>
              </thead>
              <tbody>
                {rows.map((o) =>
              <tr key={o._id} className="border-t border-outline-variant/20">
                    <TableCell className="text-sm max-w-[min(20rem,40vw)]">
                      <span className="text-on-surface">{formatLineItems(o)}</span>
                    </TableCell>
                    <TableCell className="font-mono text-[10px] text-neutral-500 align-top pt-3">
                      {o._id}
                    </TableCell>
                    <TableCell>{o.status}</TableCell>
                    <TableCell>{formatMoney(o.totalCents, o.currency ?? "EUR")}</TableCell>
                    <TableCell className="text-xs text-neutral-500">
                      {o.placedAt || o.createdAt ?
                  new Date(o.placedAt ?? o.createdAt!).toLocaleString() :
                  "—"}
                    </TableCell>
                  </tr>
              )}
                {rows.length === 0 ?
              <tr>
                    <TableCell colSpan={5} className="py-10 text-center text-xs uppercase tracking-widest text-neutral-500">
                      No orders yet — browse the shop from the public site.
                    </TableCell>
                  </tr> :
              null}
              </tbody>
            </DataTable>
          </div> :
        null}
      </div>
    </RoleGuard>);

}
