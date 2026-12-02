"use client";

import { useEffect } from "react";

export default function VendorPaySplash() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("splash-first")) return;

    // The splash is shown once per app launch by the inline script in the root
    // layout. Remove the marker once the animation has finished so later
    // navigations do not replay it.
    const timer = window.setTimeout(() => root.classList.remove("splash-first"), 2200);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="vendor-pay-splash" role="status" aria-label="Vendor Pay is starting">
      <div className="vendor-pay-splash__aurora" aria-hidden="true" />

      <div className="vendor-pay-splash__content">
        <div className="vendor-pay-splash__mark-wrap">
          <span
            className="vendor-pay-splash__ripple vendor-pay-splash__ripple--one"
            aria-hidden="true"
          />
          <span
            className="vendor-pay-splash__ripple vendor-pay-splash__ripple--two"
            aria-hidden="true"
          />
          <img
            src="/vendor-pay-mark.png"
            alt=""
            width="180"
            height="180"
            className="vendor-pay-splash__mark"
          />
        </div>

        <img
          src="/vendor-pay-logo.png"
          alt="Vendor Pay"
          width="382"
          height="86"
          className="vendor-pay-splash__logo"
        />

        <p className="vendor-pay-splash__tagline">Payments, made simple</p>
      </div>

      <div className="vendor-pay-splash__progress" aria-hidden="true">
        <span className="vendor-pay-splash__progress-bar" />
      </div>
    </div>
  );
}
