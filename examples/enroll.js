// Enroll faces for 1:N search: extract a template for each face and store it in
// out/gallery.json. Templates are reusable: search later without re-uploading images.
//
// Usage: node examples/enroll.js [image ...]          (default: all person-*.jpg samples)
//        node examples/enroll.js --name alice a.jpg    (label the entries)
// Cost: one /face/templates call per image.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { parseArgs } from "node:util";
import { SAMPLES_DIR, client, imageArg, run } from "../src/env.js";

const GALLERY = "out/gallery.json";

const { values, positionals } = parseArgs({ options: { name: { type: "string" } }, allowPositionals: true });

run(async () => {
  const vs = client();
  const files = positionals.length
    ? positionals.map((p) => imageArg(p))
    : readdirSync(SAMPLES_DIR).filter((f) => f.startsWith("person-")).map((f) => imageArg(f));

  const gallery = existsSync(GALLERY) ? JSON.parse(readFileSync(GALLERY, "utf8")) : [];

  for (const file of files) {
    const res = await vs.faceTemplates(file);
    const faces = res.faces ?? [];
    faces.forEach((f, i) =>
      gallery.push({
        id: `${basename(file)}#${i}`,
        name: values.name ?? basename(file).replace(/\.\w+$/, ""),
        source: basename(file),
        box: [f.x1, f.y1, f.x2, f.y2],
        template: f.template,
        enrolled_at: new Date().toISOString(),
      }),
    );
    console.log(`${basename(file)}: ${faces.length} face(s) enrolled`);
  }

  mkdirSync("out", { recursive: true });
  writeFileSync(GALLERY, JSON.stringify(gallery, null, 2));
  console.log(`\nGallery now has ${gallery.length} face(s) -> ${GALLERY}`);
  console.log("Next: node examples/search.js <probe.jpg>");
});
