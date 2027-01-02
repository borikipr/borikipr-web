"use client";

import Image from "next/image";
import AdminAlert from "@/components/admin/AdminAlert";
import design from "@/components/admin/AdminDesign.module.css";
import { ChangeEvent, DragEvent, KeyboardEvent, type CSSProperties, useActionState, useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, Building2, Camera, ChevronDown, ChevronUp, Eye, EyeOff, ImagePlus, KeyRound, Mail, ShieldCheck, Trash2, Upload, UserRound, X } from "lucide-react";
import { changePassword, updateAccountEmail, updateProfessionalProfile, type ProfileState } from "./actions";
import { PROFESSIONAL_ROLE_OPTIONS, professionalRoleLabels, professionalRoleTitle, rolesRequireLicense, type ProfessionalRoleId } from "@/lib/admin/professional-profile";
import type { PublicProfileApprovalState } from "@/lib/admin/professional-profile";
import PublicProfileStatusBadge from "@/components/admin/PublicProfileStatusBadge";
import { AdminDialog } from "@/components/admin/AdminDialog";

const initial: ProfileState = { error: "", success: "" };
const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const rolePanelStyle: CSSProperties = { background: "#fff", border: "1px solid #cbd5e1", borderRadius: ".625rem", boxShadow: "0 12px 24px rgb(15 23 42 / 16%)", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: ".125rem", left: 0, marginTop: ".375rem", maxHeight: "min(20rem, calc(100vh - 11rem))", overflowY: "auto", padding: ".25rem", position: "absolute", right: 0, top: "100%", zIndex: 50 };

function Feedback({ state }: { state: ProfileState }) {
  if (state.error) return <AdminAlert tone="error" announce="assertive">{state.error}</AdminAlert>;
  if (state.success) return <AdminAlert tone="positive" announce="polite">{state.success}</AdminAlert>;
  return null;
}

function FieldError({ state, field }: { state: ProfileState; field: string }) {
  return state.error && state.field === field ? <AdminAlert tone="error" announce="assertive">{state.error}</AdminAlert> : null;
}

function PasswordField({ id, name, label, autoComplete, minLength }: {
  id: string; name: string; label: string; autoComplete: "current-password" | "new-password"; minLength?: number;
}) {
  const [visible, setVisible] = useState(false);
  return <div className="space-y-1.5">
    <label htmlFor={id} className="text-sm font-semibold text-slate-800">{label}</label>
    <div className="profile-password-control">
      <input id={id} name={name} type={visible ? "text" : "password"} className={design.control} style={{ paddingInlineEnd: "3rem" }} autoComplete={autoComplete} minLength={minLength} required />
      <button type="button" aria-label={visible ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible((value) => !value)}>
        {visible ? <EyeOff aria-hidden="true" size={18}/> : <Eye aria-hidden="true" size={18}/>}
      </button>
    </div>
  </div>;
}

