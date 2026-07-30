// CORE — do not edit in forks.
// Public entry point for the config module. Forks and core code import
// from "@/lib/config" only.
export { defineStore } from "./define";
export { storeConfig } from "./loader";
export { themeToCssVariables, themeStyle } from "./theme";
export type { StoreConfig, PaymentConfig, ThemeConfig } from "./schema";
export type { ResolvedStoreConfig, StoreConfigInput, TemplateConfig } from "./template";
