"use client";

import { useEffect } from "react";

export default function VendorPaySplash() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("splash-first")) return;

    // The splash is shown once per app launch by the inline script in the root
    // layout. Remove the marker so later navigations do not replay it.
    const timer = window.setTimeout(() => root.classList.remove("splash-first"), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="vendor-pay-splash" role="status" aria-label="Vendor Pay">
      <div className="vendor-pay-splash__content">
        <img
          src="/vendor-pay-mark.png"
          alt=""
          width="180"
          height="180"
          className="vendor-pay-splash__mark"
        />
        <img
          src="/vendor-pay-logo.png"
          alt="Vendor Pay"
          width="382"
          height="86"
          className="vendor-pay-splash__logo"
        />
        <p className="vendor-pay-splash__tagline">Payments, made simple</p>
      </div>
    </div>
  );
}