function initials(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? "A"}${parts.length > 1 ? parts.at(-1)?.[0] ?? "" : ""}`.toUpperCase();
}

function Avatar({ imageUrl, name, username, size = "default" }: { imageUrl: string; name: string; username: string; size?: "default" | "large" }) {
  const label = name || username;
  return <div className={`profile-avatar ${size === "large" ? "is-large" : ""}`}>
    {imageUrl ? <Image unoptimized loading="eager" width={80} height={80} src={imageUrl} alt={`Foto de perfil de ${label}`} /> : <span aria-label={`Iniciales de ${label}`}>{initials(label)}</span>}
  </div>;
}

export function ProfilePhotoControl({ imageUrl, onChange, displayName, username, uploadPurpose = "profile", targetId }: { imageUrl: string; onChange: (url: string) => void; displayName: string; username: string; uploadPurpose?: "profile" | "team-profile"; targetId?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File | undefined) {
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) { setError("Usa una imagen JPG, PNG o WebP."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("La foto debe pesar menos de 5 MB."); return; }
    setUploading(true); setError("");
    try {
      const data = new FormData(); data.append("purpose", uploadPurpose); if (targetId) data.append("targetId", targetId); data.append("files", file);
      const response = await fetch("/api/admin/upload", { method: "POST", body: data });
      const result = await response.json() as { ok?: boolean; urls?: string[]; error?: string };
      if (!response.ok || !result.ok || !result.urls?.[0]) throw new Error(result.error || "No se pudo subir la foto.");
      onChange(result.urls[0]);
    } catch (uploadError) { setError(uploadError instanceof Error ? uploadError.message : "No se pudo subir la foto."); }
    finally { setUploading(false); }
  }

  function onInput(event: ChangeEvent<HTMLInputElement>) { void upload(event.target.files?.[0]); event.target.value = ""; }
  function onDrop(event: DragEvent<HTMLButtonElement>) { event.preventDefault(); setIsDragging(false); void upload(event.dataTransfer.files?.[0]); }

  return <div className="profile-photo-control">
    <Avatar imageUrl={imageUrl} name={displayName} username={username} size="large" />
    <div className="min-w-0 flex-1">
      <p className="profile-photo-label">Foto profesional</p>
      <p className="profile-photo-help">JPG, PNG o WebP · hasta 5 MB</p>
      <div className="profile-photo-actions">
        <button type="button" className={`profile-photo-upload ${isDragging ? "is-dragging" : ""}`} onClick={() => inputRef.current?.click()} onDragEnter={() => setIsDragging(true)} onDragLeave={() => setIsDragging(false)} onDragOver={(event) => event.preventDefault()} onDrop={onDrop} disabled={uploading}>
          {uploading ? <Upload aria-hidden="true" size={16} className="animate-pulse" /> : imageUrl ? <Camera aria-hidden="true" size={16} /> : <ImagePlus aria-hidden="true" size={16} />}
          {uploading ? "Subiendo…" : imageUrl ? "Cambiar foto" : "Añadir foto"}
        </button>
        {imageUrl && <button type="button" className="profile-photo-remove" onClick={() => { onChange(""); setError(""); }} disabled={uploading}><Trash2 aria-hidden="true" size={16}/>Eliminar foto</button>}
      </div>
      <input ref={inputRef} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={onInput} aria-label="Seleccionar foto profesional" />
      {error && <p role="alert" className="profile-photo-error">{error}</p>}
    </div>
  </div>;
}

export function RolePicker({ roles, onChange, customTitle, onCustomTitleChange }: {
  roles: ProfessionalRoleId[]; onChange: (roles: ProfessionalRoleId[]) => void; customTitle: string; onCustomTitleChange: (title: string) => void;
}) {
  const [open, setOpen] = useState(false); const [query, setQuery] = useState(""); const [activeIndex, setActiveIndex] = useState(0);
  const pickerRef = useRef<HTMLDivElement>(null);
  const filtered = useMemo(() => PROFESSIONAL_ROLE_OPTIONS.filter((role) => role.label.toLocaleLowerCase("es-PR").includes(query.toLocaleLowerCase("es-PR"))), [query]);
  useEffect(() => {
    if (!open) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!pickerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [open]);
  function toggle(role: ProfessionalRoleId) {
    if (roles.includes(role)) onChange(roles.filter((value) => value !== role));
    else if (roles.length < 2) onChange([...roles, role]);
    setQuery(""); setActiveIndex(0);
  }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setOpen(false); return; }
    if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); setActiveIndex((index) => Math.min(index + 1, Math.max(filtered.length - 1, 0))); return; }
    if (event.key === "ArrowUp") { event.preventDefault(); setOpen(true); setActiveIndex((index) => Math.max(index - 1, 0)); return; }
    if ((event.key === "Enter" || event.key === " ") && open && filtered[activeIndex]) { event.preventDefault(); toggle(filtered[activeIndex].id); }
  }
  return <div className="profile-role-picker">
    <label htmlFor="professionalRoleSearch" className="text-sm font-semibold text-slate-800">Roles profesionales</label>
    <p className="mt-1 text-xs leading-5 text-slate-500">Selecciona hasta dos roles que describan tu trabajo; no cambian tus permisos.</p>
    <div className="profile-role-chips" aria-live="polite">
      {roles.map((role) => <span key={role} className="profile-role-chip">{professionalRoleLabels([role], customTitle)[0]}<button type="button" onClick={() => toggle(role)} aria-label={`Eliminar ${professionalRoleLabels([role], customTitle)[0]}`}><X aria-hidden="true" size={14}/></button></span>)}
    </div>
    <div ref={pickerRef} className={`profile-role-control ${open ? "is-open" : ""}`} style={{ marginTop: ".5rem", position: "relative" }}>
      <input id="professionalRoleSearch" role="combobox" aria-expanded={open} aria-controls="professional-role-options" aria-activedescendant={open && filtered[activeIndex] ? `professional-role-${filtered[activeIndex].id}` : undefined} className={design.control} style={{ paddingRight: "3rem", ...(open ? { borderColor: "#11518b", boxShadow: "0 0 0 3px rgb(17 81 139 / 12%)" } : {}) }} value={query} onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setOpen(true); setActiveIndex(0); }} onKeyDown={onKeyDown} placeholder={roles.length >= 2 ? "Máximo de dos roles seleccionado" : "Buscar o seleccionar un rol"} disabled={roles.length >= 2} />
      <button type="button" className="profile-role-toggle" style={{ alignItems: "center", borderRadius: ".375rem", color: "#4d4d4d", display: "inline-flex", height: "2.5rem", justifyContent: "center", position: "absolute", right: ".25rem", top: ".25rem", width: "2.5rem" }} onClick={() => setOpen((value) => !value)} aria-label={open ? "Cerrar opciones de roles profesionales" : "Abrir opciones de roles profesionales"} aria-controls="professional-role-options" aria-expanded={open} disabled={roles.length >= 2}>{open ? <ChevronUp aria-hidden="true" size={18}/> : <ChevronDown aria-hidden="true" size={18}/>}</button>
      {open && <div id="professional-role-options" role="listbox" aria-label="Opciones de roles profesionales" className="profile-role-options" style={rolePanelStyle}>
        {filtered.length ? filtered.map((role, index) => { const selected = roles.includes(role.id); const disabled = !selected && roles.length >= 2; return <button key={role.id} id={`professional-role-${role.id}`} type="button" role="option" aria-selected={selected} disabled={disabled} className={index === activeIndex ? "is-active" : ""} style={{ alignItems: "center", borderRadius: ".375rem", color: selected || index === activeIndex ? "#0d406d" : "#000000", display: "flex", flex: "0 0 auto", fontSize: ".875rem", gap: ".75rem", justifyContent: "space-between", minHeight: "2.5rem", padding: ".5rem .75rem", textAlign: "left", width: "100%", ...(selected || index === activeIndex ? { background: "#f8f8f8" } : {}) }} onMouseDown={(event) => event.preventDefault()} onClick={() => toggle(role.id)}><span>{role.label}</span>{selected ? <BadgeCheck aria-label="Seleccionado" size={16}/> : null}</button>; }) : <p className="px-3 py-2 text-sm text-slate-500">No encontramos ese rol.</p>}
      </div>}
    </div>
    <input type="hidden" name="professionalRoles" value={JSON.stringify(roles)} />
    {roles.includes("other") && <div className="mt-3 space-y-1.5"><label htmlFor="professionalCustomTitle" className="text-sm font-semibold text-slate-800">Describe tu otro rol</label><input id="professionalCustomTitle" name="professionalCustomTitle" className={design.control} value={customTitle} onChange={(event) => onCustomTitleChange(event.target.value)} maxLength={120} required placeholder="Por ejemplo, Diseño de experiencias" /></div>}
    {roles.length >= 2 && <p className="mt-2 text-xs font-medium text-slate-600">Máximo de dos roles profesionales.</p>}
  </div>;
}

export default function ProfileForms({ displayName, professionalTitle, professionalRoles, professionalLicenseNumber, profileImageUrl, email, username, roleLabel, professionalEmail, professionalPhone, whatsappEnabled, professionalBio, publicProfileEnabled, publicProfileApprovalState }: {
  displayName: string; professionalTitle: string; professionalRoles: ProfessionalRoleId[]; professionalLicenseNumber: string; profileImageUrl: string; email: string; username: string; roleLabel: string; professionalEmail: string; professionalPhone: string; whatsappEnabled: boolean; professionalBio: string; publicProfileEnabled: boolean; publicProfileApprovalState: PublicProfileApprovalState;
}) {
  const [profileState, profileAction, profilePending] = useActionState(updateProfessionalProfile, initial);
  const [emailState, emailAction, emailPending] = useActionState(updateAccountEmail, initial);
  const [passwordState, passwordAction, passwordPending] = useActionState(changePassword, initial);
  const [imageUrl, setImageUrl] = useState(profileImageUrl);
  const initialRoles = professionalRoles.length ? professionalRoles : professionalTitle ? ["other"] as ProfessionalRoleId[] : [];
  const [roles, setRoles] = useState<ProfessionalRoleId[]>(initialRoles);
  const [customTitle, setCustomTitle] = useState(initialRoles.includes("other") ? professionalTitle : "");
  const [licenseNumber, setLicenseNumber] = useState(professionalLicenseNumber);
  const [hasProfessionalPhone, setHasProfessionalPhone] = useState(Boolean(professionalPhone));
  const [whatsappEnabledOverride, setWhatsappEnabledOverride] = useState<boolean | null>(null);
  const [publicEnabled, setPublicEnabled] = useState(publicProfileEnabled);
  const cancelOptOut = useRef<HTMLButtonElement>(null);
  const [confirmOptOut, setConfirmOptOut] = useState(false);
  const effectiveTitle = roles.length ? professionalRoleTitle(roles, customTitle) : "Cargo profesional pendiente";
  const needsLicense = rolesRequireLicense(roles);
  const whatsappEnabledState = whatsappEnabledOverride
    ?? profileState.professionalPhoneWhatsappEnabled
    ?? whatsappEnabled;
  return <div className="profile-settings-layout">
    <aside className="profile-account-summary surface-card" aria-label="Resumen de la cuenta">
      <Avatar imageUrl={imageUrl} name={displayName} username={username} />
      <div className="min-w-0">
        <h2>{displayName || username}</h2>
        <p className="profile-professional-title">{effectiveTitle}</p>
        {needsLicense && licenseNumber ? <p className="profile-license-summary">Lic. {licenseNumber}</p> : null}
        <p className="profile-organization"><Building2 aria-hidden="true" size={14}/>Erickson Real Estate · Borikí</p>
        <p className="break-words" title={email || username}>{email || username}</p>
      </div>
      <div className="profile-role-note"><ShieldCheck aria-hidden="true" size={17}/><span>Rol del sistema: {roleLabel}</span></div>
    </aside>

    <div className="profile-settings-sections surface-card">
      <section className="profile-settings-section" aria-labelledby="profile-identity-heading">
        <header><UserRound aria-hidden="true" size={20}/><div><h2 id="profile-identity-heading">Identidad profesional</h2><p>Cómo te reconoce el equipo dentro de Erickson Real Estate y Borikí.</p></div></header>
        <form action={profileAction} className="profile-settings-form">
          <ProfilePhotoControl imageUrl={imageUrl} onChange={setImageUrl} displayName={displayName} username={username} />
          <input type="hidden" name="profileImageUrl" value={imageUrl} />
          <div className="space-y-1.5"><label htmlFor="displayName" className="text-sm font-semibold text-slate-800">Nombre visible</label><input id="displayName" name="displayName" className={design.control} defaultValue={displayName} maxLength={100} autoComplete="name" required /></div>
          <RolePicker roles={roles} onChange={setRoles} customTitle={customTitle} onCustomTitleChange={setCustomTitle} />
          {needsLicense && <div className="space-y-1.5"><label htmlFor="professionalLicenseNumber" className="text-sm font-semibold text-slate-800">Número de licencia</label><input id="professionalLicenseNumber" name="professionalLicenseNumber" className={design.control} value={licenseNumber} onChange={(event) => setLicenseNumber(event.target.value)} maxLength={80} required placeholder="Lic. C-XXXXX" /><p className="text-xs leading-5 text-slate-500">Se muestra solo como información profesional; no modifica permisos.</p></div>}
          {!needsLicense && <input type="hidden" name="professionalLicenseNumber" value="" />}
          <div className="profile-section-divider" />
          <div className="profile-inline-heading"><UserRound aria-hidden="true" size={18}/><div><h3>Perfil profesional</h3><p>Información preparada para futuras áreas públicas de Borikí.</p></div></div>
          <div className="space-y-1.5"><label htmlFor="professionalBio" className="text-sm font-semibold text-slate-800">Biografía profesional</label><textarea id="professionalBio" name="professionalBio" className={`${design.control} min-h-28`} defaultValue={professionalBio} maxLength={2000} aria-describedby="professionalBioHelp" /><p id="professionalBioHelp" className="text-xs leading-5 text-slate-500">Breve descripción de tu experiencia y servicios.</p></div>
          <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-1.5"><label htmlFor="professionalEmail" className="text-sm font-semibold text-slate-800">Correo profesional</label><input id="professionalEmail" name="professionalEmail" type="email" className={design.control} defaultValue={professionalEmail} maxLength={254} /><p className="text-xs leading-5 text-slate-500">Puede usarse como contacto profesional. No cambia tu correo de acceso.</p></div><div className="space-y-1.5"><label htmlFor="professionalPhone" className="text-sm font-semibold text-slate-800">Teléfono profesional</label><input id="professionalPhone" name="professionalPhone" type="tel" className={design.control} defaultValue={professionalPhone} placeholder="(787) 555-1234" onChange={(event) => { const hasPhone = Boolean(event.target.value.trim()); setHasProfessionalPhone(hasPhone); if (!hasPhone) setWhatsappEnabledOverride(false); }} /></div></div>
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"><input type="checkbox" name="professionalPhoneWhatsappEnabled" value="true" checked={whatsappEnabledState} onChange={(event) => setWhatsappEnabledOverride(event.target.checked)} disabled={!hasProfessionalPhone} className="mt-0.5 h-4 w-4" /><span><strong className="block text-slate-900">Usar este número para WhatsApp</strong>{!hasProfessionalPhone && <span className="mt-1 block text-xs text-slate-500">Añade un teléfono profesional para habilitar WhatsApp.</span>}</span></label>
          <div className="rounded-xl border border-slate-200 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">Perfil profesional público</p>
            <label htmlFor="publicProfileEnabled" className="mt-2 flex min-w-0 items-center gap-3">
              <input
                id="publicProfileEnabled"
                name="publicProfileEnabled"
                type="checkbox"
                role="switch"
                value="true"
                checked={publicEnabled}
                aria-checked={publicEnabled}
                aria-label="Habilitar perfil profesional para áreas públicas"
                aria-describedby="publicProfileEnabledHelp"
                onChange={(event) => {
                  if (!event.target.checked && publicProfileApprovalState === "approved") {
                    setConfirmOptOut(true);
                    return;
                  }
                  setPublicEnabled(event.target.checked);
                }}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 motion-reduce:transition-none ease-in-out peer-focus-visible:ring-2 peer-focus-visible:ring-[#11518b] peer-focus-visible:ring-offset-2 ${
                  publicEnabled ? "bg-[#11518b]" : "bg-[#d9d9d9]"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 motion-reduce:transition-none ease-in-out ${
                    publicEnabled ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </span>
              <span className="min-w-0 text-sm font-medium text-slate-800">Habilitar para áreas públicas</span>
            </label>
            <p id="publicProfileEnabledHelp" className="mt-1 text-xs leading-5 text-slate-500">Requiere revisión antes de estar disponible.</p>
            <div className="mt-2"><PublicProfileStatusBadge state={publicProfileApprovalState} /></div>
          </div>
          <AdminDialog open={confirmOptOut} initialFocus={cancelOptOut} onClose={() => setConfirmOptOut(false)} danger title="Deshabilitar perfil profesional" description="El perfil dejará de estar disponible para futuras áreas públicas hasta que lo habilites nuevamente."><div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" data-variant="outline" className={design.button} ref={cancelOptOut} onClick={() => setConfirmOptOut(false)}>Cancelar</button><button type="button" data-variant="danger" className={design.button} onClick={() => { setPublicEnabled(false); setConfirmOptOut(false); }}>Deshabilitar perfil</button></div></AdminDialog>
          <div className="profile-account-context"><span><Building2 aria-hidden="true" size={16}/>Organización</span><strong>Erickson Real Estate · Borikí</strong></div>
          <FieldError state={profileState} field="professionalRoles" /><FieldError state={profileState} field="professionalLicenseNumber" /><FieldError state={profileState} field="professionalEmail" /><FieldError state={profileState} field="professionalPhone" /><FieldError state={profileState} field="professionalBio" /><FieldError state={profileState} field="profileImageUrl" />
          <div className="profile-form-actions"><button type="submit" disabled={profilePending} className={design.button}>{profilePending ? "Guardando…" : "Guardar cambios"}</button><Feedback state={profileState}/></div>
        </form>
        <form action={emailAction} className="profile-settings-form">
          <div className="profile-section-divider" />
          <div className="profile-inline-heading"><Mail aria-hidden="true" size={18}/><div><h3>Correo y recuperación</h3><p>Se usa para acceso y recuperación segura de la cuenta.</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><label htmlFor="email" className="text-sm font-semibold text-slate-800">Email</label><input id="email" name="email" type="email" className={design.control} defaultValue={email} autoComplete="email" required /></div>
            <div className="space-y-1.5"><label htmlFor="username" className="text-sm font-semibold text-slate-800">Usuario</label><input id="username" className={`${design.control} bg-slate-50 text-slate-600`} value={username} readOnly aria-readonly="true" /></div>
          </div>
          <PasswordField id="profileCurrentPassword" name="currentPassword" label="Confirma tu contraseña actual" autoComplete="current-password" />
          <p className="text-xs leading-5 text-slate-500">Confirma tu contraseña para cambiar el correo de acceso.</p>
          <div className="profile-form-actions"><button type="submit" disabled={emailPending} className={design.button}>{emailPending ? "Actualizando…" : "Actualizar correo de acceso"}</button><Feedback state={emailState}/></div>
        </form>
      </section>

      <section className="profile-settings-section" aria-labelledby="profile-security-heading">
        <header><KeyRound aria-hidden="true" size={20}/><div><h2 id="profile-security-heading">Seguridad</h2><p>Actualiza la contraseña y cierra las demás sesiones activas.</p></div></header>
        <form action={passwordAction} className="profile-settings-form">
          <PasswordField id="passwordCurrent" name="currentPassword" label="Contraseña actual" autoComplete="current-password" />
          <div className="grid gap-4 sm:grid-cols-2">
            <PasswordField id="newPassword" name="newPassword" label="Nueva contraseña" autoComplete="new-password" minLength={12} />
            <PasswordField id="confirmation" name="confirmation" label="Confirmar nueva contraseña" autoComplete="new-password" minLength={12} />
          </div>
          <p className="text-sm leading-6 text-slate-600">Usa al menos 12 caracteres con mayúsculas, minúsculas y un número. El cambio cerrará las demás sesiones.</p>
          <div className="profile-form-actions"><button type="submit" disabled={passwordPending} className={design.button}>{passwordPending ? "Actualizando…" : "Cambiar contraseña"}</button><Feedback state={passwordState}/></div>
        </form>
      </section>
    </div>
  </div>;
}
