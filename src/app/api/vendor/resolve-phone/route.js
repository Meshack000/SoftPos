import { NextResponse } from "next/server";
import { authVendor } from "@/lib/vendorAuth";
import { resolveMobileMoneyName } from "@/lib/paystack";
import { NETWORKS, normalizePhone } from "@/lib/phone";
import { safe } from "@/lib/http";

// Names rarely change, so remember successful lookups for a few minutes
// instead of calling Paystack on every keystroke.
const cache = new Map();
const CACHE_MS = 10 * 60 * 1000;

// Looks up the name registered to a customer's mobile money number.
export const GET = safe(async (request) => {
  const vendor = await authVendor(request);
  if (!vendor) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const phone = normalizePhone(searchParams.get("phone"));
  const network = searchParams.get("network") || "";

  if (!phone) {
    return NextResponse.json(
      { error: "Enter a valid Ghana mobile number." },
      { status: 400 }
    );
  }
  if (!NETWORKS[network]) {
    return NextResponse.json({ error: "Choose a network." }, { status: 400 });
  }

  const key = `${network}:${phone}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) {
    return NextResponse.json({ ok: true, name: hit.name });
  }

  const result = await resolveMobileMoneyName({ phone, network });
  const name = result.accountName.trim();

  if (!name) {
    return NextResponse.json({
      ok: false,
      message: result.message || "Name not available.",
    });
  }

  cache.set(key, { name, at: Date.now() });
  return NextResponse.json({ ok: true, name });
});
