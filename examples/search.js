// 1:N face search: who in the collection is this? Uses the largest face in the photo.
// Usage: node examples/search.js [probe.jpg] [--collection examples] [--top 5] [--threshold 0.67]
// Run examples/enroll.js first.
import { basename } from "node:path";
import { parseArgs } from "node:util";
import { client, imageArg, run, show } from "../src/env.js";

const { values, positionals } = parseArgs({
  options: {
    collection: { type: "string", default: "examples" },
    top: { type: "string", default: "5" },
    threshold: { type: "string" },
    json: { type: "boolean" },
  },
  allowPositionals: true,
});

run(async () => {
  const vs = client();
  const probe = imageArg(positionals[0], "person-a-2.jpg");

  const res = await vs.searchFaces(values.collection, probe, { topK: values.top, threshold: values.threshold });
  if (values.json) show(`POST /collections/${values.collection}/search`, res);

  if (res.decision === "no_face") return console.log(`No face found in ${basename(probe)}.`);
  console.log(`\n${basename(probe)} against ${res.searched_templates} template(s) in "${values.collection}" (threshold ${res.policy.threshold}):`);
  if (!res.candidates.length) console.log("  no candidates");
  for (const c of res.candidates) {
    console.log(`  ${c.match ? "MATCH" : "     "}  ${c.similarity.toFixed(4)}  ${c.subject_id}`);
  }
  console.log(`\nDecision: ${res.decision}`);
});
