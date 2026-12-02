import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { normalizeContact } from "@/lib/contact";
import { createResetRequest, getVendorByLogin } from "@/lib/store";

const response = {
  ok: true,
  message:
    "If those details match, our team has been notified. We will contact you on your recovery email or phone.",
};

export const POST = safe(async (request) => {
  try {
    const body = await request.json().catch(() => null);
    const identifier = String(body?.identifier ?? body?.username ?? "").trim().toLowerCase();
    const contact = normalizeContact(body?.contact);

    if (identifier && contact) {
      const vendor = await getVendorByLogin(identifier);
      const matches =
        vendor &&
        ((contact.type === "email" && vendor.recoveryEmail === contact.value) ||
          (contact.type === "phone" && vendor.recoveryPhone === contact.value));
      if (matches) await createResetRequest(vendor.slug);
    }
  } catch (error) {
    console.error(error);
  }

  return NextResponse.json(response);
});
