# Face recognition API examples for Node.js: face matching, 1:N face search and liveness detection

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Node.js 20+](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)
[![API docs](https://img.shields.io/badge/docs-veristack.id-155737)](https://veristack.id/docs?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=badge#face)

Runnable Node.js examples and a browser demo for the [Veristack face recognition API](https://veristack.id/apis/face-matching?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=intro). Compare two faces (1:1 face matching / face verification), find a face in a gallery (1:N face search with reusable face templates), and detect photo, screen and mask spoofs with face liveness detection. No dependencies, Node.js 20+.

**[Get an API key](https://veristack.id/get-api-key?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=quicklinks)** |
**[API reference](https://veristack.id/docs?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=quicklinks#face)** |
**[Try it in the browser](https://veristack.id/playground?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=quicklinks)** |
**[Step-by-step guide](https://veristack.id/guides/selfie-to-id-matching-nodejs?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=quicklinks)**

| Endpoint | What it does | Client method |
|---|---|---|
| `POST /face/compare` | Similarity (0-1) between every face in two images | `compareFaces(a, b)`, `compareFacesBase64(b64a, b64b)` |
| `POST /face/templates` | A reusable template for every face in one image | `faceTemplates(img)` |
| `POST /face/match` | Compares one template with a list of templates | `matchFaces(probe, gallery)` |
| `POST /liveness/check` | Tells a live person from a photo, screen or mask | `checkLiveness(img)`, `checkLivenessBase64(b64)` |

## Setup

```bash
cp .env.example .env     # set VERISTACK_API_KEY
```

## Command-line examples

With no arguments, each script uses the photos in `samples/`.

```bash
npm run compare                               # same person, two photos
npm run compare -- id_portrait.jpg selfie.jpg

npm run enroll                                # templates for the sample photos -> out/gallery.json
npm run enroll -- --name alice alice1.jpg alice2.jpg
npm run search -- probe.jpg                   # rank out/gallery.json against the probe

npm run liveness                              # checks every liveness-*.jpg sample
npm run liveness -- selfie.jpg

npm run selfie-check -- selfie.jpg id_portrait.jpg   # liveness first, then match
```

`enroll` and `search` show what templates are for. You extract a template once and store it.
Later searches only send the new probe image and one `/face/match` call. Nothing is uploaded again.

## Browser demo

```bash
npm run web       # http://localhost:3031
```

- **Compare 1:1:** draws face boxes with scores, has a threshold slider, and lists every face pair and each face's pose and quality.
- **Search 1:N:** takes a probe and a gallery of images, calls `/face/templates` for each image, then makes one `/face/match` call and ranks the results.
- **Liveness:** shows the score, the face box and the capture report (frontal, occluded, small, lighting, quality).

The browser only talks to `web/server.js`, which adds `X-API-Key` and forwards the four face
endpoints. The key never reaches the browser.

## Using the client

```js
import { Veristack, THRESHOLDS, faceIssues } from "./src/veristack.js";

const vs = new Veristack({ apiKey: process.env.VERISTACK_API_KEY });
const { faces1, results } = await vs.compareFaces("id_portrait.jpg", "selfie.jpg");
const same = results.some((r) => r.similarity >= THRESHOLDS.similarity);
const retake = faceIssues(faces1[0]);   // e.g. ["head turned", "bad lighting"]
```

## Notes

- Suggested starting thresholds: similarity **0.67**, liveness **0.7**. The API returns scores, not decisions.
- `face_quality` runs from 0 to 1. `face_luminance` runs from 0 to 255. `face_occlusion`, `*_eye_closed` and `mouth_opened` run from 0 to 1, where higher means more likely.
- When a capture is poor (turned head, covered face, small face), ask for a new photo before you trust the score.
- Errors: `401` means a bad key, `402` means the balance is too low, `502` means the engine is unreachable.

The `person-*.jpg` photos come from Wikimedia Commons under CC BY-SA. See `samples/ATTRIBUTION.txt`.

## Learn more

- [Product page](https://veristack.id/apis/face-matching?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=learn-more)
- [Guide: Selfie-to-ID face matching in Node.js](https://veristack.id/guides/selfie-to-id-matching-nodejs?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=learn-more)
- [Face Liveness API](https://veristack.id/apis/face-liveness?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=learn-more)
- [KYC onboarding use case](https://veristack.id/use-cases/kyc-onboarding?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=learn-more)
- [Age verification use case](https://veristack.id/use-cases/age-verification?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=learn-more)
- [API reference](https://veristack.id/docs?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=learn-more#face)
- [Pricing](https://veristack.id/pricing?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=learn-more)

## Other Veristack examples

- [Face recognition (Python)](https://github.com/veristack-ai/face-recognition-api-python)
- [ID document verification (JavaScript)](https://github.com/veristack-ai/id-document-verification-api-javascript)
- [ID document verification (Python)](https://github.com/veristack-ai/id-document-verification-api-python)
- [Synthetic test documents (JavaScript)](https://github.com/veristack-ai/synthetic-test-documents-api-javascript)
- [Synthetic test documents (Python)](https://github.com/veristack-ai/synthetic-test-documents-api-python)

## About Veristack

[Veristack](https://veristack.id/?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=about) provides developer APIs for face recognition, face liveness,
ID document verification and synthetic test documents, all behind one API key.
Questions or integration help: [veristack.id](https://veristack.id/?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=contact).
