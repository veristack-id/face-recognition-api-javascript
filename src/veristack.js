/**
 * Veristack face APIs.
 *
 *   POST /face/compare      are the faces in two images the same person? (1:1)
 *   POST /face/liveness     live person vs. printed photo, screen or mask
 *   POST /face/age          is the person clearly over a minimum age?
 *   /collections/...        enroll faces, then search them (1:N) or verify one person
 *
 * Every result carries a `decision`, the `policy` that was applied (threshold and
 * where it came from) and `warnings`. Thresholds are optional: leave them out to use
 * the API defaults (0.67 for matching, 0.7 for liveness), or send your own once you
 * have test data.
 */
import { VeristackCore, toBlob } from "./core.js";

export { VeristackError } from "./core.js";

const seg = (s) => encodeURIComponent(s);

export class Veristack extends VeristackCore {
  /* ------------------------------------------------------------ 1:1 match -- */

  /**
   * Compare the faces in two images.
   * -> { decision: "match" | "no_match" | "no_face", similarity, policy,
   *      faces_in_image1, faces_in_image2, face1: { box }, face2: { box }, missing, warnings }
   */
  compareFaces(image1, image2, { threshold } = {}) {
    return this.multipart("/face/compare", [["image1", image1], ["image2", image2]], { threshold });
  }

  /** Same as compareFaces, with base64 strings (plain or data URLs) sent as JSON. */
  compareFacesBase64(base64_1, base64_2, { threshold } = {}) {
    return this.request("POST", "/face/compare", {
      json: { image1: { image_base64: base64_1 }, image2: { image_base64: base64_2 }, threshold },
    });
  }

  /* -------------------------------------------------------------- liveness -- */

  /**
   * Selfie liveness.
   * -> { decision: "live" | "spoof" | "no_face", score, policy, faces_detected,
   *      capture_checks: { frontal, occluded, eyes_closed, ... } | null, warnings }
   */
  checkLiveness(image, { threshold } = {}) {
    return this.multipart("/face/liveness", [["image", image]], { threshold });
  }

  /** Same as checkLiveness, with a base64 string sent as JSON. */
  checkLivenessBase64(base64, { threshold } = {}) {
    return this.request("POST", "/face/liveness", { json: { image: { image_base64: base64 }, threshold } });
  }

  /* ------------------------------------------------------------------- age -- */

  /**
   * Age screening against a minimum age (default 18).
   * -> { decision: "pass" | "id_check", minimum_age, estimated_age, confidence, faces_detected, warnings }
   * The age is estimated from the face: treat it as a screening step, never as proof of age.
   */
  estimateAge(image, { minimumAge, threshold } = {}) {
    return this.multipart("/face/age", [["image", image]], { minimum_age: minimumAge, threshold });
  }

  /* ------------------------------------------------- collections (1:N) -- */
  // A collection stores face templates, never images, and is private to your account.
  // Names are 1 to 48 letters, digits, hyphens or underscores.

  listCollections() {
    return this.request("GET", "/collections");
  }

  /** Create a collection. Throws VeristackError with code "conflict" (409) if it exists. */
  createCollection(name) {
    return this.request("POST", "/collections", { json: { name } });
  }

  /** Create the collection unless it already exists. Returns true if it was created. */
  async ensureCollection(name) {
    try {
      await this.createCollection(name);
      return true;
    } catch (err) {
      if (err.status === 409) return false;
      throw err;
    }
  }

  getCollection(name) {
    return this.request("GET", `/collections/${seg(name)}`);
  }

  /** Delete a collection and every template in it. */
  deleteCollection(name) {
    return this.request("DELETE", `/collections/${seg(name)}`);
  }

  /**
   * Enroll one face under a subject id. The image must show exactly one face.
   * Enrolling the same subject again adds another template, unless `replace` is true.
   * -> { collection, subject_id, template_id, templates_for_subject, warnings }
   */
  enrollFace(collection, subjectId, image, { replace } = {}) {
    return this.multipart(`/collections/${seg(collection)}/subjects`, [["image", image]], {
      subject_id: subjectId,
      replace,
    });
  }

  listSubjects(collection, { limit, offset } = {}) {
    return this.request("GET", `/collections/${seg(collection)}/subjects`, { query: { limit, offset } });
  }

  deleteSubject(collection, subjectId) {
    return this.request("DELETE", `/collections/${seg(collection)}/subjects/${seg(subjectId)}`);
  }

  /**
   * Search a collection with the largest face in the image (1:N).
   * -> { decision, candidates: [{ subject_id, similarity, match }], policy,
   *      faces_in_probe, searched_templates, warnings }
   */
  searchFaces(collection, image, { topK, threshold } = {}) {
    return this.multipart(`/collections/${seg(collection)}/search`, [["image", image]], { top_k: topK, threshold });
  }

  /**
   * Face login: compare the image with one enrolled subject (1:1).
   * -> { decision, similarity, subject_id, collection, policy, faces_in_probe, warnings }
   */
  verifyFace(collection, subjectId, image, { threshold } = {}) {
    return this.multipart(
      `/collections/${seg(collection)}/subjects/${seg(subjectId)}/verify`,
      [["image", image]],
      { threshold },
    );
  }
}

/**
 * Turn a liveness result's capture_checks into readable retake reasons, so you can
 * ask for a better selfie instead of rejecting someone. Returns [] when the capture
 * looks fine or the API did not report capture checks.
 */
export function captureIssues(checks) {
  if (!checks) return [];
  const issues = [];
  if (checks.frontal === false) issues.push("look straight at the camera");
  if (checks.occluded) issues.push("face partly covered");
  if (checks.eyes_closed) issues.push("eyes closed");
  if (checks.mouth_open) issues.push("mouth open");
  if (checks.small_face) issues.push("move closer");
  if (checks.quality === "Low") issues.push("low image quality");
  if (checks.luminance && checks.luminance !== "Normal") issues.push(`${String(checks.luminance).toLowerCase()} lighting`);
  return issues;
}

/** Read a file into a base64 string, e.g. for compareFacesBase64(). */
export async function fileToBase64(input) {
  const { blob } = await toBlob(input);
  return Buffer.from(await blob.arrayBuffer()).toString("base64");
}
