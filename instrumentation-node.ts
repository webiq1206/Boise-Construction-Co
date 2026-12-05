/**
 * Node startup for this site. Next loads instrumentation.ts, which calls this
 * register on the Node runtime.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  // Load the published release before the first status read. A missing token
  // or a failed fetch holds pricing and shows Call for pricing.
  await import("./lib/p5/pricingReleaseClient")
    .then((m) => m.warmSitePricing())
    .catch(() =>
      console.error(
        "[pricing-release] startup warm failed; this site will not quote a stale price.",
      ),
    );
  // Ordinary startup must never repair customer data without human review.
  void import("./lib/p5/backgroundJobs")
    .then((m) => m.bootEstimatorWorker())
    .catch(() =>
      console.error(
        "[p5-worker] Startup deferred; estimator requests can resume saved work.",
      ),
    );
}
