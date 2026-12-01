import { createHash, randomBytes } from "node:crypto";

/** Generate an opaque, one-time employee activation token. */
export const token = () => randomBytes(32).toString("hex");

/** Store only a digest of the activation token. */
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");
