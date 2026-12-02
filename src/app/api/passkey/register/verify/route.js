import { NextResponse } from "next/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import { safe } from "@/lib/http";
import { authSession } from "@/lib/vendorAuth";
import { countPasskeys, savePasskey, takeChallenge } from "@/lib/store";
import { getRp, uint8ArrayToBase64url } from "@/lib/passkeys";

export const POST = safe(async (request) => {
  const session = await authSession(request);
  if (!session) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  try {
    if ((await countPasskeys(session.vendor.slug)) > 0) {
      throw new Error("A biometric is already set. Remove it before adding another.");
    }
    const challenge = await takeChallenge(String(body?.challengeId || ""));
    if (!challenge || challenge.slug !== session.vendor.slug || !body?.response) {
      throw new Error("Invalid passkey registration challenge.");
    }
    const rp = getRp(request);
    const verification = await verifyRegistrationResponse({
      response: body.response,
      expectedChallenge: challenge.challenge,
      expectedOrigin: rp.expectedOrigin,
      expectedRPID: rp.rpID,
      requireUserVerification: true,
    });
    if (!verification.verified || !verification.registrationInfo) {
      throw new Error("Passkey registration was not verified.");
    }
    const { credential } = verification.registrationInfo;
    await savePasskey({
      credentialId: credential.id,
      slug: session.vendor.slug,
      publicKey: uint8ArrayToBase64url(credential.publicKey),
      counter: credential.counter,
      transports: credential.transports || body.response.response.transports || [],
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error?.message !== "Invalid passkey registration challenge." &&
        error?.message !== "Passkey registration was not verified.") {
      console.error("Passkey registration verification failed.", error);
    }
    return NextResponse.json(
      { error: "Could not turn on biometrics. Try again." },
      { status: 400 }
    );
  }
});
