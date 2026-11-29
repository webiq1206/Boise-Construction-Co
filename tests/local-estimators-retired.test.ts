/**
 * Local estimators retired (owner, 29 November 2026): "Absolutely nothing can
 * use the old original estimators."
 *
 * The only prices this site can produce come from the instant estimator framed
 * at /instant-estimate (it runs on p5homeco.com) and the shared document
 * estimator in lib/p5, both priced from the released cost book. This site's
 * own planning range, line-item, shop home, millwork and RE-10 engines stay in
 * the repository for their verification scripts and are reachable from nothing
 * the site serves.
 *
 * The test walks every import from every file the site can serve (app,
 * components, server, lib, hooks), through shared/ as well, and fails on any
 * path that ends in an engine or in a retired caller, naming the chain.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

/** This site's own pricing engines. Kept, verified by their scripts, served by nothing. */
const ENGINES = [
  "shared/estimateEngine.ts",
  "shared/estimatePayload.ts",
  "shared/costCatalog.ts",
  "shared/p5PlanningSellRates.ts",
  "shared/costs/",
  "shared/plans/millwork/pricing.ts",
  "shared/plans/applyToEstimate.ts",
  "shared/plans/estimateAudit.ts",
  "shared/re10/extraction.ts",
  "shared/re10/mergeChunks.ts",
];

/** Callers that showed or sent a locally computed price. Kept unmounted; nothing live may import one. */
const RETIRED = [
  "components/PlanningRangeExplorer.tsx",
  "components/estimate/EstimateResultPanel.tsx",
  "components/estimate/StickyEstimateBar.tsx",
  "server/services/retired/",
];

const SERVED = ["app", "components", "server", "lib", "hooks"];
const EXTENSIONS = [".ts", ".tsx", ".mts", ".js", ".mjs", ".jsx"];

const matches = (file: string, list: readonly string[]) => list.some((entry) => (entry.endsWith("/") ? file.startsWith(entry) : file === entry));
const isEngine = (file: string) => matches(file, ENGINES);
const isRetired = (file: string) => matches(file, RETIRED);

function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(path.join(ROOT, dir))) return out;
  for (const name of readdirSync(path.join(ROOT, dir))) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const rel = `${dir}/${name}`;
    if (statSync(path.join(ROOT, rel)).isDirectory()) walk(rel, out);
    else if (EXTENSIONS.includes(path.extname(name)) && !/\.(test|spec)\./.test(name)) out.push(rel);
  }
  return out;
}

function resolve(from: string, specifier: string): string | null {
  let base: string;
  if (specifier.startsWith("@/")) base = specifier.slice(2);
  else if (specifier.startsWith("@shared/")) base = `shared/${specifier.slice(8)}`;
  else if (specifier.startsWith(".")) base = path.posix.normalize(path.posix.join(path.posix.dirname(from), specifier));
  else return null;
  const candidates = [base, ...EXTENSIONS.map((ext) => base + ext), ...EXTENSIONS.map((ext) => `${base}/index${ext}`)];
  for (const candidate of candidates) {
    const full = path.join(ROOT, candidate);
    if (existsSync(full) && statSync(full).isFile()) return candidate;
  }
  return null;
}

const IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)(["'])([^"']+)\1/g;

function importsOf(file: string): string[] {
  const source = readFileSync(path.join(ROOT, file), "utf8");
  const found = new Set<string>();
  for (const match of source.matchAll(IMPORT)) {
    const target = resolve(file, match[2]);
    if (target) found.add(target);
  }
  return [...found];
}

test("nothing the site serves reaches one of its own retired pricing engines", () => {
  const roots = SERVED.flatMap((dir) => walk(dir)).filter((file) => !isRetired(file));
  assert.ok(roots.length > 200, "the walk found the site's source files");
  const cache = new Map<string, string[]>();
  const edges = (file: string) => cache.get(file) ?? (cache.set(file, importsOf(file)), cache.get(file)!);
  const cameFrom = new Map<string, string | null>(roots.map((file) => [file, null]));
  const queue = [...roots];
  const problems: string[] = [];
  while (queue.length) {
    const file = queue.shift()!;
    for (const next of edges(file)) {
      if (isEngine(next) || isRetired(next)) {
        const chain = [next, file];
        for (let at = cameFrom.get(file) ?? null; at; at = cameFrom.get(at) ?? null) chain.push(at);
        problems.push(chain.reverse().join(" -> "));
        continue;
      }
      if (!cameFrom.has(next)) {
        cameFrom.set(next, file);
        queue.push(next);
      }
    }
  }
  assert.deepEqual(problems, [], `a served file imports a retired estimator:\n${problems.join("\n")}`);
});

test("every engine and retired caller named above still exists, so the list cannot rot", () => {
  for (const entry of [...ENGINES, ...RETIRED]) assert.ok(existsSync(path.join(ROOT, entry)), `${entry} is missing: remove it from the list`);
});

test("the request route takes no price, and the routes that priced locally answer 410", async () => {
  const consultation = readFileSync(path.join(ROOT, "app/api/consultation/route.ts"), "utf8");
  assert.doesNotMatch(consultation, /data\.estimate|verifyEstimate|team_internal_notes|teamInternalNotes|buildConsultationEstimate/);
  const { consultationBodySchema } = await import("../server/services/consultationRequest.ts");
  const parsed = consultationBodySchema.parse({
    name: "Ada Example", email: "ada@example.invalid", formStartedAt: Date.now() - 60_000,
    estimate: { project: "custom-home", finish: "mid-range", sqft: 2400, priceLow: 1, priceHigh: 2, roi: 0 },
  });
  assert.equal("estimate" in parsed, false, "a planning range an old page still posts is dropped unread");

  const routes = [
    "app/api/admin/pricing/route.ts", "app/api/admin/estimate-accuracy/route.ts", "app/api/pricing/unit-costs/route.ts",
    "app/api/plans/job/[id]/route.ts", "app/api/plans/job/[id]/answer/route.ts", "app/api/plans/job/[id]/chunk/route.ts",
    "app/api/plans/job/[id]/finalize/route.ts", "app/api/plans/upload/init/route.ts", "app/api/plans/upload/page/route.ts",
    "app/api/plans/upload/complete/route.ts",
  ];
  for (const file of routes) {
    const module = (await import(path.join(ROOT, file))) as Record<string, (request: Request) => Promise<Response> | Response>;
    const handlers = ["GET", "POST", "PATCH", "PUT", "DELETE"].filter((name) => typeof module[name] === "function");
    assert.ok(handlers.length > 0, `${file} exports a handler`);
    for (const name of handlers) {
      const response = await module[name](new Request("https://example.invalid", { method: name, ...(name === "GET" ? {} : { body: "{}" }) }));
      assert.equal(response.status, 410, `${file} ${name}`);
      const body = (await response.json()) as Record<string, unknown>;
      assert.equal(body.message, "This calculator has moved to the instant estimate.");
      assert.equal(body.nextStep, "/instant-estimate");
      for (const field of ["price", "priceLow", "priceHigh", "range", "estimate", "low", "high", "total"]) assert.equal(body[field], undefined, `${file} ${name} ${field}`);
    }
  }
});

test("the bridge to P5 carries no price from this site", async () => {
  const { buildP5IntakePayload } = await import("../server/services/p5IntakeBridge.ts");
  const body = buildP5IntakePayload({
    name: "Ada Example", email: "ada@example.invalid", phone: "2085550100", projectType: "custom-home", inquiryKey: "inq_0123456789abcdef0123",
    submissionKind: "initial", teamNotes: ["Lead dashboard: https://example.invalid"],
    // An old caller's extra fields must not travel.
    ...({ teamInternalNotes: ["Total internal cost: $1"], estimate: { kind: "planning-range", low: 1, high: 2 } } as object),
  } as never);
  assert.equal(body.team_internal_notes, undefined);
  assert.equal(body.estimate, undefined);
  assert.equal(body.team_alert, "confirm");
});
