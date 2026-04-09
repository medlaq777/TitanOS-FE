"use client";

interface DashboardStatLineProps {
  label: string;
  value: number | undefined;
}


export function DashboardStatLine({ label, value }: DashboardStatLineProps) {
  if (value === undefined) return null;
  return (
    <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">{label}</span>
      <span className="font-mono text-xl font-bold tabular-nums text-primary">{value}</span>
    </p>);

}
