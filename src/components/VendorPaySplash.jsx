export default function VendorPaySplash() {
  return (
    <div className="vendor-pay-splash" aria-hidden="true">
      <div className="vendor-pay-splash__content">
        <img
          src="/vendor-pay-favicon.png"
          alt=""
          width="180"
          height="180"
          className="vendor-pay-splash__mark"
          fetchPriority="high"
        />
        <img
          src="/vendor-pay-logo.png"
          alt=""
          width="382"
          height="86"
          className="vendor-pay-splash__logo"
          fetchPriority="high"
        />
      </div>
    </div>
  );
}
