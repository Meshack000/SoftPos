export default function BrandLogo({ className = "" }) {
  return (
    <img
      src="/vendor-pay-logo.png"
      alt="Vendor Pay"
      width="382"
      height="86"
      className={`block h-auto dark:brightness-0 dark:invert ${className}`}
    />
  );
}
