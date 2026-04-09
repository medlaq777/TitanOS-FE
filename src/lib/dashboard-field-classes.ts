import { cn } from "@/lib/utils";


export const dashboardSelectClassName = cn(
  "w-full appearance-none rounded-none cursor-pointer",
  "bg-surface-container-high text-on-surface",
  "border border-solid border-outline-variant/45",
  "px-3 py-2.5 text-sm font-body tracking-wide",
  "focus:border-primary focus:outline-none focus:ring-0",
  "disabled:cursor-not-allowed disabled:opacity-50"
);

export const dashboardTextareaClassName = cn(
  "w-full min-h-[5rem] resize-y rounded-none",
  "bg-surface-container-low/90 text-on-surface",
  "border border-solid border-outline-variant/35",
  "px-3 py-2.5 text-sm font-body",
  "placeholder:text-neutral-600",
  "focus:border-primary focus:outline-none"
);
