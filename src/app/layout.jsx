import "./globals.css";

export const metadata = {
  title: "Vendor Pay",
  applicationName: "Vendor Pay",
  description: "Simple, secure mobile money payments for vendors.",
  icons: {
    icon: "/vendor-pay-mark.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
