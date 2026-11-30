"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type ViewerField = { id: string; page_index: number; x: number; y: number; width: number; height: number };

export default function SignerDocumentViewer({
  pageCount,
  fields,
}: {
  pageCount: number;
  fields: readonly ViewerField[];
}) {
  const [pageIndex, setPageIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [highlightId, setHighlightId] = useState<string>();
  const scroll = useRef<HTMLDivElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const selected = fields.find((field) => field.id === highlightId && field.page_index === pageIndex);

  function showHighlight() {
    const viewport = scroll.current;
    const target = highlight.current;
    if (!viewport || !target) return;
    const box = target.getBoundingClientRect();
    const visible = viewport.getBoundingClientRect();
    viewport.scrollBy({
      top: box.top + box.height / 2 - visible.top - visible.height / 2,
      left: box.left + box.width / 2 - visible.left - visible.width / 2,
    });
  }

  useEffect(() => {
    function goToFieldPage(event: Event) {
      const detail = (event as CustomEvent<{ pageIndex?: number; fieldId?: string }>).detail;
      const requested = Number(detail?.pageIndex);
      if (
        Number.isInteger(requested) &&
        requested >= 0 &&
        requested < pageCount
      ) {
        setPageIndex(requested);
        setHighlightId(detail?.fieldId);
      }
    }
    window.addEventListener("boriki:signer-page", goToFieldPage);
    return () =>
      window.removeEventListener("boriki:signer-page", goToFieldPage);
  }, [pageCount]);
  useEffect(() => { showHighlight(); }, [selected]);

  return (
    <section
      className="signer-document-viewer"
      aria-label="Visor del documento"
    >
      <div className="signer-document-toolbar">
        <div className="flex items-center gap-2">
          <button
            className="min-h-11 rounded-lg border bg-white px-3 py-2 font-medium disabled:opacity-50"
            disabled={pageIndex === 0}
            onClick={() => setPageIndex((value) => value - 1)}
            type="button"
          >
            Anterior
          </button>
          <label className="text-sm font-medium">
            Página
            <select
              className="ml-2 min-h-11 rounded-lg border bg-white px-2 py-2"
              value={pageIndex}
              onChange={(event) => setPageIndex(Number(event.target.value))}
            >
              {Array.from({ length: pageCount }, (_, index) => (
                <option key={index} value={index}>
                  {index + 1} / {pageCount}
                </option>
              ))}
            </select>
          </label>
          <button
            className="min-h-11 rounded-lg border bg-white px-3 py-2 font-medium disabled:opacity-50"
            disabled={pageIndex + 1 >= pageCount}
            onClick={() => setPageIndex((value) => value + 1)}
            type="button"
          >
            Siguiente
          </button>
        </div>
        <label className="text-sm font-medium">
          Zoom
          <select
            className="ml-2 min-h-11 rounded-lg border bg-white px-2 py-2"
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
          >
            <option value={0.75}>75%</option>
            <option value={1}>100%</option>
            <option value={1.25}>125%</option>
            <option value={1.5}>150%</option>
          </select>
        </label>
      </div>
      <div className="signer-document-scroll" ref={scroll}>
        <div
          className="relative mx-auto origin-top"
          style={{ width: `${zoom * 100}%`, maxWidth: `${zoom * 900}px` }}
        >
          <Image
            unoptimized
            loading="eager"
            width={1200}
            height={1600}
            src={`/firmar/sesion/pages/${pageIndex}`}
            alt={`Página ${pageIndex + 1} del documento`}
            className="h-auto w-full bg-white shadow-xl"
            onLoad={showHighlight}
          />
          {selected && <span
            aria-hidden="true"
            ref={highlight}
            className="pointer-events-none absolute rounded-sm bg-amber-300/25 ring-2 ring-amber-600"
            style={{ left: `${selected.x * 100}%`, top: `${selected.y * 100}%`,
              width: `${selected.width * 100}%`, height: `${selected.height * 100}%` }}
          />}
        </div>
      </div>
    </section>
  );
}
