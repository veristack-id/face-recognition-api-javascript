// Face liveness: is this a real, present person, or a photo, screen or mask?
// Usage: node examples/liveness.js [selfie.jpg ...] [--threshold 0.7]
//        (default: every liveness-*.jpg sample)
import { readdirSync } from "node:fs";
import { basename } from "node:path";
import { parseArgs } from "node:util";
import { SAMPLES_DIR, client, imageArg, run, show } from "../src/env.js";
import { captureIssues } from "../src/veristack.js";

const { values, positionals } = parseArgs({ options: { threshold: { type: "string" } }, allowPositionals: true });
const LABEL = { live: "LIVE   ", spoof: "SPOOF  ", no_face: "NO FACE" };

run(async () => {
  const vs = client();
  const files = positionals.length
    ? positionals.map((p) => imageArg(p))
    : readdirSync(SAMPLES_DIR).filter((f) => f.startsWith("liveness-")).map((f) => imageArg(f));

  for (const file of files) {
    const res = await vs.checkLiveness(file, { threshold: values.threshold });
    if (files.length === 1) show("POST /face/liveness", res);

    const score = typeof res.score === "number" ? res.score.toFixed(3) : "  -  ";
    const retake = captureIssues(res.capture_checks);
    console.log(`${LABEL[res.decision] ?? res.decision} ${score}  ${basename(file).padEnd(26)} ${retake.length ? `retake? ${retake.join(", ")}` : ""}`);
  }
});
