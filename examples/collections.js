// Manage collections: list them, list subjects, remove a subject or delete a collection.
// These calls are free.
//
// Usage: node examples/collections.js                        list your collections
//        node examples/collections.js subjects examples      list the subjects in one
//        node examples/collections.js remove examples person-b
//        node examples/collections.js delete examples        delete it and all its templates
import { client, run, show } from "../src/env.js";

run(async () => {
  const vs = client();
  const [cmd = "list", name, subject] = process.argv.slice(2);
  const need = (v, what) => {
    if (!v) throw new Error(`Missing ${what}. See the usage at the top of this file.`);
    return v;
  };

  if (cmd === "list") return show("GET /collections", await vs.listCollections());
  if (cmd === "subjects") return show(`GET /collections/${name}/subjects`, await vs.listSubjects(need(name, "collection name"), { limit: 100 }));
  if (cmd === "remove") {
    await vs.deleteSubject(need(name, "collection name"), need(subject, "subject id"));
    return console.log(`Removed ${subject} from ${name}.`);
  }
  if (cmd === "delete") {
    await vs.deleteCollection(need(name, "collection name"));
    return console.log(`Deleted collection ${name}.`);
  }
  throw new Error(`Unknown command "${cmd}". Use list, subjects, remove or delete.`);
});
