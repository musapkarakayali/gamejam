import { sha256 } from "@noble/hashes/sha2.js";
import { Buffer } from "buffer";
export function randomBytes(n) {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(n)));
}
export function randomInt(n) {
  return Math.floor(Math.random() * n);
}
export function createHash(name) {
  if (name !== "sha256") throw Error("Unsupported hash");
  return {
    update(value) {
      const hash = Buffer.from(sha256(new TextEncoder().encode(value)));
      return { digest: (encoding) => hash.toString(encoding) };
    },
  };
}
