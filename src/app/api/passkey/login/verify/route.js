import { NextResponse } from "next/server";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import { safe } from "@/lib/http";
import { createSession, getPasskey, getVendor, takeChallenge, updatePasskeyCounter } from "@/lib/store";
import { base64urlToUint8Array, getRp } from "@/lib/passkeys";

const failed = () => NextResponse.json({ error: "Biometric sign-in failed." }, { status: 401 });

export const POST = safe(async (request) => {
  try {
    const body = await request.json().catch(() => null);
    const challenge = await takeChallenge(String(body?.challengeId || ""));
    const response = body?.response;
    if (!challenge || !response?.id) return failed();

    const passkey = await getPasskey(response.id);
    if (!passkey) return failed();
    const rp = getRp(request);
    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge.challenge,
      expectedOrigin: rp.expectedOrigin,
      expectedRPID: rp.rpID,
      requireUserVerification: true,
      credential: {
        id: passkey.credentialId,
        publicKey: base64urlToUint8Array(passkey.publicKey),
        counter: passkey.counter,
        transports: passkey.transports,
      },
    });
    if (!verification.verified) return failed();
    const vendor = await getVendor(passkey.slug);
    if (!vendor) return failed();
    await updatePasskeyCounter(passkey.credentialId, verification.authenticationInfo.newCounter);
    const token = await createSession(vendor.slug);
    return NextResponse.json({
      ok: true,
      slug: vendor.slug,
      name: vendor.name,
      username: vendor.username,
      plan: vendor.plan,
      token,
      role: "staff",
    });
  } catch (error) {
    console.error("Biometric sign-in failed.", error);
    return failed();
  }
});
