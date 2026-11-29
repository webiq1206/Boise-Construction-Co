"use client";

/**
 * Admin pricing notice.
 *
 * This page edited the unit costs of this site's own planning engine. That
 * engine is retired (owner, 29 November 2026): every price comes from the P5
 * cost book, which is published and worked on p5homeco.com.
 */

import { PortalShell } from "@/components/portal/PortalShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminPricingPage() {
  return (
    <PortalShell variant="admin" title="Pricing">
      <Card>
        <CardHeader>
          <CardTitle>Pricing has moved</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p>
            This site no longer prices anything of its own. Estimates, scopes and the cost book are on P5 Home Co.
          </p>
          <p>
            <a className="underline" href="https://p5homeco.com/scopes" data-testid="link-p5-scopes">
              Open scopes on p5homeco.com
            </a>
          </p>
        </CardContent>
      </Card>
    </PortalShell>
  );
}
