import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { appendDrawingPoints, compactDrawingStroke, compactDrawingStrokes, drawingPointCount, hasAdoptableDrawing, MAX_DRAWING_POINTS, normalizedDrawingPoint, normalizedGestureDelta } from "../lib/signatures/drawing.ts";
import { signatureActionPolicy } from "../lib/signatures/action-policy.ts";
import { normalizeSignerCapture } from "../lib/signatures/signer/capture.ts";

const source=(file)=>readFile(path.join(process.cwd(),file),"utf8");

test("pointer coordinates remain normalized across CSS and high-DPI canvas sizes",()=>{
  assert.deepEqual(normalizedDrawingPoint(150,100,{left:50,top:50,width:200,height:100}),{x:.5,y:.5});
  assert.deepEqual(normalizedDrawingPoint(-10,999,{left:0,top:0,width:300,height:150}),{x:0,y:1});
  const dense = Array.from({ length: MAX_DRAWING_POINTS }, (_, index) =>
    normalizedDrawingPoint(index / 7, index / 13, { left: 0, top: 0, width: 733, height: 266 }));
  assert.ok(JSON.stringify([dense]).length < 100_000);
});

test("field drag normalizes horizontal and vertical movement against separate page dimensions",()=>{
  assert.deepEqual(normalizedGestureDelta(100,100,500,1000),{x:.2,y:.1});
});

test("drawings are bounded, adoptable only with complete strokes, and retain fast coalesced points",()=>{
  assert.equal(hasAdoptableDrawing([]),false);
  assert.equal(hasAdoptableDrawing([[{x:.1,y:.2}]]),false);
  const points=Array.from({length:MAX_DRAWING_POINTS+50},(_,index)=>({x:(index%100)/100,y:.5}));
  const result=appendDrawingPoints([[{x:.1,y:.2}]],points);
  assert.equal(result[0].length,MAX_DRAWING_POINTS);
  assert.equal(hasAdoptableDrawing(result),true);
});

test("dense pointer sampling compacts without truncating canvas reach or connecting strokes",()=>{
  const dense=Array.from({length:MAX_DRAWING_POINTS},(_,index)=>({x:index/(MAX_DRAWING_POINTS-1),y:.5}));
  const compacted=compactDrawingStroke(dense);
  assert.ok(compacted.length<dense.length);
  assert.deepEqual(compacted[0],dense[0]);
  assert.deepEqual(compacted.at(-1),dense.at(-1));
  const strokes=compactDrawingStrokes([dense,[{x:.9,y:.1},{x:.95,y:.2}]]);
  assert.deepEqual(strokes[1],[{x:.9,y:.1},{x:.95,y:.2}]);
  assert.ok(drawingPointCount(strokes)<drawingPointCount([dense,strokes[1]]));
  assert.equal(strokes.length,2);
});

test("drawn initials use existing vector evidence without weakening typed initials",()=>{
  const drawn=normalizeSignerCapture("initials",{method:"drawn",strokes:[[{x:.1,y:.2},{x:.8,y:.7}]]});
  const typed=normalizeSignerCapture("initials",{method:"typed",value:"CJSE",style:"allura"});
  assert.equal(drawn.captureMethod,"drawn_vector");
  assert.equal(drawn.signatureStyleId,null);
  assert.equal(typed.captureMethod,"typed");
  assert.equal(typed.signatureStyleId,"allura");
  assert.notEqual(drawn.valueSha256,typed.valueSha256);
});

test("lifecycle action policy is state-aware and deletion fails closed",()=>{
  assert.deepEqual(signatureActionPolicy({status:"draft",operationallyHidden:false,sourceAvailable:true,deletionEligible:true}),["edit","duplicate","archive","delete"]);
  const waiting=signatureActionPolicy({status:"partially_signed",operationallyHidden:false,sourceAvailable:true,deletionEligible:false});
  for(const action of ["view","resend","remind","correct","cancel","duplicate","history"])assert.ok(waiting.includes(action));
  assert.ok(waiting.includes("archive"));
  const completed=signatureActionPolicy({status:"completed",operationallyHidden:false,sourceAvailable:true,deletionEligible:false});
  assert.ok(completed.includes("duplicate")&&completed.includes("archive")&&completed.includes("history")&&completed.includes("advanced"));
  assert.ok(!completed.includes("delete")&&!completed.includes("cancel"));
  const archived=signatureActionPolicy({status:"completed",operationallyHidden:true,sourceAvailable:true,deletionEligible:false});
  assert.ok(archived.includes("restore")&&!archived.includes("archive"));
});

test("signer and Admin UI expose drawn initials and consistent accessible actions",async()=>{
  const [form,canvas,detail,actions]=await Promise.all([
    source("app/firmar/sesion/SignerFieldForm.tsx"),source("components/signatures/DrawnMarkCanvas.tsx"),source("app/admin/signatures/[id]/page.tsx"),source("components/admin/signatures/SignatureDocumentActions.tsx"),
  ]);
  assert.match(form,/signatureLike && \(/);
  assert.match(form,/Adoptar iniciales dibujadas/);
  assert.match(form,/hasAdoptableDrawing/);
  assert.match(canvas,/getCoalescedEvents/);
  assert.match(canvas,/devicePixelRatio/);
  assert.match(canvas,/ResizeObserver/);
  assert.match(canvas,/context\.beginPath\(\)/);
  assert.match(canvas,/context\.moveTo\(first\.x/);
  assert.match(canvas,/onPointerCancel/);
  const styles=await source("app/globals.css");
  assert.match(styles,/\.drawn-mark-canvas[\s\S]*?bg-white/);
  assert.match(styles,/touch-action:\s*none/);
  assert.match(detail,/Descargar documento firmado/);
  assert.match(detail,/Descargar certificado/);
  assert.match(actions,/Acciones/);
  assert.match(actions,/Desarchivar/);
  assert.match(actions,/Eliminar definitivamente/);
});

test("new request accepts an unrestricted free-text document description",async()=>{
  const form=await source("app/admin/signatures/nuevo/NewSignatureDraftForm.tsx");
  const editor=await source("components/admin/signatures/SignatureDraftEditor.tsx");
  const detail=await source("app/admin/signatures/[id]/page.tsx");
  assert.match(form,/name="documentType"[\s\S]*?type="text"/);
  assert.match(form,/list="signature-document-type-suggestions"/);
  assert.match(editor,/tengo autoridad para enviarlo/);
  assert.match(form,/por sí solo no decide si es elegible/);
  assert.doesNotMatch(detail,/getSignatureDocumentTypeDefinition|definition\?\.guidance/);
});
