// CORE — do not edit in forks.
// Locale/currency-aware formatting driven entirely by identity config.
import { storeConfig } from "@/lib/config";

/** Formats a minor-unit amount (e.g. sen) as a localized currency string.
 *  The minor-unit factor is derived from Intl itself (2 for MYR, 0 for JPY,
 *  …) instead of assuming ÷100, so currency stays a pure config decision. */
export function formatPrice(amountMinor: number): string {
  const { locale, currency } = storeConfig.identity;
  const formatter = new Intl.NumberFormat(locale, { style: "currency", currency });
  const fractionDigits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  return formatter.format(amountMinor / 10 ** fractionDigits);
}

/** Price line for a catalog item. Extracted here (test seam, M2 test round)
 *  so the request-quote branch is a single tested unit instead of being
 *  duplicated across ProductCard and the detail page. */
export function displayPrice(item: { priceMinor: number; showcaseOnly: boolean }): string {
  return item.showcaseOnly ? "Price on request" : formatPrice(item.priceMinor);
}
