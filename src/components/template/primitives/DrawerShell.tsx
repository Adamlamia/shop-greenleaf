// CORE — do not edit in forks.
// Full-screen drawer shell (spec §10: shared primitive behind the mobile
// nav drawer and the — currently deferred — filter drawer). Static scaffold:
// a fixed overlay panel with a title bar and close button; visibility is a
// plain prop with no transition or focus management yet.
import type { ReactNode } from "react";

export interface DrawerShellProps {
  /** Static visibility flag; interactive open/close state arrives in R3. */
  open: boolean;
  title: string;
  children: ReactNode;
}

export function DrawerShell({ open, title, children }: DrawerShellProps) {
  if (!open) return null;

  return (
    // TODO(M4-R3): client boundary — slide-in transition, backdrop dismiss,
    // focus trap, body scroll lock, Escape-to-close.
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-neutral-900/40" aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="absolute inset-y-0 left-0 flex w-full max-w-md flex-col bg-white"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 p-brand">
          <span className="font-semibold">{title}</span>
          <button type="button" aria-label="Close" className="px-2 text-xl">
            ×
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-brand">{children}</div>
      </div>
    </div>
  );
}
