/**
 * The chat assistant used to send people to a consultation page that does not
 * exist (Jared, QA t2153u section 7). A price question goes to /instant-estimate.
 * A request to a person goes to /estimate, which is the request-a-quote page.
 * The API under /api stays; that route exists.
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PAGE = "/" + "consultation";
const LINK = new RegExp(`(?:^|[^A-Za-z0-9_./-])${PAGE}(?![A-Za-z0-9_/-])`, "g");
const SCAN_DIRS = ["app", "components", "server", "lib", "shared", "hooks", "scripts", "tests", "e2e"];
const EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "dist", "coverage"]);

function walk(dir: string, out: string[]) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (EXTS.has(path.extname(entry.name))) out.push(full);
  }
}

function pageRouteExists(): boolean {
  if (existsSync(path.join(ROOT, "app/consultation/page.tsx"))) return true;
  if (existsSync(path.join(ROOT, "app/consultation/route.ts"))) return true;
  const config = readFileSync(path.join(ROOT, "next.config.js"), "utf8");
  return new RegExp(`['"]${PAGE}['"]\\s*:`).test(config);
}

test(`no code links to ${PAGE} unless that route exists`, () => {
  const files: string[] = [];
  for (const dir of SCAN_DIRS) {
    const abs = path.join(ROOT, dir);
    if (existsSync(abs) && statSync(abs).isDirectory()) walk(abs, files);
  }
  const hits: string[] = [];
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    LINK.lastIndex = 0;
    if (LINK.test(text)) hits.push(path.relative(ROOT, file));
  }
  if (!pageRouteExists()) {
    assert.deepEqual(hits, [], `These files link to ${PAGE}, and that page does not exist:\n${hits.join("\n")}`);
  }
});

test("assistant price questions use /instant-estimate and quote requests use /estimate", async () => {
  const route = readFileSync(path.join(ROOT, "app/api/assistant/route.ts"), "utf8");
  const tools = readFileSync(path.join(ROOT, "server/services/assistant/tools.ts"), "utf8");
  const widget = readFileSync(path.join(ROOT, "components/assistant/AssistantWidget.tsx"), "utf8");
  for (const source of [route, tools, widget]) {
    LINK.lastIndex = 0;
    assert.equal(LINK.test(source), false);
  }
  assert.match(route, /\/instant-estimate/);
  assert.match(route, /at \/estimate/);
  assert.match(tools, /consultationPage: "\/estimate"/);
  assert.match(tools, /requestPage: "\/estimate"/);
  assert.match(tools, /instantEstimatePage: "\/instant-estimate"/);
  assert.equal(existsSync(path.join(ROOT, "app/estimate/page.tsx")), true);
  assert.equal(existsSync(path.join(ROOT, "app/instant-estimate/page.tsx")), true);

  const { executeAssistantTool } = await import(pathToFileURL(path.join(ROOT, "server/services/assistant/tools.ts")).href);
  const contact = JSON.parse(await executeAssistantTool("get_business_info", { topic: "contact" }, "https://example.invalid"));
  assert.equal(contact.consultationPage, "/estimate");
  assert.equal(contact.requestPage, "/estimate");
  assert.equal(contact.instantEstimatePage, "/instant-estimate");
  const services = JSON.parse(await executeAssistantTool("get_business_info", { topic: "services" }, "https://example.invalid"));
  assert.match(services.note, /\/instant-estimate/);
});
