import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { normalizeContact } from "@/lib/contact";
import { createResetRequest, getVendor } from "@/lib/store";
import { validSlug } from "@/lib/vendorAuth";

const response = {
  ok: true,
  message:
    "If those details match, our team has been notified. We will contact you on your recovery number or email.",
};

export const POST = safe(async (request) => {
  try {
    const body = await request.json().catch(() => null);
    const slug = String(body?.slug || "").trim().toLowerCase();
    const contact = normalizeContact(body?.contact);

    if (validSlug(slug) && contact) {
      const vendor = await getVendor(slug);
      if (
        vendor?.recoveryContact &&
        contact.type === vendor.recoveryType &&
        contact.value === vendor.recoveryContact
      ) {
        await createResetRequest(vendor.slug);
      }
    }
  } catch (error) {
    console.error(error);
  }

  return NextResponse.json(response);
});
