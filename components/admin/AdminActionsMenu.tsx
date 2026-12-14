"use client";

import { createPortal } from "react-dom";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { ChevronDown, MoreHorizontal, X } from "lucide-react";

type Placement = Readonly<{ top: number; left: number; width: number; maxHeight?: number; container?: Element | null }>;

function menuItems(container: HTMLElement | null, workspace = false) {
  return container
    ? Array.from(container.querySelectorAll<HTMLElement>(
      workspace ? "[role='menuitem']" : "[role='menuitem']:not([disabled])",
    )).filter((item) => !workspace || !item.matches(":disabled, [hidden]"))
    : [];
}

export function AdminActionsMenu({
  children,
  compact = false,
  label = "Acciones",
  appearance,
  triggerRef,
}: {
  children: ReactNode;
  compact?: boolean;
  label?: string;
  appearance?: "workspace";
  triggerRef?: RefObject<HTMLButtonElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const focusLast = useRef(false);
  const menuId = useId();
  const workspace = appearance === "workspace";

  const place = useCallback(() => {
    const trigger = buttonRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    if (workspace) {
      const margin = 12;
      const gap = 6;
      const height = window.innerHeight;
      const fullHeight = menuRef.current ? menuRef.current.scrollHeight + 2 : 320;
      const below = Math.max(0, height - margin - rect.bottom - gap);
      const above = Math.max(0, rect.top - gap - margin);
      const preferBelow = below >= fullHeight || below >= above;
      const available = Math.min(height - margin * 2, preferBelow ? below : above);
      const maxHeight = Math.max(1, available < 44 ? height - margin * 2 : available);
      const renderedHeight = Math.min(fullHeight, maxHeight);
      const top = available < 44 ? margin : preferBelow ? rect.bottom + gap : rect.top - gap - renderedHeight;
      const width = Math.min(288, window.innerWidth - margin * 2);
      setPlacement({
        top: Math.max(margin, Math.min(top, height - margin - renderedHeight)),
        left: Math.max(margin, Math.min(rect.right - width, window.innerWidth - width - margin)),
        width,
        maxHeight,
        container: trigger.closest("[data-admin-design]"),
      });
      return;
    }
    const menuHeight = menuRef.current?.getBoundingClientRect().height ?? 320;
    const width = Math.min(288, window.innerWidth - 24);
    const below = rect.bottom + 6;
    setPlacement({
      top:
        below + menuHeight > window.innerHeight - 12
          ? Math.max(12, rect.top - menuHeight - 6)
          : below,
      left: Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12)),
      width,
    });
  }, [workspace]);

  useLayoutEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      place();
      const items = menuItems(menuRef.current, workspace);
      if (workspace) items.forEach((item) => { item.tabIndex = -1; });
      items.at(focusLast.current ? -1 : 0)?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open, place, workspace]);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) {
        if (workspace && !((target as Element).closest?.("a[href], button, input, textarea, select, [tabindex]"))) {
          buttonRef.current?.focus();
        }
        setOpen(false);
      }
    };
    const reposition = (event: Event) => {
      if (workspace && event.target instanceof Node && menuRef.current?.contains(event.target)) return;
      place();
    };
    document.addEventListener("pointerdown", close);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", reposition, true);
    return () => {
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open, place, workspace]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = menuItems(menuRef.current, workspace);
    const current = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
      return;
    }
    if (workspace && event.key === "Tab") {
      buttonRef.current?.focus();
      setOpen(false);
      return;
    }
    if (workspace && /^\p{L}$/u.test(event.key) && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const key = event.key.toLocaleLowerCase("es");
      const next = [...items.slice(current + 1), ...items.slice(0, current + 1)].find(
        (item) => item.textContent?.trim().toLocaleLowerCase("es").startsWith(key),
      );
      if (next) {
        event.preventDefault();
        next.focus();
      }
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) || !items.length) return;
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? items.length - 1
          : event.key === "ArrowDown"
            ? (current + 1) % items.length
            : (current - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  const { container, ...menuPosition } = placement ?? {};
  return (
    <div className="admin-actions-menu">
      <button
        ref={(node) => {
          buttonRef.current = node;
          if (triggerRef) triggerRef.current = node;
        }}
        type="button"
        className="admin-actions-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={compact ? label : undefined}
        onClick={() => {
          focusLast.current = false;
          if (workspace && !open) place();
          setOpen((value) => !value);
        }}
        onKeyDown={workspace ? (event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          const last = event.key === "ArrowUp";
          if (open) {
            menuItems(menuRef.current, true).at(last ? -1 : 0)?.focus();
          } else {
            focusLast.current = last;
            place();
            setOpen(true);
          }
        } : undefined}
      >
        {compact ? (
          <MoreHorizontal aria-hidden="true" size={19} />
        ) : (
          <>
            {label} <ChevronDown aria-hidden="true" size={15} />
          </>
        )}
      </button>
      {open &&
        placement &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            data-workspace-menu={workspace ? "" : undefined}
            className="admin-actions-popover"
            style={{ position: "fixed", ...menuPosition }}
            onKeyDown={onKeyDown}
            onClick={(event) => {
              const item = (event.target as HTMLElement).closest("[role='menuitem']");
              if (!item || (workspace && item.getAttribute("aria-disabled") === "true")) return;
              if (workspace) buttonRef.current?.focus({ preventScroll: true });
              setOpen(false);
            }}
          >
            {children}
          </div>,
          container ?? document.body,
        )}
    </div>
  );
}

export function AdminMenuItem({
  children,
  danger = false,
  disabled = false,
  softDisabled = false,
  icon,
  onSelect,
}: {
  children: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  softDisabled?: boolean;
  icon: ReactNode;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      className={`admin-actions-item ${danger ? "is-danger" : ""}`}
      disabled={disabled}
      aria-disabled={softDisabled || undefined}
      onClick={softDisabled ? undefined : onSelect}
    >
      <span aria-hidden="true">{icon}</span>
      <span>{children}</span>
    </button>
  );
}

export function AdminActionDialog({
  children,
  description,
  danger = false,
  onClose,
  open,
  title,
}: {
  children: ReactNode;
  description: string;
  danger?: boolean;
  onClose: () => void;
  open: boolean;
  title: string;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const keyboard = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const items = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(
          "button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]",
        ) ?? [],
      );
      if (!items.length) return;
      const first = items[0];
      const last = items.at(-1)!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", keyboard);
    return () => {
      document.removeEventListener("keydown", keyboard);
      previous?.focus();
    };
  }, [onClose, open]);

  if (!open) return null;
  return createPortal(
    <div
      className="admin-action-dialog-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className={`admin-action-dialog ${danger ? "is-danger" : ""}`}
      >
        <header>
          <div>
            <h2 id={titleId}>{title}</h2>
            <p id={descriptionId}>{description}</p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Cerrar">
            <X aria-hidden="true" size={19} />
          </button>
        </header>
        <div className="admin-action-dialog-content">{children}</div>
      </section>
    </div>,
    document.body,
  );
}
