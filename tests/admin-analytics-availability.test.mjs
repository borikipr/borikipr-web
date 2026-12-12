import assert from "node:assert/strict";
import test from "node:test";
import { metricLabel, reportCount } from "../app/admin/analytics/availability.ts";

test("partial provider failures preserve reported values and true zeroes", () => {
  assert.equal(metricLabel(0, "api_error"), "0");
  assert.equal(metricLabel(4110, "connected"), (4110).toLocaleString("es-PR"));
  assert.equal(reportCount([{}], "timeout"), 1);
  assert.equal(reportCount([], "connected"), 0);
  assert.equal(reportCount([], "timeout"), undefined);
});

test("absent metrics do not invent a measured zero", () => {
  assert.equal(metricLabel(undefined, "connected"), "Sin datos");
  assert.equal(metricLabel(undefined, "api_error"), "Error de consulta");
  assert.equal(metricLabel(undefined, "not_configured"), "Sin configurar");
  assert.equal(metricLabel(undefined, "unavailable"), "No disponible");
});
