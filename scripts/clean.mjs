import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(import.meta.url);
const project = path.dirname(path.dirname(here));
const stat = p => fs.lstatSync(p, { throwIfNoEntry: false });
const read = p => fs.readFileSync(p, "utf8");
const run = (program, args, cwd) => execFileSync(program, args, {
  cwd, encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
}).trim();

function busy() {
  // Inspect locally only. Never print command lines, which may contain credentials.
  const commands = process.platform === "win32"
    ? run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command",
      "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" -ErrorAction Stop | ForEach-Object CommandLine"])
    : run("ps", ["-A", "-o", "args="]);
  if (!commands) throw Error("No se pudo verificar la actividad");
  return /(?:^|[\\/\s"])(?:next(?:-server)?|tsc|playwright|turbo|vite|webpack)(?:\.js|\.cmd)?(?:[\s"()]|$)|next[\\/]dist[\\/]|playwright[\\/]|npm (?:run )?(?:build|dev|test(?!:clean)|start)\b/im.test(commands);
}

// All paths originate here. No caller-supplied directory or glob is accepted.
function inspect(root, rel) {
  let p = root;
  for (const part of rel.split("/")) {
    if (!/^[a-zA-Z0-9_.-]+$/.test(part) || part === "." || part === "..") throw Error("Ruta inválida");
    p = path.join(p, part);
    const s = stat(p);
    if (!s) return;
    if (s.isSymbolicLink() || fs.realpathSync.native(p) !== p) throw Error("Enlace o ruta no canónica: " + rel);
  }
  return stat(p);
}

function validate(root) {
  if (fs.realpathSync.native(root) !== root ||
      fs.realpathSync.native(run("git", ["rev-parse", "--show-toplevel"], root)) !== root)
    throw Error("Raíz Git inválida");
  for (const p of ["package.json", "package-lock.json", "next.config.ts", "tsconfig.json", "app/layout.tsx"]) {
    if (!inspect(root, p)?.isFile()) throw Error("Proyecto incompleto");
  }
  const pkg = JSON.parse(read(path.join(root, "package.json")));
  const lock = JSON.parse(read(path.join(root, "package-lock.json")));
  if (pkg.name !== "borikipr-web" || !pkg.private || !pkg.dependencies?.next ||
      lock.name !== pkg.name || lock.packages?.[""]?.name !== pkg.name)
    throw Error("Proyecto incorrecto");
}

function size(p) {
  const s = stat(p);
  if (!s || s.isSymbolicLink()) return 0;
  if (s.isFile()) return s.size;
  if (!s.isDirectory() || fs.realpathSync.native(p) !== p) return 0;
  return fs.readdirSync(p).reduce((sum, n) => sum + size(path.join(p, n)), 0);
}

function incremental(p) {
  try {
    const data = JSON.parse(read(p));
    return /^\d+\.\d+\.\d+$/.test(data.version) && Array.isArray(data.root) &&
      Array.isArray(data.fileNames) && Array.isArray(data.fileInfos) &&
      data.fileNames.length === data.fileInfos.length &&
      data.fileNames.some(n => /node_modules\/typescript\/lib\/lib\.es5\.d\.ts$/.test(n)) &&
      data.fileNames.some(n => /(?:^|\/)app\/layout\.tsx$/.test(n)) &&
      data.fileInfos.every(i => /^[a-f0-9]{64}$/.test(i?.version ?? i));
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }
}

function prefix(file, length) {
  const fd = fs.openSync(file, "r");
  try {
    const bytes = Buffer.alloc(length);
    if (fs.readSync(fd, bytes) !== length) throw Error("Caché truncada");
    return bytes;
  } finally { fs.closeSync(fd); }
}

// Only the known Next 16.3 Turbopack database layout. Reject the entire
// generation on any extra entry. Never remove build output or a distDir.
function turbo(root, rel) {
  const dir = path.join(root, rel);
  const names = fs.readdirSync(dir);
  if (!names.includes("CURRENT") || !names.includes("LOG") ||
      !names.some(n => n.endsWith(".sst"))) return [];
  for (const name of names) {
    if (!/^(CURRENT|LOG|\d{8}\.(meta|sst))$/.test(name)) return [];
    const s = inspect(root, rel + "/" + name);
    if (!s?.isFile() || s.nlink !== 1 || (name === "CURRENT" && s.size !== 4)) return [];
    const file = path.join(dir, name);
    if (name.endsWith(".meta") && prefix(file, 4).readUInt32BE() !== 0xfe4ada4a) return [];
    if (name.endsWith(".sst") && (s.size < 52 || prefix(file, 2).readUInt16BE() !== 0)) return [];
  }
  const id = prefix(path.join(dir, "CURRENT"), 4).readUInt32BE();
  if (!names.includes(String(id).padStart(8, "0") + ".meta")) return [];
  // Invalidate the index first. Preserve the log for diagnosis.
  return ["CURRENT", ...names.filter(n => n.endsWith(".meta") || n.endsWith(".sst"))]
    .map(n => rel + "/" + n);
}

