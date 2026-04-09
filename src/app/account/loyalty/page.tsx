"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faIdCard, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { useAuth } from "@/contexts/AuthContext";
import { loyaltyService } from "@/features/loyalty/loyalty.service";
import { LoyaltyRecord } from "@/features/loyalty/loyalty.types";
import { DataTable, TableCell, TableHeadRow, TableHeaderCell } from "@/components/ui/table";
import { getApiErrorMessage } from "@/services/api";

function formatActivity(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export default function AccountLoyaltyPage() {
  const { auth } = useAuth();
  const [rows, setRows] = useState<LoyaltyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loyaltyService.listMine();
      setRows(Array.isArray(data) ? data : [data].filter(Boolean));
    } catch (e) {
      setError(getApiErrorMessage(e, "Unable to load loyalty program data"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const myRows = useMemo(() => {
    const uid = auth.user?.id;
    if (!uid) return rows;
    return rows.filter((r) => r.userId === uid);
  }, [rows, auth.user?.id]);

  return (
    <RoleGuard route="/account/loyalty">
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <FontAwesomeIcon icon={faIdCard} className="w-6 h-6 text-primary" />
            <h1 className="text-4xl font-headline font-black tracking-tighter uppercase">My loyalty program</h1>
          </div>
          <p className="text-neutral-400 font-body text-sm tracking-wide">Your tier, points, and activity.</p>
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
                  <TableHeaderCell>Level</TableHeaderCell>
                  <TableHeaderCell>Points</TableHeaderCell>
                  <TableHeaderCell>Rewards</TableHeaderCell>
                  <TableHeaderCell>Last activity</TableHeaderCell>
                </TableHeadRow>
              </thead>
              <tbody>
                {myRows.map((m) =>
              <tr key={m._id} className="border-t border-outline-variant/20">
                    <TableCell className="font-headline text-xs uppercase tracking-wider">{m.level}</TableCell>
                    <TableCell className="tabular-nums">{m.points}</TableCell>
                    <TableCell className="tabular-nums text-neutral-400">{m.rewards.length}</TableCell>
                    <TableCell className="text-xs text-neutral-500 whitespace-nowrap">{formatActivity(m.lastActivity)}</TableCell>
                  </tr>
              )}
                {myRows.length === 0 ?
              <tr>
                    <TableCell colSpan={4} className="py-10 text-center text-xs uppercase tracking-widest text-neutral-500">
                      No loyalty record for your account yet.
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
