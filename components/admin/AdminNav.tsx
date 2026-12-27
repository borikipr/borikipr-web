"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Building2,
  ChevronDown,
  ExternalLink,
  FileSignature,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import type { ModuleKey } from "@/lib/admin/access-types";
import styles from "./AdminShell.module.css";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  module?: ModuleKey;
  match: (path: string) => boolean;
};

const baseNavItems: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, match: (path) => path === "/admin" },
  { href: "/admin/propiedades", label: "Propiedades", icon: Building2, module: "properties", match: (path) => path.startsWith("/admin/propiedades") },
  { href: "/admin/leads", label: "Leads", icon: UsersRound, module: "leads", match: (path) => path.startsWith("/admin/leads") },
  { href: "/admin/signatures", label: "Firmas", icon: FileSignature, module: "signatures", match: (path) => path.startsWith("/admin/signatures") },
  { href: "/admin/testimonios", label: "Testimonios", icon: MessageSquareQuote, module: "testimonials", match: (path) => path.startsWith("/admin/testimonios") },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3, module: "analytics", match: (path) => path.startsWith("/admin/analytics") },
];

const teamNavItem: NavItem = { href: "/admin/equipo", label: "Equipo", icon: UsersRound, match: (path) => path.startsWith("/admin/equipo") };
const profileNavItem: NavItem = { href: "/admin/profile", label: "Mi perfil", icon: UserRound, match: (path) => path.startsWith("/admin/profile") };
const websiteNavItem: NavItem = { href: "/", label: "Ver website", icon: ExternalLink, match: () => false };

// Keep in sync with the desktop media query in AdminShell.module.css.
const desktopQuery = "(min-width: 72rem)";
type LogoutAction = () => Promise<void>;

function getNavItems(showTeam: boolean, allowedModules: ModuleKey[]) {
  const visible = baseNavItems.filter((item) => !item.module || allowedModules.includes(item.module));
  return showTeam ? [...visible, teamNavItem] : visible;
}

function Brand({ drawer = false, onNavigate }: { drawer?: boolean; onNavigate?: () => void }) {
  return (
    <Link
      href="/admin"
      prefetch={false}
      className={drawer ? styles.drawerBrandLink : styles.brand}
      aria-label="Borikí Admin, ir al Dashboard"
      onNavigate={onNavigate}
    >
      <strong>Borikí Admin</strong>
      <span>Panel interno</span>
    </Link>
  );
}

function ContentLinkLabel({ label }: { label: string }) {
  const { pending } = useLinkStatus();
  return <span aria-live="polite">{pending ? "Cargando…" : label}</span>;
}

function NavLink({ item, pathname, onNavigate }: { item: NavItem; pathname: string; onNavigate?: () => void }) {
  const Icon = item.icon;
  const active = item.match(pathname);
  return (
    <Link
      href={item.href}
      prefetch={false}
      aria-current={active ? "page" : undefined}
      className={styles.navLink}
      onNavigate={onNavigate}
    >
      <Icon className={styles.navIcon} size={20} strokeWidth={1.85} aria-hidden="true" />
      {item.module === "properties" || item.module === "testimonials"
        ? <ContentLinkLabel label={item.label} />
        : <span>{item.label}</span>}
    </Link>
  );
}

function Logout({ action }: { action: LogoutAction }) {
  return (
    <form action={action}>
      <button type="submit" className={styles.navLink}>
        <LogOut className={styles.navIcon} size={20} aria-hidden="true" />
        <span>Cerrar sesión</span>
      </button>
    </form>
  );
}

