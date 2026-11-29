import { config, type AppConfig } from "@/data/config";

import { mockCatalog } from "./mock";
import { createRemoteCatalog } from "./remote";
import type { CatalogSource } from "./source";

export const catalogSourceFor = (from: AppConfig): CatalogSource =>
  from.dataSource === "remote" ? createRemoteCatalog(from) : mockCatalog;

export const catalogApi: CatalogSource = catalogSourceFor(config);
