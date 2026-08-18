// CUSTOMIZATION SURFACE — this file is meant to be edited per fork.
// store.config.ts is the single source of shop identity (blueprint §4.2).
// Values below are the blueprint's illustrative sample shop.
// Secrets (API keys, DB URLs) never go here — they belong in .env.
import { defineStore } from "@/lib/config/define";

export default defineStore({
  // Identity
  identity: {
    name: "Aurora Services",
    description: "Premium home and office services — showcase and book online.",
    locale: "en-MY",
    currency: "MYR",
  },

  // Theming (design tokens → CSS variables → Tailwind)
  theme: {
    primary: "#1E40AF",
    primaryForeground: "#FFFFFF",
    secondary: "#3B82F6",
    accent: "#EA580C",
    background: "#EFF6FF",
    foreground: "#1E3A8A",
    muted: "#E9EEF6",
    border: "#BFDBFE",
    destructive: "#DC2626",
    ring: "#1E40AF",
    radius: "0.5rem",
    font: "Inter",
    spacing: "1.5rem",
  },

  // Payments — provider chosen per shop; switching is a config change
  payment: {
    provider: "billplz",
    // Non-secret Billplz fields (M3). Set collectionId from the Billplz
    // dashboard (Collections) to enable checkout — until then the Pay Now
    // UI stays hidden and payment use fails with an actionable error.
    // collectionId: "your-collection-id",
    sandbox: true,
    // Secrets (BILLPLZ_API_KEY, BILLPLZ_X_SIGNATURE_KEY) live in .env only.
  },

  // Support — config-gated ChatDaddy embed
  support: {
    chatdaddy: { enabled: true },
  },

  // Feature flags — one codebase, minimal boutique → full store
  features: {
    cart: false,
    reviews: false,
    wishlist: false,
    inquiryForm: true,
    payNow: true, // M3 "Pay Now" flow — renders only with complete payment config
  },

  // Showcase presentation — catalog route label, landing composition (M2)
  showcase: {
    catalogRouteLabel: "services",
    featuredCount: 3,
    landingContentFile: "landing.json",
  },
});
