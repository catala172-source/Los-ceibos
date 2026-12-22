import { randomBytes } from "node:crypto";

export function makeBookingCode(prefix = "LC") {
  return `${prefix}-${randomBytes(16).toString("hex").toUpperCase()}`;
}

export function cleanBookingCode(value: unknown) {
  return String(value ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 48);
}