function plan(root) {
  const targets = [];
  const protectedPaths = [];
  function add(rel, files, reason) {
    if (!files.length || run("git", ["ls-files", "--", rel], root) ||
        !run("git", ["check-ignore", "--", rel], root)) {
      protectedPaths.push(rel);
      return;
    }
    for (const file of files) {
      const s = inspect(root, file);
      if (!s?.isFile() || s.nlink !== 1) throw Error("Archivo inseguro");
      targets.push({ file, reason, bytes: s.size, ino: s.ino, modified: s.mtimeMs });
    }
  }
  for (const rel of ["tsconfig.tsbuildinfo", ".next/cache/.tsbuildinfo"]) {
    const s = inspect(root, rel);
    if (s) add(rel, s.isFile() && s.nlink === 1 && incremental(path.join(root, rel)) ? [rel] : [], "TypeScript incremental");
  }
  for (const dist of [".next", ".next/dev"]) {
    const base = dist + "/cache/turbopack";
    if (!inspect(root, base)?.isDirectory()) continue;
    for (const name of fs.readdirSync(path.join(root, base))) {
      const rel = base + "/" + name;
      if (!/^v16\.3\.0-[a-f0-9]{8}$/.test(name) ||
          !inspect(root, rel)?.isDirectory() || !inspect(root, dist + "/build-manifest.json")?.isFile()) {
        protectedPaths.push(rel);
        continue;
      }
      add(rel, turbo(root, rel), "Turbopack 16.3");
    }
  }
  return { targets, protectedPaths };
}

function locked(root) {
  return [".next/lock", ".next/dev/lock", ".next/cache/lock", "test-results/.lock"]
    .some(p => inspect(root, p));
}

export function clean(root, apply = false) {
  validate(root);
  const blocked = locked(root) || busy();
  for (const name of fs.readdirSync(root)) {
    if (/^\.next(?:-|$)|^(test-results|playwright-report|tmp|screenshots|artifacts)$/.test(name)) {
      const bytes = blocked ? null : size(path.join(root, name));
      console.log(name === ".next" ? "KEEP" : "REVIEW", JSON.stringify(name),
        bytes === null ? "posible actividad" : bytes + " bytes",
        bytes >= 1_000_000_000 ? "≥ 1 GB" : "", "conservar directorio");
    }
  }
  if (blocked) {
    console.log("KEEP: actividad detectada. No se inspeccionarán bases en uso.");
    console.log("Bytes lógicos elegibles: 0");
    return 0;
  }
  const { targets, protectedPaths } = plan(root);
  for (const p of protectedPaths) console.log("REVIEW", JSON.stringify(p), "formato ambiguo o versionado");
  for (const t of targets) console.log("REGENERABLE", t.file, t.bytes, t.reason);
  const bytes = targets.reduce((n, t) => n + t.bytes, 0);
  console.log("Bytes lógicos elegibles:", bytes);
  if (!apply || !bytes) return 0;

  const manifest = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "boriki-clean-")), "manifest.jsonl");
  fs.writeFileSync(manifest, JSON.stringify({ planned: targets }) + "\n", { flag: "wx", mode: 0o600 });
  console.log("Manifiesto:", manifest);
  let removed = 0;
  try {
    validate(root);
    if (locked(root) || busy() || JSON.stringify(plan(root).targets) !== JSON.stringify(targets))
      throw Error("Cambió la actividad o el inventario");
    for (const t of targets) {
      const s = inspect(root, t.file);
      if (locked(root) || !s?.isFile() || s.nlink !== 1 || s.ino !== t.ino ||
          s.mtimeMs !== t.modified || s.size !== t.bytes) throw Error("Cambió el destino");
      fs.unlinkSync(path.join(root, t.file));
      removed += t.bytes;
      fs.appendFileSync(manifest, JSON.stringify({ removed: t.file, bytes: t.bytes }) + "\n");
    }
  } finally {
    console.log("Bytes lógicos retirados:", removed);
  }
  return removed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === here) {
  const args = process.argv.slice(2);
  if (process.cwd() !== project || args.length !== 1 || !["--check", "--apply"].includes(args[0]))
    throw Error("Ejecuta clean:check o clean:safe desde la raíz, sin rutas");
  clean(project, args[0] === "--apply");
}
