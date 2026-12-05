export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production") {
    // Load the published release before the first status read. A missing token
    // or a failed fetch must not be the moment a page quotes a compiled price.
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
}
