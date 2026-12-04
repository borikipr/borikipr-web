"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Building2,
  ExternalLink,
  FileSignature,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  PanelLeftClose,
  PanelLeftOpen,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useId, useRef, useState } from "react";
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

function getNavItems(showTeam: boolean, allowedModules: ModuleKey[]) {
  const visible = baseNavItems.filter((item) => !item.module || allowedModules.includes(item.module));
  const dashboard = visible.filter((item) => item.href === "/admin");
  const modules = visible.filter((item) => item.href !== "/admin");
  return { dashboard, modules: showTeam ? [...modules, teamNavItem] : modules };
}

type LogoutAction = () => Promise<void>;

type AdminNavProps = {
  collapsed: boolean;
  displayName: string;
  logoutAction: LogoutAction;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
  onToggleCollapse: () => void;
  showTeam?: boolean;
  allowedModules?: ModuleKey[];
  mobileTriggerRef: React.RefObject<HTMLButtonElement | null>;
};

function AdminNavLink({
  item,
  active,
  collapsed = false,
  mobile = false,
  onNavigate,
  tooltipId,
}: {
  item: NavItem;
  active: boolean;
  collapsed?: boolean;
  mobile?: boolean;
  onNavigate?: () => void;
  tooltipId?: string;
}) {
  const Icon = item.icon;
  const [tooltip, setTooltip] = useState<{ left: number; top: number } | null>(null);

  const showTooltip = useCallback((element: HTMLAnchorElement) => {
    if (!collapsed || mobile) return;
    const rect = element.getBoundingClientRect();
    setTooltip({ left: rect.right + 12, top: rect.top + rect.height / 2 });
  }, [collapsed, mobile]);

  return (
    <Link
      href={item.href}
      prefetch={false}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.label : undefined}
      aria-describedby={tooltip ? tooltipId : undefined}
      data-tooltip={item.label}
      onClick={() => { if (onNavigate) window.setTimeout(onNavigate, 0); }}
      onPointerEnter={(event) => showTooltip(event.currentTarget)}
      onPointerLeave={() => setTooltip(null)}
      onFocus={(event) => showTooltip(event.currentTarget)}
      onBlur={() => setTooltip(null)}
      className={`${styles.navLink} ${mobile ? styles.mobileNavLink : ""} ${active ? styles.navLinkActive : ""}`}
    >
      <span className={styles.navIcon} aria-hidden="true"><Icon size={21} strokeWidth={1.85} /></span>
      <span className={styles.navLabel} data-nav-label aria-hidden={collapsed && !mobile}>{item.label}</span>
      {tooltip && tooltipId && typeof document !== "undefined" && createPortal(
        <span id={tooltipId} role="tooltip" className={styles.tooltip} style={{ left: tooltip.left, top: tooltip.top }}>
          {item.label}
        </span>,
        document.body,
      )}
    </Link>
  );
}

function UtilityLinks({
  collapsed,
  mobile = false,
  onNavigate,
  logoutAction,
  tooltipId,
}: {
  collapsed: boolean;
  mobile?: boolean;
  onNavigate?: () => void;
  logoutAction: LogoutAction;
  tooltipId: string;
}) {
  const pathname = usePathname();

  return (
    <div className={`${styles.utilities} ${mobile ? styles.mobileUtilities : ""}`}>
      <p className={styles.groupLabel} aria-hidden={collapsed && !mobile}>CUENTA</p>
      {[profileNavItem, websiteNavItem].map((item) => (
        <AdminNavLink
          key={item.href}
          item={item}
          active={item.match(pathname)}
          collapsed={collapsed}
          mobile={mobile}
          onNavigate={onNavigate}
          tooltipId={tooltipId}
        />
      ))}
      <form action={logoutAction} className={styles.logoutForm}>
        <button
          type="submit"
          aria-label={collapsed && !mobile ? "Cerrar sesión" : undefined}
          title={collapsed && !mobile ? "Cerrar sesión" : undefined}
          className={`${styles.navLink} ${styles.logoutButton} ${mobile ? styles.mobileNavLink : ""}`}
        >
          <span className={styles.navIcon} aria-hidden="true"><LogOut size={21} strokeWidth={1.85} /></span>
          <span className={styles.navLabel} data-nav-label aria-hidden={collapsed && !mobile}>Cerrar sesión</span>
        </button>
      </form>
    </div>
  );
}

