import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(rootDir, "node_modules/sql.js/dist/sql-wasm.wasm");
const destinationDir = resolve(rootDir, "public");
const destination = resolve(destinationDir, "sql-wasm.wasm");

if (!existsSync(source)) {
  console.warn("[sql.js] WASM file not found. Run `npm install` first.");
  process.exit(0);
}

mkdirSync(destinationDir, { recursive: true });
copyFileSync(source, destination);
console.log("[sql.js] Copied sql-wasm.wasm to public/");
