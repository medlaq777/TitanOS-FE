"use client";

import Link from "next/link";
import { Modal } from "@/components/ui/modal";

function formatPreviewValue(v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return v.length === 0 ? "—" : JSON.stringify(v);
  if (typeof v === "object") return JSON.stringify(v, null, 2);
  return String(v);
}


export function toPreviewRecord(row: unknown): Record<string, unknown> {
  try {
    return JSON.parse(JSON.stringify(row ?? {})) as Record<string, unknown>;
  } catch {
    return { value: String(row) };
  }
}

export type DashboardPreviewState = {
  title: string;
  record: Record<string, unknown>;
  publicHref?: string;
  publicLabel?: string;
} | null;

interface RecordPreviewModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  record: Record<string, unknown> | null;

  publicHref?: string;
  publicLabel?: string;
}


export function DashboardPreviewHost({
  preview,
  onClose



}: {preview: DashboardPreviewState;onClose: () => void;}) {
  return (
    <RecordPreviewModal
      open={preview != null}
      onClose={onClose}
      title={preview?.title ?? "Preview"}
      record={preview?.record ?? null}
      publicHref={preview?.publicHref}
      publicLabel={preview?.publicLabel} />);


}

export function RecordPreviewModal({
  open,
  onClose,
  title,
  record,
  publicHref,
  publicLabel = "View on site"
}: RecordPreviewModalProps) {
  const rows = record ? Object.entries(record) : [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description="Read-only snapshot from the API.">
      
      {publicHref ?
      <div className="mb-4">
          <Link
          href={publicHref}
          className="text-sm text-tertiary underline underline-offset-2 hover:text-tertiary/85"
          target="_blank"
          rel="noopener noreferrer">
          
            {publicLabel} ↗
          </Link>
        </div> :
      null}
      <div className="max-h-[min(65vh,480px)] overflow-y-auto border border-outline-variant/30 bg-black/25">
        <dl className="divide-y divide-outline-variant/20">
          {rows.map(([k, v]) =>
          <div
            key={k}
            className="grid grid-cols-1 gap-1 px-3 py-2.5 text-sm sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] sm:gap-3">
            
              <dt className="font-mono text-[10px] uppercase tracking-widest text-neutral-500 break-all">{k}</dt>
              <dd className="text-[13px] text-neutral-200 whitespace-pre-wrap break-words font-mono leading-relaxed">
                {formatPreviewValue(v)}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </Modal>);

}
