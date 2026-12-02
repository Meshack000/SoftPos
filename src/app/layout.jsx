import "./globals.css";
import { Plus_Jakarta_Sans } from "next/font/google";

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
    icon: "/vendor-pay-mark.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={font.variable}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
