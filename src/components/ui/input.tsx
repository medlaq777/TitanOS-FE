import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  labelClassName?: string;
  wrapperClassName?: string;
}

const baseInputClassName =
"w-full bg-transparent border-0 border-b border-outline-variant/30 px-0 py-3 text-on-surface placeholder:text-neutral-700 focus:ring-0 focus:border-primary focus:outline-none transition-all font-body text-sm";

const baseLabelClassName =
"block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2";

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, labelClassName, wrapperClassName, id, ...props }, ref) => {
    if (!label) {
      return <input ref={ref} id={id} className={cn(baseInputClassName, className)} {...props} />;
    }

    return (
      <div className={cn("group", wrapperClassName)}>
        <label htmlFor={id} className={cn(baseLabelClassName, labelClassName)}>
          {label}
        </label>
        <input ref={ref} id={id} className={cn(baseInputClassName, className)} {...props} />
      </div>);

  }
);

Input.displayName = "Input";
