// Veristack paths the demo proxy forwards. Anything else gets a 404.
export const ALLOWED = [/^\/face\/(compare|templates|match)$/, /^\/liveness\/check$/];
