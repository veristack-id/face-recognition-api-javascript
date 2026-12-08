// Selfie check: the usual onboarding pair.
//   1. /liveness/check  the selfie shows a live person
//   2. /face/compare    the selfie matches a reference photo (e.g. an ID portrait)
// Liveness runs first, so you don't pay for a comparison when the selfie is a spoof.
//
// Usage: node examples/selfie-check.js [selfie.jpg] [reference.jpg]
import { client, imageArg, run } from "../src/env.js";
import { THRESHOLDS, faceIssues } from "../src/veristack.js";

run(async () => {
  const vs = client();
  const selfie = imageArg(process.argv[2], "person-a-2.jpg");
  const reference = imageArg(process.argv[3], "person-a-1.jpg");

  const live = await vs.checkLiveness(selfie);
  const face = live.faces?.[0];
  if (!face) return decide("REJECT", "No face in the selfie.");
  const issues = faceIssues(face);
  console.log(`Liveness: ${face.liveness.toFixed(3)}${issues.length ? `  (capture: ${issues.join(", ")})` : ""}`);
  if (face.liveness < THRESHOLDS.liveness) {
    return decide(issues.length ? "RETAKE" : "REJECT", "Selfie did not pass liveness.");
  }

  const cmp = await vs.compareFaces(reference, selfie);
  const best = cmp.results.length ? Math.max(...cmp.results.map((r) => r.similarity)) : null;
  console.log(`Similarity to reference: ${best?.toFixed(4) ?? "no face in reference"}`);
  if (best === null) return decide("REVIEW", "No face found in the reference image.");
  if (best < THRESHOLDS.similarity) return decide("REJECT", "Selfie does not match the reference.");
  decide("APPROVE", "Live selfie that matches the reference.");
});

function decide(decision, why) {
  console.log(`\nDecision: ${decision}. ${why}`);
}
