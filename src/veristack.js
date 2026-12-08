/**
 * Veristack face APIs.
 *
 *   POST /face/compare    1:1 similarity between every face in two images
 *   POST /face/templates  reusable face template for every face in an image
 *   POST /face/match      compare one template with many (1:N search)
 *   POST /liveness/check  live person vs. photo / screen / mask
 */
import { VeristackCore } from "./core.js";

export { VeristackError } from "./core.js";

/** Starting thresholds from the Veristack docs. Tune them for your risk level. */
export const THRESHOLDS = { similarity: 0.67, liveness: 0.7 };

export class Veristack extends VeristackCore {
  /**
   * Compare every face in image1 with every face in image2.
   * -> { resultCode, faces1[], faces2[], results: [{ face1, face2, similarity }] }
   */
  compareFaces(image1, image2) {
    return this.multipart("/face/compare", [
      ["file1", image1],
      ["file2", image2],
    ]);
  }

  /** Same as compareFaces, with base64 strings sent as JSON. */
  compareFacesBase64(base64_1, base64_2) {
    return this.request("POST", "/face/compare", { json: { base64_1, base64_2 } });
  }

  /** -> { resultCode, faces: [{ x1, y1, x2, y2, yaw, ..., template }] } */
  faceTemplates(image) {
    return this.multipart("/face/templates", [["file", image]]);
  }

  /** -> { resultCode, similarities: number[] } in gallery order. */
  matchFaces(probe, gallery) {
    return this.request("POST", "/face/match", { json: { probe, gallery } });
  }

  /** -> { face_state: {...}, faces: [{ liveness, x1, y1, ... }] } */
  checkLiveness(image) {
    return this.multipart("/liveness/check", [["file", image]]);
  }

  /** Same as checkLiveness, with a base64 string. */
  checkLivenessBase64(base64) {
    return this.request("POST", "/liveness/check", { json: { base64 } });
  }
}

/**
 * Turn a face's pose and quality values into readable capture problems, so you
 * can ask for a retake before trusting a score. Limits are demo defaults.
 */
export function faceIssues(f) {
  const issues = [];
  if (Math.abs(f.yaw) > 30 || Math.abs(f.pitch) > 25) issues.push("head turned");
  if (f.face_quality !== undefined && f.face_quality < 0.5) issues.push("low quality");
  if (f.face_luminance !== undefined && (f.face_luminance < 50 || f.face_luminance > 220)) issues.push("bad lighting");
  if (f.face_occlusion > 0.5) issues.push("face covered");
  if (f.left_eye_closed > 0.5 && f.right_eye_closed > 0.5) issues.push("eyes closed");
  if (f.eye_dist !== undefined && f.eye_dist < 30) issues.push("face too small");
  return issues;
}
