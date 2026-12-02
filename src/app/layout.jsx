import "./globals.css";
import { Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import VendorPaySplash from "@/components/VendorPaySplash";

const font = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-body",
});

export const metadata = {
  title: "Vendor Pay",
  applicationName: "Vendor Pay",
  description: "Simple, secure mobile money payments for vendors.",
  icons: {
    icon: "/vendor-pay-favicon.png",
  },
};

const themeScript = `(function () {
  try {
    var saved = localStorage.getItem("softpos_theme");
    var dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (dark) {
      document.documentElement.classList.add("dark");
      document.documentElement.style.colorScheme = "dark";
    }
  } catch (error) {}
  try {
    var path = window.location.pathname || "";
    var isCustomerPage = path.indexOf("/v/") === 0;
    if (!isCustomerPage && !sessionStorage.getItem("vendorpay_splash_seen")) {
      sessionStorage.setItem("vendorpay_splash_seen", "1");
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduced) {
        document.documentElement.classList.add("splash-first");
        window.setTimeout(function () {
          document.documentElement.classList.remove("splash-first");
        }, 2180);
      }
    }
  } catch (error) {}
})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={font.variable} suppressHydrationWarning>
      <body className="min-h-screen">
        <Script id="theme-init" strategy="beforeInteractive">
          {themeScript}
        </Script>
        <VendorPaySplash />
        <div className="app-content">{children}</div>
      </body>
    </html>
  );
}
