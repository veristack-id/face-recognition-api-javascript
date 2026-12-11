# Face recognition API for Node.js: face verification, 1:N face search, liveness detection and age check

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Node.js 20+](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)
[![API docs](https://img.shields.io/badge/docs-veristack.id-155737)](https://veristack.id/docs?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=badge#face)

[![Sign in with GitHub to get a free API key](https://img.shields.io/badge/Free%20API%20key-Sign%20in%20with%20GitHub%20%E2%86%92-155737?style=for-the-badge&logo=github&logoColor=white)](https://veristack.id/api/v1/auth/github?source=gh-face-js&next=/account)

**New to Veristack?** [Sign in with GitHub](https://veristack.id/api/v1/auth/github?source=gh-face-js&next=/account) and your API key and free starting balance are ready in your account.

Zero-dependency Node.js 20+ client and runnable ES module examples for the [Veristack face recognition API](https://veristack.id/apis/face-matching?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=intro), built on the global `fetch` and `FormData`. Call `compareFaces()` for 1:1 face matching between two photos, enroll faces into a collection to get 1:N face search and face login, block photo, screen and mask spoofs with `checkLiveness()`, and screen a selfie against a minimum age with `estimateAge()`. A local browser demo is included.

Looking for the Python version? See [face-recognition-api-python](https://github.com/veristack-id/face-recognition-api-python).

**[Get an API key](https://veristack.id/get-api-key?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=quicklinks)** |
**[API reference](https://veristack.id/docs?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=quicklinks#face)** |
**[Try it in the browser](https://veristack.id/playground?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=quicklinks)** |
**[Step-by-step guide](https://veristack.id/guides/selfie-to-id-matching-nodejs?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=quicklinks)**

| Endpoint | What it does | Client method |
|---|---|---|
| `POST /face/compare` | Match or no match for two photos, with the similarity of the best pair of faces | `compareFaces(a, b)`, `compareFacesBase64(b64a, b64b)` |
| `POST /face/liveness` | Tells a live person from a printed photo, screen or mask | `checkLiveness(img)`, `checkLivenessBase64(b64)` |
| `POST /face/age` | Passes a selfie that is clearly over a minimum age, or asks for an ID check | `estimateAge(img, { minimumAge })` |
| `POST /collections` | Creates a collection of face templates (templates only, never images) | `createCollection(name)`, `ensureCollection(name)` |
| `POST /collections/{name}/subjects` | Enrolls one face under your own subject id | `enrollFace(name, subjectId, img)` |
| `POST /collections/{name}/search` | Finds the person in a collection (1:N) | `searchFaces(name, img, { topK })` |
| `POST /collections/{name}/subjects/{id}/verify` | Face login: checks a photo against one enrolled person | `verifyFace(name, subjectId, img)` |

Managing collections is free: `listCollections()`, `getCollection(name)`, `listSubjects(name)`,
`deleteSubject(name, id)` and `deleteCollection(name)`.

## Setup

Get your API key from your [Veristack account](https://veristack.id/api/v1/auth/github?source=gh-face-js&next=/account) (sign in with GitHub), then set it in `.env`.

```bash
cp .env.example .env     # set VERISTACK_API_KEY
```

## Command-line examples

With no arguments, each script uses the photos in `samples/`.

```bash
npm run compare                               # same person, two photos
npm run compare -- id_photo.jpg selfie.jpg --threshold 0.75

npm run liveness                              # checks every liveness-*.jpg sample
npm run liveness -- selfie.jpg

npm run age -- selfie.jpg --minimum-age 21    # pass, or id_check

npm run enroll                                # person-a, person-b, person-c into the "examples" collection
npm run enroll -- --subject user-1042 new-user.jpg
npm run search -- person-a-2.jpg              # who is this? ranked candidates
npm run face-login -- person-a person-a-2.jpg # is this person-a?
npm run collections                           # list collections; also: subjects, remove, delete

npm run selfie-check -- selfie.jpg id_photo.jpg   # liveness first, then match
```

Enroll a face once, then search or verify against it as often as you like without sending the
enrolled photos again. Use your own opaque ids (a user id) as subject ids, never names or emails.
Pass `--collection <name>` to use a collection other than `examples`.

## Browser demo

The demo runs with your own key. If you do not have one yet, you can [get a free API key by signing in with GitHub](https://veristack.id/api/v1/auth/github?source=gh-face-js&next=/account).

```bash
npm run web       # http://localhost:3031
```

- **Compare 1:1:** shows the decision and similarity, draws the matched face boxes, and sends the threshold you pick with the slider.
- **Search 1:N:** enrolls a set of photos into a collection (the file name becomes the subject id), searches it with another photo, lists the subjects and deletes the collection.
- **Liveness:** shows the decision, the score and the capture report (facing the camera, covered face, eyes closed, small face, quality, lighting).
- **Age:** screens a selfie against the minimum age you set.

The browser only talks to `web/server.js`, which adds `X-API-Key` and forwards only the face and
collection endpoints. The key never reaches the browser.

## Using the client

```js
import { Veristack, captureIssues } from "./src/veristack.js";

const vs = new Veristack({ apiKey: process.env.VERISTACK_API_KEY });

const live = await vs.checkLiveness("selfie.jpg");
const retake = captureIssues(live.capture_checks);   // e.g. ["move closer"]

const cmp = await vs.compareFaces("id_photo.jpg", "selfie.jpg");
const passed = live.decision === "live" && cmp.decision === "match";

await vs.ensureCollection("customers");
await vs.enrollFace("customers", "user-1042", "user-1042.jpg");
const { candidates } = await vs.searchFaces("customers", "probe.jpg");  // [{ subject_id, similarity, match }]
```

## Reading the results

- Every result has a `decision`, the `policy` that was applied (`threshold` and its `source`: `vendor_default`, `configured` or `request`) and `warnings`.
- `/face/compare`: `match`, `no_match` or `no_face`. `missing` says which image had no face. `similarity` is the best pair across all faces in the two images.
- `/face/liveness`: `live`, `spoof` or `no_face`. `capture_checks` can be `null`. When it reports a poor capture, ask for a new selfie instead of rejecting the person.
- `/face/age`: `pass` (clearly above the minimum age, with a safety margin) or `id_check` (ask for a document). `estimated_age` is an estimate, never proof of age.
- A photo without a face is not an error for compare, liveness and search: they return `200` with `decision: "no_face"`. Enrolling needs exactly one face; otherwise it fails with `422 no_face`.
- The default thresholds (0.67 for matching, 0.7 for liveness) are not calibrated for your traffic. Pass your own `threshold` once you have test data.
- Errors look like `{"error": {"code", "message"}, "request_id"}`. `401` means a bad key, `402` a balance that is too low, `404` an unknown collection or subject, `409` a collection that already exists, and `503` an engine that can't serve the request right now. Failed requests are not charged. Quote the `request_id` if you contact support.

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

| API | JavaScript | Python | Go | Ruby |
|---|---|---|---|---|
| Face recognition | **this repo** | [Python](https://github.com/veristack-id/face-recognition-api-python) | [Go](https://github.com/veristack-id/face-recognition-api-go) | [Ruby](https://github.com/veristack-id/face-recognition-api-ruby) |
| Face liveness | [JavaScript](https://github.com/veristack-id/face-liveness-api-javascript) | [Python](https://github.com/veristack-id/face-liveness-api-python) | [Go](https://github.com/veristack-id/face-liveness-api-go) | [Ruby](https://github.com/veristack-id/face-liveness-api-ruby) |
| ID document verification | [JavaScript](https://github.com/veristack-id/id-document-verification-api-javascript) | [Python](https://github.com/veristack-id/id-document-verification-api-python) | [Go](https://github.com/veristack-id/id-document-verification-api-go) | [Ruby](https://github.com/veristack-id/id-document-verification-api-ruby) |
| Document liveness | [JavaScript](https://github.com/veristack-id/document-liveness-api-javascript) | [Python](https://github.com/veristack-id/document-liveness-api-python) | [Go](https://github.com/veristack-id/document-liveness-api-go) | [Ruby](https://github.com/veristack-id/document-liveness-api-ruby) |
| Synthetic test documents | [JavaScript](https://github.com/veristack-id/synthetic-test-documents-api-javascript) | [Python](https://github.com/veristack-id/synthetic-test-documents-api-python) | [Go](https://github.com/veristack-id/synthetic-test-documents-api-go) | [Ruby](https://github.com/veristack-id/synthetic-test-documents-api-ruby) |

## About Veristack

[Veristack](https://veristack.id/?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=about) provides developer APIs for face recognition, face liveness,
ID document verification and synthetic test documents, all behind one API key.
Questions or integration help: [veristack.id](https://veristack.id/?utm_source=github&utm_medium=readme&utm_campaign=face-recognition-api-javascript&utm_content=contact).

Ready to build? [Get your free API key with GitHub](https://veristack.id/api/v1/auth/github?source=gh-face-js&next=/account) and run the examples above.
