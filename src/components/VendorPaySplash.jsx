"use client";

import { useEffect } from "react";

export default function VendorPaySplash() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("splash-first")) return;

    const splash = document.querySelector(".vendor-pay-splash");
    if (!splash) return;

    const finish = (event) => {
      if (event && event.target !== splash) return;
      if (event && event.animationName !== "vendor-pay-splash-out") return;
      root.classList.remove("splash-first");
    };

    splash.addEventListener("animationend", finish);
    const fallback = window.setTimeout(finish, 4000);

    return () => {
      splash.removeEventListener("animationend", finish);
      window.clearTimeout(fallback);
    };
  }, []);

  return (
    <div className="vendor-pay-splash" aria-hidden="true">
      <div className="vendor-pay-splash__aurora" />
      <div className="vendor-pay-splash__content">
        <div className="vendor-pay-splash__mark-wrap">
          <span className="vendor-pay-splash__ripple vendor-pay-splash__ripple--one" />
          <span className="vendor-pay-splash__ripple vendor-pay-splash__ripple--two" />
          <img
            src="/vendor-pay-favicon.png"
            alt=""
            width="180"
            height="180"
            className="vendor-pay-splash__mark"
            fetchPriority="high"
          />
        </div>
        <img
          src="/vendor-pay-logo.png"
          alt=""
          width="382"
          height="86"
          className="vendor-pay-splash__logo"
          fetchPriority="high"
        />
        <p className="vendor-pay-splash__tagline">Payments, made simple</p>
      </div>
      <div className="vendor-pay-splash__progress">
        <span className="vendor-pay-splash__progress-bar" />
      </div>
    </div>
  );
}
