import crypto from "crypto";
import { ProjectInput } from "../types";

export function hashProject(input: ProjectInput): string {
  const data = JSON.stringify(input);
  return crypto.createHash("sha256").update(data).digest("hex");
}

