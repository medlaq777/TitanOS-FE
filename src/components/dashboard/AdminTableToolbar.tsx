"use client";

import { ReactNode, useId } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { cn } from "@/lib/utils";

export const adminTablePanelClassName =
"glass-panel overflow-hidden border border-outline-variant/30 bg-surface-container-low/70";

const adminTableFieldBase = cn(
  "w-full border border-outline-variant/40 bg-surface-container-high/90",
  "font-body text-sm text-on-surface placeholder:text-neutral-500",
  "outline-none transition-colors focus:border-primary/60 focus:ring-0"
);


export const adminTableToolbarFilterInputClassName = cn(adminTableFieldBase, "px-3 py-2.5");

const searchInputClassName = cn(adminTableFieldBase, "py-2.5 pl-10 pr-3");

export type AdminTableToolbarProps = {

  searchValue: string;
  onSearchChange: (value: string) => void;

  searchPlaceholder?: string;

  searchLabel?: string;

  actions?: ReactNode;

  extras?: ReactNode;

  className?: string;
};





export function AdminTableToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search…",
  searchLabel = "Filter list",
  actions,
  extras,
  className
}: AdminTableToolbarProps) {
  const searchFieldId = useId();

  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-x-4 sm:gap-y-3",
        className
      )}>
      
      <div className="relative min-w-0 w-full sm:min-w-[12rem] sm:flex-1 sm:max-w-[min(100%,42rem)]">
        <label htmlFor={searchFieldId} className="sr-only">
          {searchLabel}
        </label>
        <FontAwesomeIcon
          icon={faMagnifyingGlass}
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-on-surface-variant/70"
          aria-hidden />
        
        <input
          id={searchFieldId}
          type="search"
          autoComplete="off"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className={searchInputClassName} />
        
      </div>
      {extras ?
      <div className="flex min-w-0 shrink-0 flex-wrap items-end gap-3">{extras}</div> :
      null}
      {actions ?
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 sm:ml-auto">{actions}</div> :
      null}
    </div>);

}

type AdminTablePanelProps = {
  children: ReactNode;
  className?: string;

  flush?: boolean;
};


export function AdminTablePanel({ children, className, flush = true }: AdminTablePanelProps) {
  return (
    <div className={cn(adminTablePanelClassName, !flush && "p-4", className)}>
      {children}
    </div>);

}





export function AdminTableSection({
  toolbar,
  children,
  className




}: {toolbar: ReactNode;children: ReactNode;className?: string;}) {
  return (
    <div className={cn(adminTablePanelClassName, "flex flex-col", className)}>
      <div className="px-4 pb-4 pt-4 md:px-5">{toolbar}</div>
      <div className="min-w-0 flex-1 overflow-x-auto border-t border-outline-variant/25">{children}</div>
    </div>);

}
