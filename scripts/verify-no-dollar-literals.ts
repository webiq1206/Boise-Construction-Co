/**
 * Prebuild guard (owner, 4 December 2026, t2199u). A customer-facing file may
 * not carry a dollar figure. City permit schedules are the allowlist. The
 * retired local engines are unmounted and are not scanned here.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const ALLOW_FILES = new Set([
  "shared/content/cityServiceCopy.ts",
  "shared/content/areaCopy.ts",
]);

const ROOTS = ["shared/content", "shared", "app", "components", "public"];
const SKIP_DIR = new Set(["admin", "api", "subcontractor", "portal", "node_modules", ".next"]);
const DOLLAR = /\$\d/;

function strip(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\$\{/g, "");
}

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIR.has(name)) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|txt|md)$/.test(name)) out.push(full.split(path.sep).join("/"));
  }
  return out;
}

const files = new Set<string>();
for (const root of ROOTS) {
  if (root === "shared") {
    for (const name of ["seoContent.ts", "homepageFaqs.ts", "gbpProfile.ts", "resourcePdfContent.ts", "metaDescriptions.ts"]) {
      files.add(`shared/${name}`);
    }
    continue;
  }
  if (root === "public") {
    files.add("public/llms.txt");
    files.add("public/llms-full.txt");
    continue;
  }
  for (const file of walk(root)) {
    if (root === "components" && /\/(P5|ProjectService)/.test(file)) continue;
    if (root === "app" && !file.endsWith("/page.tsx") && !file.endsWith("/layout.tsx")) continue;
    files.add(file);
  }
}

const problems: string[] = [];
for (const file of files) {
  if (ALLOW_FILES.has(file) || file.endsWith("p5PublishedFigures.json")) continue;
  let raw: string;
  try { raw = readFileSync(file, "utf8"); } catch { continue; }
  const text = strip(raw);
  const lines = text.split("\n");
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (line.includes(".replace(") && line.includes("$1")) continue;
    if (DOLLAR.test(line)) problems.push(`${file}:${index + 1}`);
  }
}

if (problems.length) {
  console.error(`Dollar figures in customer-facing copy (${problems.length}):`);
  for (const line of problems) console.error(`  ${line}`);
  process.exit(1);
}
console.log(`no customer-facing dollar literals outside the permit allowlist (${files.size} files scanned)`);
