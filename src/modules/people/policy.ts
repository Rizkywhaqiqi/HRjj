import { createHash, randomBytes } from "node:crypto";
export const token = () => randomBytes(32).toString("hex");
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export const validToken = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
export const enabled = () => process.env.PEOPLE_ENABLED === "true";
export const validPassword = (value: unknown): value is string => typeof value === "string" && value.length >= 12 && Buffer.byteLength(value) <= 72;
