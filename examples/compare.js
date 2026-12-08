// 1:1 face matching: are the faces in two images the same person?
// Usage: node examples/compare.js [reference.jpg] [candidate.jpg]
import { client, imageArg, run, show } from "../src/env.js";
import { THRESHOLDS, faceIssues } from "../src/veristack.js";

run(async () => {
  const vs = client();
  const a = imageArg(process.argv[2], "person-a-1.jpg");
  const b = imageArg(process.argv[3], "person-a-2.jpg");

  const res = await vs.compareFaces(a, b);
  show("POST /face/compare", res);

  console.log(`\nFaces found: ${res.faces1.length} in image 1, ${res.faces2.length} in image 2`);
  res.faces1.forEach((f, i) => warn(`image 1 face ${i}`, f));
  res.faces2.forEach((f, i) => warn(`image 2 face ${i}`, f));

  if (!res.results.length) return console.log("No face pair to compare.");
  console.log("\nPairs:");
  for (const r of [...res.results].sort((x, y) => y.similarity - x.similarity)) {
    const same = r.similarity >= THRESHOLDS.similarity;
    console.log(`  face1[${r.face1}] <-> face2[${r.face2}]  ${r.similarity.toFixed(4)}  ${same ? "SAME" : "different"}`);
  }
});

function warn(label, f) {
  const issues = faceIssues(f);
  if (issues.length) console.log(`  ! ${label}: ${issues.join(", ")}`);
}
