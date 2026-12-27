"use client";

import design from "@/components/admin/AdminDesign.module.css";
import { AdminButton, AdminField } from "@/components/admin/AdminDesign";
import AdminAlert from "@/components/admin/AdminAlert";
import { AdminPageHeader, AdminPageShell } from "@/components/admin/AdminPageShell";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import Image from "next/image";
import {
  createTestimonioAction,
  getSiguienteOrdenAction,
  type CreateTestimonioState,
} from "../actions";
import ImagenesUploader from "@/app/admin/testimonios/ImagenesUploader";

const initialState: CreateTestimonioState = {
  error: "",
};

export default function NuevoTestimonioPage() {
  const [mediaBusy, setMediaBusy] = useState(false);
  const [mediaTarget, setMediaTarget] = useState("");
  const [state, formAction, pending] = useActionState(
    createTestimonioAction,
    initialState
  );
  const [fotoUrl, setFotoUrl] = useState("");
  const [destacado, setDestacado] = useState(false);
  const [activo, setActivo] = useState(true);
  const [orden, setOrden] = useState(0);

  useEffect(() => {
    async function fetchOrden() {
      const nextOrden = await getSiguienteOrdenAction();
      setOrden(nextOrden);
    }
    fetchOrden();
  }, []);

  const handleUploaded = (urls: string[]) => {
    if (urls[0]) {
      setFotoUrl(urls[0]);
    }
  };

  return (
    <AdminPageShell>
      <div className="mx-auto w-full max-w-[1480px] testimonial-editor-shell">
        <AdminPageHeader eyebrow="Admin · Nuevo testimonio" title="Crear testimonio"
          description="Añade una opinión que fortalezca la confianza de futuros clientes."
          actions={<Link href="/admin/testimonios" className={design.button} data-variant="outline">Volver a testimonios</Link>}
        />

            <form action={formAction} onSubmit={event => { if (mediaBusy || pending) event.preventDefault(); }} className="testimonial-editor-form">
              <input type="hidden" name="mediaTarget" value={mediaTarget} />
              <section className="testimonial-editor-section" aria-labelledby="create-testimonial-main">
                <div className="testimonial-editor-section-heading"><h2 id="create-testimonial-main">Información principal</h2><p>Identifica a la persona y el contexto de su experiencia.</p></div>
              <div className="testimonial-editor-grid">
                <AdminField id="nombre" label="Nombre" required>
                {(control) => <input
                    {...control}
                    name="nombre"
                    type="text"
                    placeholder="Nombre del cliente"
                  />}
              </AdminField>

                <AdminField id="ubicacion" label="Ubicación">
                {(control) => <input
                    {...control}
                    name="ubicacion"
                    type="text"
                    placeholder="Ponce, San Juan, etc."
                  />}
              </AdminField>

                <AdminField id="tipo" label="Tipo" required>
                {(control) => <select
                    {...control}
                    name="tipo"
                    defaultValue="comprador"
                  >
                    <option value="comprador">Comprador</option>
                    <option value="vendedor">Vendedor</option>
                  </select>}
              </AdminField>
              </div>
              </section>

              <section className="testimonial-editor-section" aria-labelledby="create-testimonial-copy">
                <div className="testimonial-editor-section-heading"><h2 id="create-testimonial-copy">Testimonio</h2><p>Escribe el contenido que se mostrará al publicar el testimonio.</p></div>
              <AdminField id="texto" label="Testimonio" required>
                {(control) => <textarea
                  {...control}
                  name="texto"
                  rows={6}
                  placeholder="Escribe aquí la opinión del cliente..."
                />}
              </AdminField>
              </section>

              <section className="testimonial-editor-section" aria-labelledby="create-testimonial-image">
                <input name="foto_url" type="hidden" value={fotoUrl} />
                <div className="testimonial-editor-section-heading"><h2 id="create-testimonial-image">Imagen</h2><p>Una foto es opcional; puedes añadirla ahora o editarla más adelante.</p></div>
                <ImagenesUploader target={mediaTarget} saving={pending} onBusy={busy => { if (busy && !mediaTarget) setMediaTarget("new-" + crypto.randomUUID()); setMediaBusy(busy); }} onUploaded={handleUploaded} />

              {fotoUrl && (
                <div className="space-y-3">
                  <p className="text-sm font-medium text-slate-900">Imagen seleccionada</p>
                  <div className="testimonial-image-preview">
                    <button
                      type="button"
                      onClick={() => setFotoUrl("")}
                      aria-label="Quitar imagen"
                      title="Quitar foto"
                    >
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                    <Image
                      src={fotoUrl}
                      alt="Preview testimonio"
                      fill
                      sizes="(max-width: 768px) 100vw, 320px"
                      className="object-cover"
                    />
                  </div>
                </div>
                )}
              </section>

              <section className="testimonial-editor-section" aria-labelledby="create-testimonial-publish">
                <div className="testimonial-editor-section-heading"><h2 id="create-testimonial-publish">Publicación</h2><p>Define visibilidad, prioridad y posición en la lista.</p></div>
              <div className="testimonial-editor-options">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-[#000000]">
                    Estado
                  </label>
                  <div className="flex h-10 items-center gap-3">
                    <input
                      type="hidden"
                      name="activo"
                      value={activo ? "on" : ""}
                    />
                    <button
                      type="button"
                      onClick={() => setActivo(!activo)}
                      aria-label={activo ? "Ocultar del website" : "Publicar en el website"}
                      aria-pressed={activo}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        activo ? "bg-[#11518b]" : "bg-[#d9d9d9]"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          activo ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                    <span className={`text-sm font-medium ${activo ? "text-[#11518b]" : "text-[#4d4d4d]"}`}>
                      {activo ? "Visible en la web" : "Oculto"}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-[#000000]">
                    Destacado
                  </label>
                  <div className="flex h-10 items-center">
                    <input
                      type="hidden"
                      name="destacado"
                      value={destacado ? "on" : ""}
                    />
                    <button
                      type="button"
                      onClick={() => setDestacado(!destacado)}
                      aria-pressed={destacado}
                      className={`flex h-10 w-40 items-center justify-center gap-2 rounded-xl border transition-all duration-300 ${
                        destacado
                          ? "border-[#d4af37] bg-[#fff9e6] text-[#735900] shadow-sm"
                          : "border-[#d9d9d9] bg-white text-[#4d4d4d] hover:border-[#d4af37] hover:text-[#735900]"
                      }`}
                    >
                      <svg
                        className={`h-5 w-5 ${destacado ? "fill-current" : "fill-none"}`}
                        stroke="currentColor"
                        strokeWidth={2}
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.382-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                        />
                      </svg>
                      <span className="text-sm font-semibold">
                        {destacado ? "Destacado" : "Normal"}
                      </span>
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label htmlFor="orden" className="text-sm font-medium text-[#000000]">Orden</label>
                  <div className="flex items-center gap-2">
                    <button type="button" aria-label="Reducir orden" onClick={() => setOrden(Math.max(0, orden - 1))} className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50">−</button>
                    <input id="orden" name="orden" type="number" min="0" value={orden} onChange={(e) => setOrden(parseInt(e.target.value) || 0)} className={`${design.control} max-w-24 text-center`} />
                    <button type="button" aria-label="Aumentar orden" onClick={() => setOrden(orden + 1)} className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50">+</button>
                  </div>
                </div>
              </div>
              </section>

              {state.error && (
                <AdminAlert tone="error" announce="assertive">{state.error}</AdminAlert>
              )}

              <div className="testimonial-editor-actions">
                <p className="text-sm text-slate-500">Podrás revisar y editar las traducciones después de crear el testimonio.</p>
                <div className="flex flex-wrap gap-3">
                    <AdminButton type="submit" busy={pending} disabled={mediaBusy} busyLabel="Guardando…">Crear testimonio</AdminButton>

                <Link href="/admin/testimonios" className={design.button} data-variant="outline">
                  Cancelar
                </Link>
                </div>
              </div>
            </form>
      </div>
    </AdminPageShell>
  );
}
