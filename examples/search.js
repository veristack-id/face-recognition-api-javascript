// 1:N face search: find the probe's face in the gallery built by enroll.js.
// Usage: node examples/search.js [probe.jpg] [--top 5]
// Cost: one /face/templates call (probe) + one /face/match call.
import { existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { parseArgs } from "node:util";
import { client, imageArg, run } from "../src/env.js";
import { THRESHOLDS } from "../src/veristack.js";

const GALLERY = "out/gallery.json";
const { values, positionals } = parseArgs({
  options: { top: { type: "string", default: "5" } },
  allowPositionals: true,
});

run(async () => {
  if (!existsSync(GALLERY)) {
    console.error(`No gallery yet. Run: node examples/enroll.js`);
    process.exit(1);
  }
  const gallery = JSON.parse(readFileSync(GALLERY, "utf8"));
  const vs = client();
  const probeFile = imageArg(positionals[0], "person-a-1.jpg");

  const probe = await vs.faceTemplates(probeFile);
  if (!probe.faces?.length) throw new Error(`No face found in ${probeFile}`);
  if (probe.faces.length > 1) console.log(`(${probe.faces.length} faces in probe, using the first)`);

  const { similarities } = await vs.matchFaces(
    probe.faces[0].template,
    gallery.map((g) => g.template),
  );

  const ranked = gallery
    .map((g, i) => ({ ...g, similarity: similarities[i] }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, Number(values.top));

  console.log(`\nTop ${ranked.length} matches for ${basename(probeFile)} (threshold ${THRESHOLDS.similarity}):`);
  for (const r of ranked) {
    const hit = r.similarity >= THRESHOLDS.similarity ? "MATCH" : "     ";
    console.log(`  ${hit}  ${r.similarity.toFixed(4)}  ${r.name.padEnd(28)} ${r.id}`);
  }
});
