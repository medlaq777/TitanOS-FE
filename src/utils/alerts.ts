import Swal from "sweetalert2";
import type { SweetAlertOptions } from "sweetalert2";

type ConfirmOptions = {
  title: string;
  text: string;
  confirmButtonText?: string;
  cancelButtonText?: string;
};

const baseAlertTheme: Pick<SweetAlertOptions, "background" | "color" | "customClass" | "buttonsStyling"> = {
  background: "rgb(20 23 31 / 0.96)",
  color: "rgb(244 246 248)",
  buttonsStyling: false,
  customClass: {
    popup: "rounded-none border border-outline-variant/35 shadow-2xl backdrop-blur-sm",
    title: "font-display text-lg tracking-wide text-on-surface",
    htmlContainer: "font-body text-sm text-on-surface-variant",
    actions: "gap-2",
    confirmButton:
      "inline-flex min-w-[8.5rem] items-center justify-center rounded-none border border-emerald-400/45 bg-emerald-400/15 px-4 py-2 font-body text-xs font-semibold uppercase tracking-[0.16em] text-emerald-200 transition-colors hover:border-emerald-300/70 hover:bg-emerald-400/25 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-300/50",
    cancelButton:
      "inline-flex min-w-[8.5rem] items-center justify-center rounded-none border border-outline-variant/45 bg-surface-container-high/60 px-4 py-2 font-body text-xs font-semibold uppercase tracking-[0.16em] text-on-surface transition-colors hover:border-outline-variant/70 hover:bg-surface-container-high/85 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-outline-variant/40"
  }
};

export async function confirmAction(options: ConfirmOptions): Promise<boolean> {
  const result = await Swal.fire({
    ...baseAlertTheme,
    title: options.title,
    text: options.text,
    icon: "question",
    showCancelButton: true,
    reverseButtons: true,
    confirmButtonText: options.confirmButtonText ?? "Yes, continue",
    cancelButtonText: options.cancelButtonText ?? "Cancel"
  });

  return result.isConfirmed;
}

export async function notifySuccess(title: string, text?: string): Promise<void> {
  await Swal.fire({
    ...baseAlertTheme,
    title,
    text,
    icon: "success",
    iconColor: "#34d399",
    timer: 1800,
    showConfirmButton: false
  });
}

export async function notifyError(title: string, text?: string): Promise<void> {
  await Swal.fire({
    ...baseAlertTheme,
    title,
    text,
    icon: "error",
    confirmButtonText: "Okay"
  });
}
