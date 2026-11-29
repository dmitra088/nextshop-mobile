import { config, type AppConfig } from "@/data/config";

import { mockAuth } from "./mock";
import { createRemoteAuth } from "./remote";
import type { AuthSource } from "./source";

export const authSourceFor = (from: AppConfig): AuthSource =>
  from.dataSource === "remote" ? createRemoteAuth(from) : mockAuth;

export const authApi: AuthSource = authSourceFor(config);
