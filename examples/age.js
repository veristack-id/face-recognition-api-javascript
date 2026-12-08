// Age screening: is the person in the selfie clearly over a minimum age?
// "pass" means clearly above the minimum; "id_check" means ask for an ID document.
// The age is estimated from the face: a screening step, never proof of age.
//
// Usage: node examples/age.js [selfie.jpg ...] [--minimum-age 18]
import { basename } from "node:path";
import { parseArgs } from "node:util";
import { client, imageArg, run, show } from "../src/env.js";

const { values, positionals } = parseArgs({
  options: { "minimum-age": { type: "string", default: "18" } },
  allowPositionals: true,
});

run(async () => {
  const vs = client();
  const files = positionals.length ? positionals.map((p) => imageArg(p)) : [imageArg(undefined, "person-b.jpg")];
  const minimumAge = Number(values["minimum-age"]);

  for (const file of files) {
    const res = await vs.estimateAge(file, { minimumAge });
    if (files.length === 1) show("POST /face/age", res);
    const age = res.estimated_age ?? "?";
    const verdict = res.decision === "pass" ? `PASS     clearly ${minimumAge}+` : `ID CHECK ask for a document`;
    console.log(`${verdict}  (estimated age ${age})  ${basename(file)}`);
  }
});
