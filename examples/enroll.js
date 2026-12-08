// Enroll faces into a collection for 1:N search and face login.
// The collection stores face templates, never the images, and is private to your account.
//
// Usage: node examples/enroll.js [image ...] [--collection examples] [--subject user-1042] [--replace]
//   With no images, enrolls person-a-1.jpg, person-b.jpg and person-c.jpg as
//   person-a, person-b and person-c (person-a-2.jpg is kept back as a search probe).
//   Without --subject, the subject id comes from the file name.
// Cost: one enrollment per image.
import { basename } from "node:path";
import { parseArgs } from "node:util";
import { client, imageArg, run } from "../src/env.js";

const { values, positionals } = parseArgs({
  options: {
    collection: { type: "string", default: "examples" },
    subject: { type: "string" },
    replace: { type: "boolean", default: false },
  },
  allowPositionals: true,
});

/** person-a-1.jpg -> person-a. Use your own user ids, never names or emails. */
const subjectFromFile = (file) => basename(file).replace(/\.\w+$/, "").replace(/-\d+$/, "");

run(async () => {
  const vs = client();
  const files = (positionals.length ? positionals : ["person-a-1.jpg", "person-b.jpg", "person-c.jpg"]).map((p) => imageArg(p));
  const name = values.collection;

  if (await vs.ensureCollection(name)) console.log(`Created collection "${name}"`);

  for (const file of files) {
    const subject = values.subject ?? subjectFromFile(file);
    try {
      const res = await vs.enrollFace(name, subject, file, { replace: values.replace });
      console.log(`OK    ${basename(file).padEnd(22)} -> ${res.subject_id} (${res.templates_for_subject} template(s))`);
    } catch (err) {
      // 422 no_face: enrollment needs exactly one clear face in the image.
      console.log(`FAIL  ${basename(file).padEnd(22)} ${err.code ?? err.status}: ${err.message}`);
    }
  }
  console.log(`\nNext: node examples/search.js person-a-2.jpg --collection ${name}`);
});
