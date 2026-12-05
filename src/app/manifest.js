export default function manifest() {
  return {
    name: "Vendor Pay",
    short_name: "Vendor Pay",
    description: "Simple, secure mobile money payments for vendors.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f6f8f7",
    theme_color: "#0a6b3d",
    icons: [
      {
        src: "/vendor-pay-icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/vendor-pay-icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
