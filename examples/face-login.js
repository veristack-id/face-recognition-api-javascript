// Face login: is this the enrolled person? Compares a new photo with one subject (1:1).
// Usage: node examples/face-login.js [subject_id] [photo.jpg] [--collection examples]
// Run examples/enroll.js first.
import { basename } from "node:path";
import { parseArgs } from "node:util";
import { client, imageArg, run } from "../src/env.js";

const { values, positionals } = parseArgs({
  options: { collection: { type: "string", default: "examples" }, threshold: { type: "string" } },
  allowPositionals: true,
});

run(async () => {
  const vs = client();
  const subject = positionals[0] ?? "person-a";
  const photo = imageArg(positionals[1], "person-a-2.jpg");

  const res = await vs.verifyFace(values.collection, subject, photo, { threshold: values.threshold });
  const sim = typeof res.similarity === "number" ? res.similarity.toFixed(4) : "-";
  console.log(`${basename(photo)} vs ${subject}: ${res.decision} (similarity ${sim}, threshold ${res.policy.threshold})`);
  console.log(res.decision === "match" ? "Login allowed." : "Login refused.");
});
