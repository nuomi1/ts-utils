import { createHash } from "node:crypto";

/** Compute the SHA-256 hash of a string and return it as lowercase hex. */
export function sha256(input: string): string {
  const digest = createHash("sha256").update(input, "utf8").digest("hex");

  return digest;
}