export default function AdminNav({
  displayName,
  logoutAction,
  showTeam = false,
  allowedModules = [],
}: {
  displayName: string;
  logoutAction: LogoutAction;
  showTeam?: boolean;
  allowedModules?: ModuleKey[];
}) {
  const pathname = usePathname();
  const items = getNavItems(showTeam, allowedModules);
  const [accountOpen, setAccountOpen] = useState(false);
  const [drawer, setDrawer] = useState<"initial" | "open" | "closed">("initial");
  const mobileOpen = drawer === "open";
  const headerRef = useRef<HTMLElement>(null);
  const desktopNavRef = useRef<HTMLDivElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const headerFocus = useRef<"desktop" | "mobile" | null>(null);

  useEffect(() => {
    const desktop = window.matchMedia(desktopQuery);
    function onResize() {
      const active = document.activeElement;
      const previousControlHidden = active === document.body || headerRef.current?.contains(active);
      if (desktop.matches) {
        if (mobileOpen) setDrawer("closed");
        if (!mobileOpen && previousControlHidden && headerFocus.current === "mobile") {
          headerRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();
        }
      } else {
        setAccountOpen(false);
        if (desktopNavRef.current?.contains(active) || (previousControlHidden && headerFocus.current === "desktop")) {
          mobileTriggerRef.current?.focus();
        }
      }
    }
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, [mobileOpen]);

  useEffect(() => {
    if (!accountOpen) return;
    function onOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !accountRef.current?.contains(event.target)) setAccountOpen(false);
    }
    function onBackOrForward() {
      setAccountOpen(false);
    }
    document.addEventListener("pointerdown", onOutsidePointer);
    window.addEventListener("popstate", onBackOrForward);
    return () => {
      document.removeEventListener("pointerdown", onOutsidePointer);
      window.removeEventListener("popstate", onBackOrForward);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const trigger = mobileTriggerRef.current;
    const header = headerRef.current;
    const background = header?.closest<HTMLElement>("[data-admin-shell]");
    const previousOverflow = document.body.style.overflow;
    const previousInert = background?.inert;
    document.body.style.overflow = "hidden";
    if (background) background.inert = true;
    closeRef.current?.focus();

    function closeDrawer() {
      setDrawer("closed");
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDrawer();
      }
      if (event.key !== "Tab") return;
      const dialog = closeRef.current?.closest("[role=dialog]");
      const focusable = dialog?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("popstate", closeDrawer);
    return () => {
      document.body.style.overflow = previousOverflow;
      if (background) background.inert = previousInert ?? false;
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("popstate", closeDrawer);
      if (trigger?.getClientRects().length) trigger.focus();
      else header?.querySelector<HTMLAnchorElement>("a")?.focus();
    };
  }, [mobileOpen]);

  function closeAccountAndFocus() {
    setAccountOpen(false);
    accountTriggerRef.current?.focus();
  }

  const closeDrawer = () => setDrawer("closed");

  return (
    <>
      <header
        ref={headerRef}
        className={styles.header}
        data-admin-header
        onFocusCapture={(event) => {
          headerFocus.current = desktopNavRef.current?.contains(event.target) ? "desktop"
            : event.target === mobileTriggerRef.current ? "mobile" : null;
        }}
      >
        <div className={styles.headerInner}>
          <button
            ref={mobileTriggerRef}
            aria-controls="admin-mobile-drawer"
            aria-expanded={mobileOpen}
            aria-label="Abrir menú de administración"
            className={styles.mobileButton}
            onClick={() => setDrawer("open")}
            type="button"
          >
            <Menu size={21} aria-hidden="true" />
          </button>
          <Brand />

          <div ref={desktopNavRef} className={styles.desktopControls}>
            <nav aria-label="Navegación admin" className={styles.desktopNav}>
              {items.map((item) => <NavLink key={item.href} item={item} pathname={pathname} />)}
            </nav>
            <div className={styles.desktopUtilities}>
              <NavLink item={websiteNavItem} pathname={pathname} />
              <div
                ref={accountRef}
                className={styles.account}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setAccountOpen(false);
                }}
                onKeyDown={(event) => {
                  if (accountOpen && event.key === "Escape") {
                    event.preventDefault();
                    closeAccountAndFocus();
                  }
                }}
              >
                <button
                  ref={accountTriggerRef}
                  type="button"
                  aria-label={`Cuenta de ${displayName}`}
                  aria-controls="admin-account-panel"
                  aria-expanded={accountOpen}
                  className={styles.accountTrigger}
                  title={displayName}
                  onClick={() => setAccountOpen((open) => !open)}
                >
                  <UserRound size={17} aria-hidden="true" />
                  <span>{displayName}</span>
                  <ChevronDown size={15} aria-hidden="true" />
                </button>
                <div id="admin-account-panel" className={styles.accountPanel} data-open={accountOpen} inert={!accountOpen}>
                  <p className={styles.accountName}>{displayName}</p>
                  <NavLink item={profileNavItem} pathname={pathname} onNavigate={closeAccountAndFocus} />
                  <Logout action={logoutAction} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {drawer !== "initial" && typeof document !== "undefined" && createPortal(
        <div className={styles.drawerOverlay} data-admin-drawer-overlay data-open={mobileOpen} inert={!mobileOpen}>
          <button aria-label="Cerrar menú" className={styles.drawerBackdrop} data-admin-drawer-backdrop tabIndex={-1} onClick={closeDrawer} type="button" />
          <aside
            id="admin-mobile-drawer"
            aria-label="Menú de administración"
            aria-modal="true"
            className={`fixed inset-y-0 left-0 h-dvh ${styles.mobileDrawer}`}
            data-admin-mobile-drawer
            role="dialog"
          >
            <div className={styles.drawerBrand}>
              <Brand drawer onNavigate={closeDrawer} />
              <button ref={closeRef} aria-label="Cerrar menú de administración" className={styles.mobileButton} onClick={closeDrawer} type="button">
                <X size={21} aria-hidden="true" />
              </button>
            </div>
            <div className={styles.drawerScroll} data-admin-drawer-scroll>
              <nav aria-label="Navegación admin móvil" className={styles.drawerNav}>
                <p className={styles.groupLabel}>INICIO</p>
                <NavLink item={items[0]} pathname={pathname} onNavigate={closeDrawer} />
                {items.length > 1 && <p className={styles.groupLabel}>GESTIÓN</p>}
                {items.slice(1).map((item) => <NavLink key={item.href} item={item} pathname={pathname} onNavigate={closeDrawer} />)}
              </nav>
              <div className={styles.drawerUtilities}>
                <p className={styles.groupLabel}>CUENTA</p>
                <NavLink item={profileNavItem} pathname={pathname} onNavigate={closeDrawer} />
                <NavLink item={websiteNavItem} pathname={pathname} onNavigate={closeDrawer} />
                <Logout action={logoutAction} />
                <p className={styles.drawerIdentity}>{displayName}</p>
              </div>
            </div>
          </aside>
        </div>,
        document.body,
      )}
    </>
  );
}
