"use client";
// CORE — do not edit in forks.
// Full-screen drawer shell (spec §10: shared primitive behind the mobile
// nav drawer and the — currently deferred — filter drawer). Stays mounted so
// the panel can slide in/out (transform transition, motion-reduce aware);
// while open it locks body scroll, traps focus, and closes on Escape or
// backdrop click. Closed state is inert (React 19) so nothing is focusable.
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";

export interface DrawerShellProps {
  open: boolean;
  /** Close request — Escape, backdrop click, or the × button. */
  onClose: () => void;
  title: string;
  children: ReactNode;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function DrawerShell({ open, onClose, title, children }: DrawerShellProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  // Body scroll lock + initial focus while open. On close (Escape, backdrop,
  // or the × button — all flow through open → false) focus returns to the
  // element that opened the drawer (M4-R4 defect (a)).
  useEffect(() => {
    if (!open) return;
    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      openerRef.current?.focus();
      openerRef.current = null;
    };
  }, [open]);

  // Escape closes; Tab cycles within the panel (focus trap).
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      inert={!open}
      aria-hidden={!open}
      className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`}
    >
      <div
        aria-hidden
        onClick={onClose}
        className={`absolute inset-0 bg-neutral-900/40 transition-opacity duration-300 motion-reduce:transition-none ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={`absolute inset-y-0 left-0 flex w-full max-w-md flex-col bg-white transition-transform duration-300 motion-reduce:transition-none ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 p-brand">
          <span className="font-semibold">{title}</span>
          <button type="button" aria-label="Close" onClick={onClose} className="px-2 text-xl">
            ×
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-brand">{children}</div>
      </div>
    </div>
  );
}
