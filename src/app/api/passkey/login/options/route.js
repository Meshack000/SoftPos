import { NextResponse } from "next/server";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { safe } from "@/lib/http";
import { saveChallenge } from "@/lib/store";
import { getRp } from "@/lib/passkeys";

export const POST = safe(async (request) => {
  const rp = getRp(request);
  const options = await generateAuthenticationOptions({
    rpID: rp.rpID,
    userVerification: "required",
  });
  const challengeId = await saveChallenge(options.challenge, null);
  return NextResponse.json({ options, challengeId });
});
