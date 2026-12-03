"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { ModuleKey } from "@/lib/admin/access-types";
import AdminNav, { AdminMobileMenuButton } from "./AdminNav";
import styles from "./AdminShell.module.css";

const SIDEBAR_PREFERENCE_KEY = "boriki-admin-sidebar-collapsed";

type LogoutAction = () => Promise<void>;

export default function AdminShell({
  children,
  displayName,
  footer,
  logoutAction,
  showTeam,
  allowedModules,
}: {
  children: ReactNode;
  displayName: string;
  footer: ReactNode;
  logoutAction: LogoutAction;
  showTeam: boolean;
  allowedModules: ModuleKey[];
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [preferenceReady, setPreferenceReady] = useState(false);
  const [animateLayout, setAnimateLayout] = useState(false);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(SIDEBAR_PREFERENCE_KEY) === "true");
    } catch {
      // Browser storage can be unavailable; expanded navigation remains usable.
    } finally {
      setPreferenceReady(true);
    }
  }, []);

  useEffect(() => {
    if (!preferenceReady) return;
    try {
      window.localStorage.setItem(SIDEBAR_PREFERENCE_KEY, String(collapsed));
    } catch {
      // Keep the current preference in memory when browser storage is unavailable.
    }
  }, [collapsed, preferenceReady]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeDrawerOnDesktop = () => {
      if (desktop.matches) setMobileOpen(false);
    };
    desktop.addEventListener("change", closeDrawerOnDesktop);
    return () => desktop.removeEventListener("change", closeDrawerOnDesktop);
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setAnimateLayout(true);
    setCollapsed((current) => !current);
  }, []);
  const handleMobileOpenChange = useCallback((open: boolean) => setMobileOpen(open), []);

  return (
    <div
      className={styles.shell}
      data-admin-shell
      data-collapsed={collapsed ? "true" : "false"}
      data-preference-ready={preferenceReady ? "true" : "false"}
      data-animate-layout={animateLayout ? "true" : "false"}
    >
      <AdminNav
        collapsed={collapsed}
        displayName={displayName}
        logoutAction={logoutAction}
        mobileOpen={mobileOpen}
        onMobileOpenChange={handleMobileOpenChange}
        onToggleCollapse={handleToggleCollapse}
        showTeam={showTeam}
        allowedModules={allowedModules}
        mobileTriggerRef={mobileTriggerRef}
      />

      <div className={styles.workspace}>
        <header className={styles.header}>
          <div className={styles.headerStart}>
            <AdminMobileMenuButton
              buttonRef={mobileTriggerRef}
              onClick={() => setMobileOpen(true)}
              expanded={mobileOpen}
            />
            <div className={styles.headerBrand}>
              <p className={styles.desktopHeaderTitle}>Panel interno</p>
              <div className={styles.mobileHeaderTitle}>
                <strong>Borikí Admin</strong>
                <span>Panel interno</span>
              </div>
            </div>
          </div>
          <Link href="/admin/profile" className={styles.sessionIdentity} aria-label={`Sesión: ${displayName}`}>
            <span className={styles.identityIcon} aria-hidden="true"><UserRound size={17} /></span>
            <span className={styles.identityLabel}>Sesión:</span>
            <strong>{displayName}</strong>
          </Link>
        </header>

        <div id="admin-content" tabIndex={-1} className={styles.content}>
          {children}
        </div>
        {footer}
      </div>
    </div>
  );
}
