"use client";

import { useCallback, useLayoutEffect, useRef, type PointerEvent } from "react";
import { compactDrawingStrokes, drawingPointCount, MAX_DRAWING_POINTS, MAX_DRAWING_STROKES, normalizedDrawingPoint } from "@/lib/signatures/drawing";
import type { DrawnStroke, PdfPoint } from "@/lib/signatures/prototype/types";

const DRAWING_ASPECT_RATIO = 3;
// Browsers can emit several coalesced pen samples per display pixel. Keeping
// sub-pixel duplicates can exhaust the bounded vector payload mid-signature.
const MIN_SAMPLE_DISTANCE_CSS_PX = 0.65;

type ActiveStroke = { pointerId: number; width: number; height: number; points: PdfPoint[] };

export default function DrawnMarkCanvas({
  kind,
  strokes,
  onChange,
  describedBy,
}: {
  kind: "signature" | "initials";
  strokes: readonly DrawnStroke[];
  onChange: (strokes: readonly DrawnStroke[]) => void;
  describedBy: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = useRef<ActiveStroke | null>(null);
  const saved = useRef(strokes);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const width = Math.round(bounds.width * ratio);
    const height = Math.round(bounds.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const context = canvas.getContext("2d");
    if (!context) return;
    context.setTransform(width / bounds.width, 0, 0, height / bounds.height, 0, 0);
    // This white backing is display-only. The form submits vector strokes.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, bounds.width, bounds.height);
    context.strokeStyle = "#0d1b2a";
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = kind === "initials" ? 2.35 : 2.1;

    const visible = active.current ? [...saved.current, active.current.points] : saved.current;
    for (const [first, ...rest] of visible) {
      if (!first || !rest.length) continue;
      context.beginPath();
      context.moveTo(first.x * bounds.width, first.y * bounds.height);
      for (const point of rest) context.lineTo(point.x * bounds.width, point.y * bounds.height);
      context.stroke();
    }
  }, [kind]);

  useLayoutEffect(() => {
    saved.current = strokes;
    redraw();
  }, [redraw, strokes]);
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(redraw);
    observer.observe(canvas);
    window.addEventListener("resize", redraw);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", redraw);
    };
  }, [redraw]);

  function begin(event: PointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary || event.button !== 0 || active.current ||
      saved.current.length >= MAX_DRAWING_STROKES) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height || !Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
    event.preventDefault();
    window.getSelection()?.removeAllRanges();
    event.currentTarget.setPointerCapture(event.pointerId);
    // Coalesced samples can be empty on pointerdown, pointerup and pen hover.
    active.current = { pointerId: event.pointerId, width: bounds.width, height: bounds.height, points: [
      normalizedDrawingPoint(event.clientX, event.clientY, bounds),
    ] };
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = active.current;
    if (!stroke || stroke.pointerId !== event.pointerId || (event.buttons & 1) === 0) return;
    event.preventDefault();
    const bounds = event.currentTarget.getBoundingClientRect();
    if (bounds.width !== stroke.width || bounds.height !== stroke.height) {
      end(event, false);
      return;
    }
    const group = event.nativeEvent.getCoalescedEvents?.();
    const samples = group?.length ? group : [event.nativeEvent];
    let changed = false;
    for (const sample of samples) {
      if (!Number.isFinite(sample.clientX) || !Number.isFinite(sample.clientY)) continue;
      const point = normalizedDrawingPoint(sample.clientX, sample.clientY, bounds);
      const last = stroke.points.at(-1)!;
      const dx = (point.x - last.x) * bounds.width;
      const dy = (point.y - last.y) * bounds.height;
      if (Math.hypot(dx, dy) < MIN_SAMPLE_DISTANCE_CSS_PX) continue;

      // Never stop a live stroke at the vector payload limit. Pen/touch
      // hardware may report many coalesced samples; compact the already
      // captured paths, preserving each stroke's endpoints, then continue.
      if (drawingPointCount(saved.current) + stroke.points.length >= MAX_DRAWING_POINTS) {
        saved.current = compactDrawingStrokes(saved.current);
        onChange(saved.current);
        stroke.points = [...compactDrawingStrokes([stroke.points])[0]];
      }
      stroke.points.push(point);
      changed = true;
    }
    if (changed) redraw();
  }

  function end(event: PointerEvent<HTMLCanvasElement>, keep: boolean) {
    const stroke = active.current;
    if (!stroke || stroke.pointerId !== event.pointerId) return;
    active.current = null;
    // Only contact movement contributes ink. Release and cancellation may carry
    // a synthesized position that is unrelated to the last contact point.
    if (keep && stroke.points.length > 1) {
      saved.current = [...saved.current, stroke.points];
      onChange(saved.current);
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    redraw();
  }

  return (
    <>
      <input type="hidden" name="drawingAspectRatio" value={DRAWING_ASPECT_RATIO} />
      <canvas
        aria-describedby={describedBy}
        aria-label={kind === "initials" ? "Área para dibujar las iniciales" : "Área para dibujar la firma"}
        className="drawn-mark-canvas"
        draggable={false}
        onContextMenu={(event) => event.preventDefault()}
        onDragStart={(event) => event.preventDefault()}
        onLostPointerCapture={(event) => end(event, false)}
        onPointerCancel={(event) => end(event, false)}
        onPointerDown={begin}
        onPointerMove={move}
        onPointerUp={(event) => end(event, true)}
        ref={canvasRef}
        style={{ aspectRatio: DRAWING_ASPECT_RATIO }}
        tabIndex={0}
      />
    </>
  );
}
