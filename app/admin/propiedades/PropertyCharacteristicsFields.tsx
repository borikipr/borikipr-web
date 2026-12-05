"use client";

import design from "@/components/admin/AdminDesign.module.css";
import { useId, useState, type FormEvent } from "react";
import {
  bedroomTransition, bedroomsApply, characteristicFields, constructionUnits,
  getEditableCharacteristics, isPropertyType, landUnits,
  PropertyCharacteristicsError, validatePropertyCharacteristics,
  type LandUnit, type Measurement, type PropertyType, type StoredPropertyCharacteristics,
} from "@/lib/property-characteristics";
import { propertyCharacteristicsCopy } from "@/locales/property-characteristics";

const copy = propertyCharacteristicsCopy["es-PR"];
const labelClass = "text-sm font-medium text-[#000000]";
type ExistingCharacteristics = StoredPropertyCharacteristics & { tipo_propiedad: PropertyType };

export function usePropertyCharacteristicsValidation(type: string, existing?: ExistingCharacteristics) {
  const [error, setError] = useState("");
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    setError("");
    if (!isPropertyType(type)) return;
    try {
      validatePropertyCharacteristics(new FormData(event.currentTarget), type, existing);
    } catch (failure) {
      if (!(failure instanceof PropertyCharacteristicsError)) throw failure;
      event.preventDefault();
      setError(failure.message);
    }
  }
  return { error, onSubmit };
}

type AreaDraft = { value: string; unit: string; approximate: boolean };
const areaDraft = (initial?: Measurement<LandUnit>): AreaDraft => ({
  value: initial?.value ?? "", unit: initial?.unit ?? "", approximate: initial?.approximate ?? false,
});

function AreaFields({ kind, draft, onChange }: {
  kind: "construction" | "land";
  draft: AreaDraft;
  onChange: (draft: AreaDraft) => void;
}) {
  const id = useId();
  const field = characteristicFields[kind];
  const { value, unit, approximate } = draft;
  const units = kind === "construction" ? constructionUnits : landUnits;

  return (
    <fieldset className="space-y-2">
      <legend className={labelClass}>{copy[kind]} <span className="font-normal">(opcional)</span></legend>
      <label className="sr-only" htmlFor={id}>Medida de {copy[kind].toLowerCase()}</label>
      <input
        id={id} className={design.control} name={`${field}_valor`} inputMode="decimal"
        aria-describedby={`${id}-precision`}
        value={value} onChange={({ target }) => onChange(target.value.trim()
          ? { ...draft, value: target.value }
          : { value: target.value, unit: "", approximate: false })}
      />
      <p id={`${id}-precision`} className="text-xs text-[#4d4d4d]">
        Hasta 4 decimales. Escribe la medida sin separadores de miles.
      </p>
      <label className="sr-only" htmlFor={`${id}-unit`}>Unidad de {copy[kind].toLowerCase()}</label>
      <select
        id={`${id}-unit`} className={design.control} name={`${field}_unidad`}
        value={unit} onChange={(event) => onChange({ ...draft, unit: event.target.value })}
      >
        <option value="">Selecciona la unidad</option>
        {units.map((option) => <option key={option} value={option}>{copy[option]}</option>)}
      </select>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name={`${field}_aproximada`} checked={approximate}
          disabled={!value.trim()} onChange={(event) => onChange({ ...draft, approximate: event.target.checked })} />
        {copy.approximate}
      </label>
    </fieldset>
  );
}

export default function PropertyCharacteristicsFields({ type, existing, error }: {
  type: string;
  existing?: ExistingCharacteristics;
  error?: string;
}) {
  const helpId = useId();
  const [review, setReview] = useState(false);
  const initial = existing && getEditableCharacteristics(existing);
  const [bedrooms, setBedrooms] = useState(String(initial?.bedrooms ?? ""));
  const [bathrooms, setBathrooms] = useState(String(initial?.bathrooms ?? ""));
  const [parking, setParking] = useState(String(initial?.parking ?? ""));
  const [constructionDraft, setConstructionDraft] = useState(() => areaDraft(initial?.construction));
  const [landDraft, setLandDraft] = useState(() => areaDraft(initial?.land));
  if (!isPropertyType(type)) return null;

  const historical = Boolean(existing && !existing.caracteristicas_revisadas);
  const transition = existing && initial && bedroomTransition(existing.tipo_propiedad, type, initial.bedrooms);
  const land = <AreaFields key="land" kind="land" draft={landDraft} onChange={setLandDraft} />;
  const construction = <AreaFields key="construction" kind="construction" draft={constructionDraft} onChange={setConstructionDraft} />;
  const countFields = ([
    ["bedrooms", bedrooms, setBedrooms],
    ["bathrooms", bathrooms, setBathrooms],
    ["parking", parking, setParking],
  ] as const).filter(([key]) => key !== "bedrooms" || bedroomsApply(type)).map(([key, value, setValue]) => (
    <div className="space-y-2" key={key}>
      <label htmlFor={characteristicFields[key]} className={labelClass}>
        {copy[key]} <span className="font-normal">(opcional)</span>
      </label>
      <input
        id={characteristicFields[key]} name={characteristicFields[key]} className={design.control}
        inputMode="numeric" value={value} onChange={(event) => setValue(event.target.value)}
      />
    </div>
  ));

  return (
    <div className="space-y-4">
      {historical && (
        <div className="space-y-2 text-sm">
          <p id={helpId}>Deja en blanco los valores desconocidos. Escribe cero solo si confirmas ese valor.</p>
          {existing && existing.metros_cuadrados > 0 && (
            <p><strong>Superficie anterior sin clasificar:</strong> {existing.metros_cuadrados.toLocaleString("es-PR")} m²</p>
          )}
          <label className="flex items-center gap-2">
            <input type="checkbox" name="confirmar_revision_caracteristicas"
              checked={review} onChange={(event) => setReview(event.target.checked)} />
            Revisar y guardar las características
          </label>
        </div>
      )}
      {transition && (
        <label className="flex items-start gap-2 text-sm" key={type}>
          <input type="checkbox" name="confirmar_cambio_caracteristicas" value={type} required />
          {transition === "hide"
            ? "Confirmo que las habitaciones guardadas se conservarán y dejarán de aplicar públicamente para este tipo."
            : "Revisé las habitaciones recuperadas y confirmo que pueden volver a aplicar para este tipo."}
        </label>
      )}
      <fieldset className="space-y-4" disabled={historical && !review}
        aria-describedby={historical ? helpId : undefined} aria-label="Características físicas">
        {type === "Terreno" ? (
          <>
            <div className="grid gap-6 sm:grid-cols-2">{land}</div>
            <fieldset>
              <legend className="mb-3 text-sm font-semibold">Construcciones y mejoras, si aplica</legend>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">{countFields}{construction}</div>
            </fieldset>
          </>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-5">{countFields}{construction}{land}</div>
        )}
      </fieldset>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
