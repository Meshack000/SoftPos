export function getRp(request) {
  const hostHeader = request.headers.get("host");
  if (!hostHeader) throw new Error("Missing host header.");
  const hostname = new URL(`http://${hostHeader}`).hostname.replace(/^\[|\]$/g, "");
  const originHost = hostHeader.toLowerCase();
  const localHost = hostname === "localhost" || hostname === "127.0.0.1";
  return {
    rpName: "Vendor Pay",
    rpID: hostname,
    expectedOrigin: `${localHost ? "http" : "https"}://${originHost}`,
  };
}

export function base64urlToUint8Array(value) {
  return Uint8Array.from(Buffer.from(String(value || ""), "base64url"));
}

export function uint8ArrayToBase64url(value) {
  return Buffer.from(value).toString("base64url");
}