export default function AdminNav({
  collapsed,
  displayName,
  logoutAction,
  mobileOpen,
  onMobileOpenChange,
  onToggleCollapse,
  showTeam = false,
  allowedModules = [],
  mobileTriggerRef,
}: AdminNavProps) {
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const tooltipId = useId();
  const { dashboard, modules } = getNavItems(showTeam, allowedModules);

  useEffect(() => {
    if (!mobileOpen) return;
    const trigger = mobileTriggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function keydown(event: KeyboardEvent) {
      if (event.key === "Escape") onMobileOpenChange(false);
      if (event.key !== "Tab") return;
      const drawer = closeRef.current?.closest("[role=dialog]");
      const focusable = drawer ? [...drawer.querySelectorAll<HTMLElement>('a[href],button:not([disabled])')] : [];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }

    document.addEventListener("keydown", keydown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", keydown);
      trigger?.focus();
    };
  }, [mobileOpen, mobileTriggerRef, onMobileOpenChange]);

  const mobileNavigation = (
    <>
      <div className={styles.mobileBrand}>
        <Link href="/admin" className={styles.mobileBrandLink} aria-label="Borikí Admin, ir al Dashboard">
          <span className={styles.mobileLogoViewport} data-mobile-brand-logo aria-hidden="true">
            <Image src="/logo-erickson-admin.png" alt="" width={195} height={227} priority className={styles.mobileLogo} />
          </span>
          <span><strong>Borikí Admin</strong><small>Panel interno</small></span>
        </Link>
        <button ref={closeRef} aria-label="Cerrar menú de administración" className={styles.mobileClose} onClick={() => onMobileOpenChange(false)} type="button">
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <nav id="admin-primary-navigation-mobile" aria-label="Navegación admin móvil" className={styles.mobileScroller}>
        <p className={styles.groupLabel}>INICIO</p>
        {dashboard.map((item) => <AdminNavLink key={item.href} item={item} active={item.match(pathname)} mobile onNavigate={() => onMobileOpenChange(false)} />)}
        {modules.length > 0 && <p className={`${styles.groupLabel} ${styles.moduleGroupLabel}`}>GESTIÓN</p>}
        {modules.map((item) => <AdminNavLink key={item.href} item={item} active={item.match(pathname)} mobile onNavigate={() => onMobileOpenChange(false)} />)}
      </nav>
      <UtilityLinks collapsed={false} mobile onNavigate={() => onMobileOpenChange(false)} logoutAction={logoutAction} tooltipId={tooltipId} />
      <p className={styles.mobileIdentity}>{displayName}</p>
    </>
  );

  return (
    <>
      <aside className={styles.desktopSidebar} aria-label="Navegación administrativa" data-admin-sidebar>
        <div className={styles.sidebarBrand}>
          <Link href="/admin" className={styles.brandLink} aria-label="Borikí Admin, ir al Dashboard">
            <span className={styles.brandLogoViewport} data-brand-logo>
              <Image src="/logo-erickson-admin.png" alt="" width={195} height={227} priority className={styles.brandLogo} />
            </span>
            <span className={styles.brandCopy} data-brand-copy aria-hidden={collapsed}>
              <strong>Borikí Admin</strong>
              <small>Panel interno</small>
            </span>
          </Link>
          <button
            type="button"
            aria-controls="admin-primary-navigation"
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expandir barra lateral" : "Contraer barra lateral"}
            title={collapsed ? "Expandir barra lateral" : "Contraer barra lateral"}
            onClick={onToggleCollapse}
            className={styles.collapseButton}
          >
            {collapsed ? <PanelLeftOpen size={19} aria-hidden="true" /> : <PanelLeftClose size={19} aria-hidden="true" />}
          </button>
        </div>

        <nav id="admin-primary-navigation" aria-label="Navegación admin" className={styles.desktopScroller}>
          <p className={styles.groupLabel} aria-hidden={collapsed}>INICIO</p>
          {dashboard.map((item) => <AdminNavLink key={item.href} item={item} active={item.match(pathname)} collapsed={collapsed} tooltipId={tooltipId} />)}
          {modules.length > 0 && <p className={`${styles.groupLabel} ${styles.moduleGroupLabel}`} aria-hidden={collapsed}>GESTIÓN</p>}
          {modules.map((item) => <AdminNavLink key={item.href} item={item} active={item.match(pathname)} collapsed={collapsed} tooltipId={tooltipId} />)}
        </nav>

        <UtilityLinks collapsed={collapsed} logoutAction={logoutAction} tooltipId={tooltipId} />
      </aside>

      {mobileOpen && typeof document !== "undefined" && createPortal(
        <div className={styles.drawerOverlay} data-admin-drawer-overlay>
          <button aria-label="Cerrar menú" className={styles.drawerBackdrop} data-admin-drawer-backdrop onClick={() => onMobileOpenChange(false)} type="button" />
          <aside
            id="admin-mobile-drawer"
            aria-label="Menú de administración"
            aria-modal="true"
            className={`fixed inset-y-0 left-0 h-dvh ${styles.mobileDrawer}`}
            data-admin-mobile-drawer
            role="dialog"
          >
            {mobileNavigation}
          </aside>
        </div>,
        document.body,
      )}
    </>
  );
}

export function AdminMobileMenuButton({
  onClick,
  expanded,
  buttonRef,
}: {
  onClick: () => void;
  expanded: boolean;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
}) {
  return (
    <button
      ref={buttonRef}
      aria-controls="admin-mobile-drawer"
      aria-expanded={expanded}
      aria-label="Abrir menú de administración"
      className={styles.mobileMenuButton}
      onClick={onClick}
      type="button"
    >
      <Menu size={21} aria-hidden="true" />
    </button>
  );
}
