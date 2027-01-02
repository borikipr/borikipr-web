import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { clean } from "../scripts/clean.mjs";

const info = JSON.stringify({
  version: "5.9.3", root: [2],
  fileNames: ["./node_modules/typescript/lib/lib.es5.d.ts", "./app/layout.tsx"],
  fileInfos: ["a".repeat(64), "b".repeat(64)],
});
const key = "tsconfig.tsbuildinfo";

function fixture(t) {
  const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "boriki-test-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = n => path.join(root, n);
  const put = (n, data = "{}") => {
    fs.mkdirSync(path.dirname(file(n)), { recursive: true });
    fs.writeFileSync(file(n), data);
  };
  execFileSync("git", ["init", "-q"], { cwd: root });
  const name = "borikipr-web";
  put("package.json", JSON.stringify({ name, private: true, dependencies: { next: "16" } }));
  put("package-lock.json", JSON.stringify({ name, packages: { "": { name } } }));
  put("next.config.ts");
  put("tsconfig.json");
  put("app/layout.tsx");
  put(".gitignore", ".next/\n*.tsbuildinfo\n");
  return { root, put, file };
}

test("dry run and repeated cleanup preserve private, source and ambiguous files", t => {
  const { root, put, file } = fixture(t);
  const keep = [".env.local", "db/migrations/0001.sql", "tmp/db", "public/a.jpg", "private.pem",
    "backup.zip", "test-results/trace.zip", "node_modules/pkg/index.js", ".next-custom/cache/x",
    ".next/cache/turbopack/unknown/file", ".next/cache/.tsbuildinfo"];
  for (const p of keep) put(p, "private");
  put(key, info);
  assert.equal(clean(root), 0);
  assert.equal(fs.readFileSync(file(key), "utf8"), info);
  assert.equal(clean(root, true), info.length);
  assert.equal(fs.existsSync(file(key)), false);
  for (const p of keep) assert.equal(fs.readFileSync(file(p), "utf8"), "private");
  assert.equal(clean(root, true), 0);
});

test("rejects invalid identity, tracked caches, build locks and extra CLI paths", t => {
  const { root, put, file } = fixture(t);
  put(key, info);
  put(".next/dev/lock");
  assert.equal(clean(root, true), 0);
  fs.unlinkSync(file(".next/dev/lock"));
  execFileSync("git", ["add", "-f", key], { cwd: root });
  assert.equal(clean(root, true), 0);
  put("scripts/clean.mjs", fs.readFileSync(new URL("../scripts/clean.mjs", import.meta.url)));
  for (const arg of ["../private", "--apply"]) {
    const cmd = spawnSync(process.execPath, ["scripts/clean.mjs", "--check", arg], { cwd: root });
    assert.notEqual(cmd.status, 0);
  }
  put("package.json", "{}");
  assert.throws(() => clean(root, true), /Proyecto incorrecto/);
  assert.throws(() => clean(file("app"), true), /Git/);
  assert.equal(fs.readFileSync(file(key), "utf8"), info);
});

test("rejects a directory link (junction on Windows) without touching its target", t => {
  const { root, file } = fixture(t);
  const other = fixture(t);
  other.put("cache/.tsbuildinfo", info);
  fs.symlinkSync(other.root, file(".next"), process.platform === "win32" ? "junction" : "dir");
  assert.throws(() => clean(root, true), /Enlace/);
  assert.equal(fs.readFileSync(other.file("cache/.tsbuildinfo"), "utf8"), info);
});

test("rejects file symlinks and preserves hard links", t => {
  const { root, file, put } = fixture(t);
  put("private", info);
  fs.linkSync(file("private"), file(key));
  assert.equal(clean(root, true), 0);
  fs.unlinkSync(file(key));
  try { fs.symlinkSync(file("private"), file(key), "file"); }
  catch (e) {
    if (e.code === "EPERM" && process.platform === "win32") return t.skip("No file symlink privilege");
    throw e;
  }
  assert.throws(() => clean(root, true), /Enlace/);
  assert.equal(fs.readFileSync(file("private"), "utf8"), info);
});

test("stops on a failed unlink and records only completed deletions", t => {
  const { root, put, file } = fixture(t);
  put(key, info);
  put(".next/cache/.tsbuildinfo", info);
  const unlink = fs.unlinkSync;
  let manifest;
  const log = t.mock.method(console, "log", (label, name) => {
    if (label === "Manifiesto:") manifest = name;
  });
  const failure = t.mock.method(fs, "unlinkSync", p => {
    if (p === file(".next/cache/.tsbuildinfo")) throw Error("locked");
    unlink(p);
  });
  try {
    assert.throws(() => clean(root, true), /locked/);
    assert.equal(fs.existsSync(file(".next/cache/.tsbuildinfo")), true);
    const lines = fs.readFileSync(manifest, "utf8").trim().split("\n").map(x => JSON.parse(x));
    assert.deepEqual(lines.slice(1).map(x => x.removed), [key]);
  } finally { failure.mock.restore(); log.mock.restore(); }
});

test("Turbopack requires a complete matching database without unknown files", t => {
  const { root, put, file } = fixture(t);
  const dir = ".next/cache/turbopack/v16.3.0-d73f5622/";
  put(".next/build-manifest.json");
  put(dir + "CURRENT", Buffer.from([0, 0, 0, 2]));
  put(dir + "LOG", "Time");
  put(dir + "00000001.sst", Buffer.alloc(52));
  put(dir + "00000002.meta", Buffer.from("fe4ada4a", "hex"));
  put(dir + "private.pdf");
  assert.equal(clean(root, true), 0);
  assert.ok(fs.existsSync(file(dir + "CURRENT")));
  fs.unlinkSync(file(dir + "private.pdf"));
  assert.equal(clean(root, true), 60);
  assert.ok(fs.existsSync(file(dir + "LOG")));
  assert.equal(clean(root, true), 0);
});
