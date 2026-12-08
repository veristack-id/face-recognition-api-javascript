// Selfie check: the usual onboarding pair.
//   1. /face/liveness  the selfie shows a live person
//   2. /face/compare   the selfie matches a reference photo (e.g. the photo on an ID)
// Liveness runs first, so you don't pay for a comparison when the selfie is a spoof.
// To read the ID and run both checks in one call, see POST /verify in the
// id-document-verification examples.
//
// Usage: node examples/selfie-check.js [selfie.jpg] [reference.jpg]
import { client, imageArg, run } from "../src/env.js";
import { captureIssues } from "../src/veristack.js";

run(async () => {
  const vs = client();
  const selfie = imageArg(process.argv[2], "person-a-2.jpg");
  const reference = imageArg(process.argv[3], "person-a-1.jpg");

  const live = await vs.checkLiveness(selfie);
  const retake = captureIssues(live.capture_checks);
  console.log(`Liveness: ${live.decision}${typeof live.score === "number" ? ` (score ${live.score.toFixed(3)})` : ""}`);
  if (live.decision === "no_face") return decide("RETAKE", "No face in the selfie.");
  if (live.decision !== "live") {
    return retake.length
      ? decide("RETAKE", `Poor capture: ${retake.join(", ")}.`)
      : decide("REJECT", "The selfie did not pass liveness.");
  }

  const cmp = await vs.compareFaces(reference, selfie);
  console.log(`Match:    ${cmp.decision}${typeof cmp.similarity === "number" ? ` (similarity ${cmp.similarity.toFixed(4)})` : ""}`);
  if (cmp.decision === "no_face") return decide("REVIEW", `No face found in ${cmp.missing?.join(" and ") || "one of the images"}.`);
  if (cmp.decision !== "match") return decide("REJECT", "The selfie does not match the reference.");
  decide("APPROVE", "A live selfie that matches the reference.");
});

function decide(decision, why) {
  console.log(`\nDecision: ${decision}. ${why}`);
}
