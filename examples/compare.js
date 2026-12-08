// 1:1 face matching: are the faces in two images the same person?
// Usage: node examples/compare.js [reference.jpg] [candidate.jpg] [--threshold 0.67]
import { parseArgs } from "node:util";
import { client, imageArg, run, show } from "../src/env.js";

const { values, positionals } = parseArgs({ options: { threshold: { type: "string" } }, allowPositionals: true });

run(async () => {
  const vs = client();
  const a = imageArg(positionals[0], "person-a-1.jpg");
  const b = imageArg(positionals[1], "person-a-2.jpg");

  const res = await vs.compareFaces(a, b, { threshold: values.threshold });
  show("POST /face/compare", res);

  console.log(`\nFaces found: ${res.faces_in_image1} in image 1, ${res.faces_in_image2} in image 2`);
  if (res.decision === "no_face") {
    return console.log(`No face in ${res.missing?.join(" and ") || "one of the images"}. Ask for a clearer photo.`);
  }
  const verdict = res.decision === "match" ? "SAME PERSON" : "DIFFERENT PEOPLE";
  console.log(`${verdict}: similarity ${res.similarity.toFixed(4)} (threshold ${res.policy.threshold}, ${res.policy.source})`);
  for (const w of res.warnings) console.log(`  ! ${w}`);
});
