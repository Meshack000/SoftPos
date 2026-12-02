import { NextResponse } from "next/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { safe } from "@/lib/http";
import { authSession } from "@/lib/vendorAuth";
import { countPasskeys, saveChallenge } from "@/lib/store";
import { getRp } from "@/lib/passkeys";

export const POST = safe(async (request) => {
  const session = await authSession(request);
  if (!session) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }
  if ((await countPasskeys(session.vendor.slug)) > 0) {
    return NextResponse.json(
      { error: "A biometric is already set. Remove it before adding another." },
      { status: 409 }
    );
  }
  const rp = getRp(request);
  const options = await generateRegistrationOptions({
    rpName: rp.rpName,
    rpID: rp.rpID,
    userID: new TextEncoder().encode(session.vendor.slug),
    userName: session.vendor.username || session.vendor.slug,
    userDisplayName: session.vendor.name,
    attestationType: "none",
    authenticatorSelection: {
      residentKey: "required",
      userVerification: "required",
    },
  });
  const challengeId = await saveChallenge(options.challenge, session.vendor.slug);
  return NextResponse.json({ options, challengeId });
});
