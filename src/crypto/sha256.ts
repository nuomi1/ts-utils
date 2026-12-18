import { createHash } from "node:crypto";

/** Compute the SHA-256 hash of a string and return it as lowercase hex. */
export function sha256(input: string): string {
  const hash = createHash("sha256");
  hash.update(input, "utf8");
  const digest = hash.digest("hex");

  return digest;
}
