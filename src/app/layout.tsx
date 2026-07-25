// CORE — do not edit in forks.
// Root layout — theme CSS variables (color/radius/spacing) are injected
// inline from validated config; the brand font arrives via the next/font
// class (self-hosted, no host-font dependency), with an inline variable
// fallback for non-registry fonts. Blueprint §4.2 design rules.
import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";

import { storeConfig, themeStyle } from "@/lib/config";
import { resolveBrandFont } from "@/lib/config/fonts";

import "@/styles/globals.css";

export const metadata: Metadata = {
  // Basic identity-driven meta only — the full SEO module is M4 scope.
  title: {
    default: storeConfig.identity.name,
    template: `%s — ${storeConfig.identity.name}`,
  },
  description: storeConfig.identity.description,
};

const brandFont = resolveBrandFont(storeConfig.theme.font);

export default function RootLayout({ children }: { children: ReactNode }) {
  const style = {
    ...themeStyle(storeConfig.theme),
    ...brandFont.styleVars,
  } as CSSProperties;

  return (
    <html lang={storeConfig.identity.locale} className={brandFont.className} style={style}>
      {/* Base font-family is applied by the globals.css body rule. */}
      <body>
        {children}
        {/* TODO(M4): config-gated ChatDaddy embed (support.chatdaddy.enabled,
            env: NEXT_PUBLIC_CHATDADDY_WIDGET_ID) — blueprint §4.4 pattern. */}
      </body>
    </html>
  );
}
