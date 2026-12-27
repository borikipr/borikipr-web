"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

import { UploadError, uploadMedia, validateMedia, type MediaPurpose } from "@/lib/admin/media-upload";
type SelectedMedia = { id: string; file: File; previewUrl: string; status: "ready" | "uploading" | "error" | "done"; error?: string; url?: string };
export type UploadControls = { target: string; saving: boolean; onBusy: (busy: boolean) => void };
type Props = UploadControls & { purpose: MediaPurpose; multiple: boolean; title: string; instructions: string; accept: string; onUploaded: (urls: string[]) => void };

function isVideo(file: File) { return file.type.startsWith("video/"); }

export default function MediaDropZone({ target, saving, onBusy, purpose, multiple, title, instructions, accept, onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<SelectedMedia[]>([]);
  const [items, setItems] = useState<SelectedMedia[]>([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => () => itemsRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl)), []);

  const locked = useRef(false);
  const selectFiles = useCallback((list: FileList | File[]) => {
    if (locked.current || saving || !list.length) return;
    if (items.length) { setMessage("Termina la carga o quita los archivos pendientes."); return; }
    const files = Array.from(list);
    if (files.length > (multiple ? 10 : 1)) { setMessage(multiple ? "Selecciona hasta 10 archivos." : "Selecciona una sola imagen."); return; }
    for (const file of files) {
      const error = validateMedia(file, purpose);
      if (error) { setMessage(file.name + ": " + error); return; }
    }
    setMessage("");
    onBusy(true);
    setItems(files.map(file => ({ id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file), status: "ready" })));
  }, [items.length, multiple, onBusy, purpose, saving]);

  function settle(batch: SelectedMedia[]) {
    if (batch.some(item => !item.url)) {
      setItems(batch);
      setMessage(batch.some(item => item.status === "error") ? "Reintenta los archivos pendientes o quítalos para continuar." : "");
      return;
    }
    const urls = [...new Set(batch.map(item => item.url!))];
    if (urls.length) onUploaded(urls);
    batch.forEach(item => URL.revokeObjectURL(item.previewUrl));
    setItems([]);
    onBusy(false);
    setMessage(urls.length ? `Carga completada correctamente: ${batch.map(item => item.file.name).join(", ")}. Guarda los cambios.` : "");
  }

  function remove(id: string) {
    if (locked.current) return;
    const item = items.find(item => item.id === id);
    if (item) URL.revokeObjectURL(item.previewUrl);
    settle(items.filter(item => item.id !== id));
  }

  async function upload() {
    if (!items.length || locked.current || saving) return;
    locked.current = true;
    setUploading(true);
    setMessage("");
    const batch = [...items];
    try {
      for (const [index, item] of batch.entries()) {
        if (item.url) continue;
        batch[index] = { ...item, status: "uploading" };
        setItems([...batch]);
        try {
          const url = await uploadMedia(item.file, purpose, target);
          batch[index] = { ...item, status: "done", url };
        } catch (error) {
          batch[index] = { ...item, status: "error", error: error instanceof UploadError ? error.message : "No se pudo completar la carga." };
        }
        setItems([...batch]);
      }
      settle(batch);
    } finally {
      locked.current = false;
      setUploading(false);
    }
  }

  return (
    <section className={purpose === "property" ? "property-upload-panel" : "rounded-xl border border-slate-200 bg-white p-4 sm:p-5"} aria-labelledby={`${purpose}-upload-title`}>
      <div className={purpose === "property" ? "property-upload-heading" : ""}><div><h2 id={`${purpose}-upload-title`} className={purpose === "property" ? "" : "text-sm font-semibold text-slate-950"}>{title}</h2><p className={purpose === "property" ? "" : "mt-1 text-sm text-slate-600"}>{instructions}</p></div></div>
      <div
        className={purpose === "property" ? `property-upload-zone ${dragging ? "is-dragging" : ""}` : `mt-4 flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-7 text-center transition ${dragging ? "border-[#d4af37] bg-[#fff9e6]" : "border-slate-300 bg-slate-50 hover:border-[#11518b]"}`}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); inputRef.current?.click(); } }}
        onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
        onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; setDragging(true); }}
        onDragLeave={(event) => { event.preventDefault(); if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
        onDrop={(event) => { event.preventDefault(); setDragging(false); selectFiles(event.dataTransfer.files); }}
        role="button" tabIndex={0} aria-label={multiple ? "Arrastra o selecciona imágenes y videos" : "Arrastra o selecciona una imagen"}
      >
        <span className="text-sm font-semibold text-[#11518b]">{multiple ? "Arrastra imágenes o videos aquí" : "Arrastra la imagen aquí"}</span>
        <span className="mt-1 text-sm text-slate-500">o selecciona desde tu dispositivo</span>
        <span className="btn-secondary pointer-events-none mt-3 px-4 py-2 text-sm">Seleccionar {multiple ? "archivos" : "archivo"}</span>
      </div>
      <input ref={inputRef} hidden disabled={saving || uploading} aria-label={multiple ? "Archivos multimedia" : "Archivo multimedia"} type="file" accept={accept} multiple={multiple} onChange={(event) => { if (event.target.files) selectFiles(event.target.files); event.currentTarget.value = ""; }} />
      {items.length > 0 && <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Archivos seleccionados">
        {items.map((item) => <article key={item.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {isVideo(item.file) ? <video src={item.previewUrl} className="h-32 w-full bg-black object-cover" muted playsInline /> : <div className="relative h-32 w-full"><Image src={item.previewUrl} alt="" fill unoptimized className="object-cover" /></div>}
          <div className="flex items-center gap-3 p-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.file.name}</p><p className="text-xs text-slate-500">{(item.file.size / 1024 / 1024).toFixed(1)} MB · {item.status === "uploading" ? "Subiendo…" : item.status === "error" ? item.error : item.url ? "Subido" : "Listo"}</p></div><button type="button" className="text-sm font-semibold text-red-700" onClick={() => remove(item.id)} disabled={uploading}>Quitar</button></div>
        </article>)}
      </div>}
      {(purpose !== "property" || items.length > 0 || message) && <div className="mt-4 flex flex-wrap items-center gap-3"><button type="button" aria-live="polite" className="btn-primary" onClick={upload} disabled={!items.length || uploading || saving}>{uploading ? `Subiendo… ${items.filter(item => item.url || item.status === "error").length}/${items.length}` : items.some(item => item.status === "error") ? "Reintentar pendientes" : `Añadir${items.length ? ` (${items.length})` : ""}`}</button>{message && <p className={`break-all text-sm ${message.includes("correctamente") ? "text-emerald-700" : "text-red-700"}`} role="status">{message}</p>}</div>}
    </section>
  );
}
