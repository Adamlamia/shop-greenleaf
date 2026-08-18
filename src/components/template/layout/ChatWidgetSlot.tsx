// CORE — do not edit in forks.
// ChatDaddy widget slot (spec §8 row 39 — storeforge's replacement for any
// in-house live-chat/contact surface). Config-gated; renders nothing when
// the fork disables support.chatdaddy. Placement is free (Polywood shows no
// reference chat launcher) — mounted at the SiteShell tail.
export interface ChatWidgetSlotProps {
  enabled: boolean;
  /** Non-secret widget id (config or env-resolved by the caller). */
  widgetId?: string;
}

export function ChatWidgetSlot({ enabled, widgetId }: ChatWidgetSlotProps) {
  if (!enabled) return null;

  return (
    // TODO(M4-R3): inject the ChatDaddy embed script for widgetId (client
    // boundary, script strategy + consent handling); this div is the anchor.
    <div id="chatdaddy-widget-slot" data-widget-id={widgetId} aria-hidden />
  );
}
