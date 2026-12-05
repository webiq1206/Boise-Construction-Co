"use client";

import React from "react";
import { PortalShell } from "@/components/portal/PortalShell";

/**
 * Notice only (Jared, QA t2153u section 7).
 * Retired on 29 November 2026 (owner: "Absolutely nothing can use the old
 * original estimators"). Takeoff now lives in P5 admin. This page runs no
 * tool and holds no data.
 */
export function TakeoffMovedNotice() {
  return (
    <div className="max-w-xl space-y-3">
      <h1 className="text-xl">Takeoff has moved</h1>
      <p className="text-sm text-muted-foreground">
        Takeoff has moved to p5homeco.com/admin. This page no longer runs a takeoff.
      </p>
      <a
        className="inline-flex min-h-11 items-center rounded-md border px-4 text-sm"
        href="https://p5homeco.com/admin"
        target="_blank"
        rel="noreferrer"
      >
        Open P5 admin
      </a>
    </div>
  );
}

export default function RetiredTakeoffPage() {
  return (
    <PortalShell variant="admin" title="Takeoff">
      <TakeoffMovedNotice />
    </PortalShell>
  );
}
