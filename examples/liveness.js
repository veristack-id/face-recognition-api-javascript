// Face liveness: is this a real, present person, or a photo / screen / mask?
// Usage: node examples/liveness.js [selfie.jpg ...]     (default: all liveness-*.jpg samples)
import { readdirSync } from "node:fs";
import { basename } from "node:path";
import { SAMPLES_DIR, client, imageArg, run, show } from "../src/env.js";
import { THRESHOLDS } from "../src/veristack.js";

run(async () => {
  const vs = client();
  const files = process.argv.length > 2
    ? process.argv.slice(2).map((p) => imageArg(p))
    : readdirSync(SAMPLES_DIR).filter((f) => f.startsWith("liveness-")).map((f) => imageArg(f));

  for (const file of files) {
    const res = await vs.checkLiveness(file);
    if (files.length === 1) show("POST /liveness/check", res);

    const s = res.face_state ?? {};
    const face = res.faces?.[0];
    const capture = [
      s.is_not_front && "not frontal",
      s.is_occluded && "occluded",
      s.is_small && "too small",
      s.is_boundary_face && "at image edge",
      s.eye_closed && "eyes closed",
      s.quality === "Low" && "low quality",
      s.luminance && s.luminance !== "Normal" && s.luminance.toLowerCase(),
    ].filter(Boolean);

    const verdict = !face ? "NO FACE " : face.liveness >= THRESHOLDS.liveness ? "LIVE    " : "SPOOF   ";
    const score = face ? face.liveness.toFixed(3) : "  -  ";
    console.log(`${verdict} ${score}  ${basename(file).padEnd(26)} ${capture.length ? `retake? ${capture.join(", ")}` : ""}`);
  }
});
