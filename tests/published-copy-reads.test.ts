/**
 * Claims desk, 7 December 2026: a published sentence must read as a sentence.
 * A live release fills the figure. Without one, the words stay grammatical
 * and carry no number and no raw path.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { liveCopy } from "../server/publishedRanges";

const SKIP = new Set([
  "shared/content/p5Figures.ts",
  "shared/content/publishedFigureCases.ts",
]);

function files(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...files(full));
    else if ((name.endsWith(".ts") || name.endsWith(".txt")) && !SKIP.has(full)) out.push(full);
  }
  return out;
}

function visible(html: string): string {
  const withoutComments = html
    .split("\n")
    .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line))
    .join("\n");
  return withoutComments
    .replace(/https?:\/\/\S*instant-estimate\S*/g, " ")
    .replace(/['"`]\/instant-estimate[^'"`]*['"`]/g, " ")
    .replace(/<[^>]+>/g, " ");
}

const BROKEN = [
  /comes to <a/i,
  /range from the instant estimate at/i,
  /at a preliminary <a/i,
  /to <a href="\/instant-estimate"/i,
];

test("published copy does not show a raw path or a broken price sentence", async () => {
  const sources = [...files("shared"), ...files("public").filter((file) => file.endsWith(".txt"))];
  const rendered = await liveCopy(sources.map((file) => readFileSync(file, "utf8")).join("\n"));
  const text = visible(rendered);
  const problems: string[] = [];
  if (/\/instant-estimate/.test(text)) problems.push("raw /instant-estimate");
  for (const pattern of BROKEN) {
    if (pattern.test(rendered)) problems.push(String(pattern));
  }
  assert.deepEqual(problems, [], text.slice(Math.max(0, text.search(/\/instant-estimate|comes to <a|range from the instant estimate at|at a preliminary <a|to <a href/i) - 80), 200));
  assert.equal(rendered.includes("{{p5:"), false);
  assert.equal(rendered.includes("Call for pricing"), false, "the no-number clause stays inside the sentence");
});
