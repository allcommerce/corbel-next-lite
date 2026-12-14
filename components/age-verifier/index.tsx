import { AGE_GATE_BOOT_SCRIPT } from "@/lib/age-verifier";
import { getAgeVerifier } from "@/lib/sections/server";

import { AgeGate } from "./age-gate";

export const AGE_VERIFIER_HANDLE = "age-verifier";

/** First in <body>: the boot script runs before the gate paints, so verified visitors never see it. */
export async function AgeVerifier() {
  const settings = await getAgeVerifier({ handle: AGE_VERIFIER_HANDLE });
  if (!settings) return null;
  return (
    <>
      <script
        // oxlint-disable-next-line react/no-danger -- a fixed inline script with no shop or visitor input.
        dangerouslySetInnerHTML={{ __html: AGE_GATE_BOOT_SCRIPT }}
      />
      <AgeGate settings={settings} />
    </>
  );
}
