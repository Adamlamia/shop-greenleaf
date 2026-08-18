// CORE — do not edit in forks.
// Page-level layout skeletons for the four M4 page types. Presentational
// only — existing routes in src/app/ are rewired to these in R3.
export { HomeTemplate, type HomeTemplateProps } from "./HomeTemplate";
export { CatalogListingTemplate, type CatalogListingTemplateProps } from "./CatalogListingTemplate";
export { ProductDetailTemplate, type ProductDetailTemplateProps } from "./ProductDetailTemplate";
export {
  ContentPageTemplate,
  type ContentPageTemplateProps,
  type ContentSection,
} from "./ContentPageTemplate";
