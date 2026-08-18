// CORE — do not edit in forks.
// Analytics script slot (M4 Integrations) — config-gated GA4 injection.
// Same pattern as ChatWidgetSlot: renders nothing when analytics.provider
// is null. Script loads client-side only, after hydration.
"use client";

import { useEffect } from "react";

const SCRIPT_ID = "analytics-tracking-script";

export interface AnalyticsSlotProps {
  provider: "ga4" | null;
  trackingId?: string;
}

export function AnalyticsSlot({ provider, trackingId }: AnalyticsSlotProps) {
  useEffect(() => {
    if (!provider || !trackingId) return;
    if (document.getElementById(SCRIPT_ID)) return;

    // GA4 global snippet — standard gtag.js installation pattern.
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${trackingId}`;
    document.head.appendChild(script);

    // Inline gtag init — runs after the external script loads.
    const init = document.createElement("script");
    init.id = `${SCRIPT_ID}-init`;
    init.textContent = `
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${trackingId}');
    `;
    document.head.appendChild(init);

    return () => {
      script.remove();
      init.remove();
    };
  }, [provider, trackingId]);

  return null;
}
