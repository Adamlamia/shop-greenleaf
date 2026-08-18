// CORE — do not edit in forks.
// ChatDaddy widget slot (spec §8 row 39 — storeforge's replacement for any
// in-house live-chat/contact surface). Config-gated; renders nothing when
// the fork disables support.chatdaddy or ships no widget id. Placement is
// free (Polywood shows no reference chat launcher) — mounted at the
// SiteShell tail. The embed script is injected client-side only, after
// hydration, so the widget never blocks first paint.
"use client";

import { useEffect } from "react";

// ChatDaddy embed endpoint. ChatDaddy's public docs don't publish the
// snippet host — confirm against the install snippet in the fork's
// ChatDaddy dashboard before going live with a real widget id.
const CHATDADDY_EMBED_SRC = "https://app.chatdaddy.tech/widget.js";
const SCRIPT_ID = "chatdaddy-widget-script";

export interface ChatWidgetSlotProps {
  enabled: boolean;
  /** Non-secret widget id (config-resolved by the caller). */
  widgetId?: string;
}

export function ChatWidgetSlot({ enabled, widgetId }: ChatWidgetSlotProps) {
  useEffect(() => {
    if (!enabled || !widgetId) return;
    if (document.getElementById(SCRIPT_ID)) return;

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = CHATDADDY_EMBED_SRC;
    script.async = true;
    script.dataset.widgetId = widgetId;
    document.body.appendChild(script);

    return () => {
      script.remove();
    };
  }, [enabled, widgetId]);

  if (!enabled || !widgetId) return null;

  return <div id="chatdaddy-widget-slot" data-widget-id={widgetId} aria-hidden />;
}
