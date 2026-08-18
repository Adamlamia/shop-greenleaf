// CORE — do not edit in forks.
// Root layout — theme CSS variables (color/radius/spacing) are injected
// inline from validated config; the brand font arrives via the next/font
// class (self-hosted, no host-font dependency), with an inline variable
// fallback for non-registry fonts. Blueprint §4.2 design rules.
//
// M4-R3: mounts the SiteShell chrome (announcement bar, header/nav, drawer,
// footer, ChatDaddy slot) around every page. Nav and chips are category-
// driven; a down DB degrades to config-only chrome, never a crash.
import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";

import { SiteShell } from "@/components/layout";
import { AnalyticsSlot } from "@/components/layout/AnalyticsSlot";
import type { TemplateNavItem } from "@/components/types";
import { CatalogUnavailableError, getCategories, type CategorySummary } from "@/lib/catalog";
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
  openGraph: {
    siteName: storeConfig.identity.name,
    ...(storeConfig.identity.ogImage ? {
      images: [{ url: storeConfig.identity.ogImage }],
    } : {}),
  },
};

const brandFont = resolveBrandFont(storeConfig.theme.font);

export default async function RootLayout({ children }: { children: ReactNode }) {
  const style = {
    ...themeStyle(storeConfig.theme),
    ...brandFont.styleVars,
  } as CSSProperties;

  // Category-driven nav — DB-unavailable degrades to the catalog link only
  // (chips row collapses, dropdown has no children); pages own their own
  // degraded states, the chrome must never crash.
  let categories: CategorySummary[] = [];
  try {
    categories = await getCategories();
  } catch (error) {
    if (!(error instanceof CatalogUnavailableError)) throw error;
  }

  const { catalogRouteLabel } = storeConfig.showcase;
  const catalogHref = `/${catalogRouteLabel}`;
  const catalogLabel = catalogRouteLabel.charAt(0).toUpperCase() + catalogRouteLabel.slice(1);
  const categoryLinks = categories.map((category) => ({
    label: category.name,
    href: `${catalogHref}/c/${category.slug}`,
  }));
  const navItems: TemplateNavItem[] = [
    {
      label: catalogLabel,
      href: catalogHref,
      ...(categoryLinks.length > 0 ? { children: categoryLinks } : {}),
    },
  ];

  const { template, support } = storeConfig;

  return (
    <html lang={storeConfig.identity.locale} className={brandFont.className} style={style}>
      {/* Base font-family is applied by the globals.css body rule. */}
      <body>
        <SiteShell
          announcement={{
            message: template.header.announcement?.message,
            href: template.header.announcement?.href,
            utilityLinks: template.header.utilityLinks,
          }}
          header={{
            logo: template.header.logo,
            storeName: storeConfig.identity.name,
            homeHref: "/",
            navItems,
          }}
          categoryChips={categoryLinks}
          footer={template.footer}
          chatWidget={{
            enabled: support.chatdaddy.enabled,
            widgetId: support.chatdaddy.widgetId,
          }}
        >
          {children}
          <AnalyticsSlot
            provider={storeConfig.analytics.provider}
            trackingId={storeConfig.analytics.trackingId}
          />
        </SiteShell>
      </body>
    </html>
  );
}
