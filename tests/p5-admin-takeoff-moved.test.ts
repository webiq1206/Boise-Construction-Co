/**
 * /admin/takeoff is a notice only (Jared, QA t2153u section 7). Takeoff has
 * moved to p5homeco.com/admin. The page shows no tool and no data.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TakeoffMovedNotice } from "../app/admin/takeoff/page.tsx";

const text = (html: string) =>
  html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const HIDDEN = /\b(?:price|prices|cost|costs|rate|rates|margin|markup|profit|contingency|overhead)\b|\$\s?\d|\bnear me\b/i;

test("/admin/takeoff says takeoff has moved to p5homeco.com/admin", () => {
  const html = renderToStaticMarkup(React.createElement(TakeoffMovedNotice));
  assert.match(html, /<h1 class="text-xl">Takeoff has moved<\/h1>/);
  assert.match(text(html), /Takeoff has moved to p5homeco\.com\/admin/);
  assert.match(html, /href="https:\/\/p5homeco\.com\/admin"/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noreferrer"/);
  assert.match(html, />Open P5 admin<\/a>/);
  assert.equal(html.includes(String.fromCharCode(0x2014)), false);
  assert.equal(html.includes(String.fromCharCode(38) + "mdash;"), false);
  assert.equal(HIDDEN.test(text(html)), false, text(html));

  const source = readFileSync(new URL("../app/admin/takeoff/page.tsx", import.meta.url), "utf8");
  assert.match(source, /<PortalShell variant="admin" title="Takeoff">/);
  assert.match(source, /<TakeoffMovedNotice \/>/);
  assert.doesNotMatch(source, /estimateEngine|priceBook|calculateEstimate|activeBook\(|shared\/costs/);
  assert.equal(HIDDEN.test(source), false);
});

test("/admin/takeoff stays noindex", () => {
  const layout = readFileSync(new URL("../app/admin/layout.tsx", import.meta.url), "utf8");
  assert.match(layout, /index:\s*false/);
  assert.match(layout, /follow:\s*false/);
  const config = readFileSync(new URL("../next.config.js", import.meta.url), "utf8");
  assert.match(config, /source:\s*"\/admin\/takeoff"/);
  assert.match(config, /X-Robots-Tag/);
  assert.match(config, /noindex, nofollow/);
});
