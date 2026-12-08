// Veristack paths the demo proxy forwards. Anything else gets a 404.
const NAME = "[A-Za-z0-9_-]{1,48}";
export const ALLOWED = [
  /^\/face\/(compare|liveness|age)$/,
  new RegExp(`^/collections(/${NAME}(/search|/subjects(/[^/]{1,128}(/verify)?)?)?)?$`),
];
