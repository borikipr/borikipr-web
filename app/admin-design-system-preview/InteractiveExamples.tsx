"use client";

import { useId, useState } from "react";
import { CircleCheck, FileUp, Search } from "lucide-react";
import { AdminButton, AdminChoice, AdminField } from "@/components/admin/AdminDesign";
import AdminAlert from "@/components/admin/AdminAlert";
import { FilterBar, FormSection } from "@/components/admin/AdminUI";
import design from "@/components/admin/AdminDesign.module.css";

export function Filters({ management = false, onApply, resultCount }: {
  management?: boolean;
  onApply?: (filters: Record<string, string>) => void;
  resultCount?: number;
}) {
  const id = useId();
  const [active, setActive] = useState<string[]>([]);
  return (
    <form
      className={design.filterForm}
      onSubmit={(event) => {
        event.preventDefault();
        const values = Object.fromEntries(Array.from(new FormData(event.currentTarget), ([key, value]) => [key, String(value).trim()]));
        setActive(Object.values(values).filter(Boolean));
        onApply?.(values);
      }}
      onReset={() => { setActive([]); onApply?.({}); }}
    >
      <FilterBar className={design.filterBar}>
        <AdminField id={`${id}-search`} label="Buscar" leading={<Search />}>
          {(control) => <input {...control} type="search" name="q" placeholder={management ? "Buscar por actividad o referencia" : "Buscar por título o municipio"} />}
        </AdminField>
        <AdminField id={`${id}-state`} label="Estado">
          {(control) => <select {...control} name="estado"><option value="">Todos los estados</option><option>Disponible</option><option>Bajo contrato</option>{management ? <option>En revisión</option> : <option>Próximamente</option>}</select>}
        </AdminField>
        <AdminField id={`${id}-category`} label={management ? "Fuente" : "Tipo de propiedad"}>
          {(control) => <select {...control} name="tipo"><option value="">{management ? "Todas las fuentes" : "Todos los tipos"}</option><option>{management ? "Consulta" : "Casa"}</option><option>{management ? "Seguimiento" : "Apartamento"}</option>{!management && <option>Comercial</option>}</select>}
        </AdminField>
        <AdminField id={`${id}-date`} label="Desde">
          {(control) => <input {...control} name="desde" type="date" />}
        </AdminField>
        <div className={design.filterActions}>
          <AdminButton type="reset" variant="outline">Limpiar</AdminButton>
          <AdminButton type="submit">Aplicar filtros</AdminButton>
        </div>
      </FilterBar>
      <p className={design.filterStatus} role="status">
        {resultCount !== undefined
          ? `${resultCount} ${resultCount === 1 ? "propiedad" : "propiedades"} de ejemplo`
          : active.length ? `Filtros de ejemplo activos: ${active.join(" · ")}` : "Se muestran todos los resultados de ejemplo."}
      </p>
    </form>
  );
}

export function PreviewDocumentInput() {
  const [filename, setFilename] = useState("");
  return (
    <AdminField id="preview-document" label="Archivo local" help="El archivo seleccionado se mantiene en tu navegador.">
      {(control) => (
        <div className={design.filePicker}>
          <div className={design.fileTarget}>
            <span aria-hidden="true"><FileUp />Seleccionar PDF</span>
            <input {...control} className={design.fileInput} type="file" accept="application/pdf"
              onChange={(event) => setFilename(event.target.files?.[0]?.name ?? "")} />
          </div>
          <span className={design.fileName} role="status">{filename || "Ningún archivo seleccionado"}</span>
        </div>
      )}
    </AdminField>
  );
}

export function FormExample() {
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const email = event.currentTarget.elements.namedItem("email") as HTMLInputElement;
        setError(!email.validity.valid);
        setSaved(email.validity.valid);
        if (!email.validity.valid) email.focus();
      }}
      onReset={() => { setError(false); setSaved(false); }}
    >
      <FormSection title="Datos generales" description="Campos nativos con etiquetas, ayuda y validación asociada.">
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <AdminField id="ex-title" label="Título de referencia" help="Este texto solo se utiliza en la demostración.">
            {(control) => <input {...control} name="titulo" defaultValue="Residencia de ejemplo" />}
          </AdminField>
          <AdminField id="ex-email" label="Correo del contacto" help="Usa una dirección de ejemplo." error={error ? "Introduce un correo válido." : undefined} required>
            {(control) => <input {...control} name="email" type="email" autoComplete="off" defaultValue="contacto-incompleto" />}
          </AdminField>
          <AdminField id="ex-area" label="Área estimada">
            {(control) => <input {...control} name="area" type="number" min={0} inputMode="decimal" placeholder="0" />}
          </AdminField>
          <AdminField id="ex-password" label="Contraseña (campo de ejemplo)">
            {(control) => <input {...control} type="password" autoComplete="new-password" disabled />}
          </AdminField>
        </div>
        <AdminField id="ex-notes" label="Notas internas" help="Las notas largas se ajustan al ancho disponible.">
          {(control) => <textarea {...control} name="notas" placeholder="Escribe una nota de ejemplo" />}
        </AdminField>
        <div className="grid gap-1 sm:grid-cols-2">
          <fieldset className="min-w-0">
            <legend className="text-sm font-semibold">Representación</legend>
            <AdminChoice type="radio" name="visibilidad" value="lista" defaultChecked>Lista</AdminChoice>
            <AdminChoice type="radio" name="visibilidad" value="tarjeta">Tarjeta</AdminChoice>
          </fieldset>
          <fieldset className="min-w-0">
            <legend className="text-sm font-semibold">Preferencias de ejemplo</legend>
            <AdminChoice name="destacado" defaultChecked>Destacar en el inventario</AdminChoice>
            <AdminChoice name="visible" role="switch">Vista pública de ejemplo</AdminChoice>
          </fieldset>
        </div>
      </FormSection>
      <div className={design.actions}>
        <AdminButton icon={<CircleCheck />} type="submit">Validar formulario</AdminButton>
        <AdminButton variant="outline" type="reset">Restablecer</AdminButton>
      </div>
      {saved && <AdminAlert tone="success" announce="polite">Los campos de ejemplo son válidos.</AdminAlert>}
    </form>
  );
}
