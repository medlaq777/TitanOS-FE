"use client";

import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}


const modalBodyFieldClassName = cn(
  "color-scheme dark",
  "[&_select]:!w-full [&_select]:!appearance-none [&_select]:!cursor-pointer [&_select]:!rounded-none",
  "[&_select]:!bg-surface-container-high [&_select]:!text-on-surface",
  "[&_select]:!border [&_select]:!border-solid [&_select]:!border-outline-variant/45",
  "[&_select]:!px-3 [&_select]:!py-2.5 [&_select]:!text-sm [&_select]:!font-body",
  "[&_select]:focus:!border-primary [&_select]:focus:!outline-none [&_select]:focus:!ring-0",
  "[&_textarea]:!w-full [&_textarea]:!min-h-[5rem] [&_textarea]:!resize-y [&_textarea]:!rounded-none",
  "[&_textarea]:!bg-surface-container-low/90 [&_textarea]:!text-on-surface",
  "[&_textarea]:!border [&_textarea]:!border-solid [&_textarea]:!border-outline-variant/35",
  "[&_textarea]:!px-3 [&_textarea]:!py-2.5 [&_textarea]:!text-sm [&_textarea]:!font-body",
  "[&_textarea]:placeholder:!text-neutral-600 [&_textarea]:focus:!border-primary [&_textarea]:focus:!outline-none",
  "[&_.group>input:not([type=checkbox]):not([type=radio]):not([type=hidden])]:!rounded-none",
  "[&_.group>input:not([type=checkbox]):not([type=radio]):not([type=hidden])]:!border [&_.group>input:not([type=checkbox]):not([type=radio]):not([type=hidden])]:!border-solid",
  "[&_.group>input:not([type=checkbox]):not([type=radio]):not([type=hidden])]:!border-outline-variant/40",
  "[&_.group>input:not([type=checkbox]):not([type=radio]):not([type=hidden])]:!bg-surface-container-low/80",
  "[&_.group>input:not([type=checkbox]):not([type=radio]):not([type=hidden])]:!px-3 [&_.group>input:not([type=checkbox]):not([type=radio]):not([type=hidden])]:!py-2.5",
  "[&_.group>input:not([type=checkbox]):not([type=radio]):not([type=hidden])]:!text-on-surface",
  "[&_.group>input:not([type=checkbox]):not([type=radio]):not([type=hidden])]:!placeholder:text-neutral-600",
  "[&_.group>input:not([type=checkbox]):not([type=radio]):not([type=hidden])]:focus:!border-primary",
  "[&_.group>input:not([type=checkbox]):not([type=radio]):not([type=hidden])]:focus:!ring-0",
  "[&_input[type=checkbox]]:accent-primary-container [&_input[type=checkbox]]:h-4 [&_input[type=checkbox]]:w-4"
);

export function Modal({ open, title, description, onClose, children, className }: ModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center px-4 py-8">
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      
      <div
        role="dialog"
        aria-modal="true"
        data-dashboard-modal
        className={cn(
          "relative flex max-h-[min(92vh,900px)] w-full max-w-2xl flex-col overflow-hidden",
          "border border-outline-variant/35",
          "bg-surface-container-low/96 backdrop-blur-xl",
          "shadow-[0_24px_100px_rgba(0,0,0,0.72)]",
          className
        )}>
        
        <div className="h-1 w-full shrink-0 bg-gradient-to-r from-primary-container/85 via-primary/30 to-transparent" />
        <div className="shrink-0 border-b border-outline-variant/25 px-6 pt-5 pb-4">
          <h2 className="font-headline text-2xl font-black tracking-tighter uppercase text-on-surface">
            {title}
          </h2>
          {description ?
          <p className="mt-2 text-sm font-body tracking-wide text-neutral-400">{description}</p> :
          null}
        </div>
        <div className={cn("min-h-0 flex-1 overflow-y-auto px-6 py-5", modalBodyFieldClassName)}>{children}</div>
      </div>
    </div>);

}
