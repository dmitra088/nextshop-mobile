import { authApi } from "@/data/auth/api";
import { catalogApi } from "@/data/catalog/api";
import { commerceApi } from "@/data/commerce/api";

export const api = { ...catalogApi, ...authApi, ...commerceApi };

export type Api = typeof api;
