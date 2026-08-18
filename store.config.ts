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
    // Enable together with widgetId (non-secret, from the ChatDaddy
    // dashboard) to activate the chat launcher. Enabling without a widgetId
    // silently skips the widget — no build error, no render.
    chatdaddy: { enabled: false },
    // chatdaddy: { enabled: true, widgetId: "your-widget-id" },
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

  // Analytics — config-gated tracking script injection
  // analytics: {
  //   provider: "ga4",
  //   trackingId: "G-XXXXXXXXXX",
  // },
  analytics: {
    provider: null,
  },

  // Template layout slots (M4) — header/footer chrome for the baseline UI.
  // Every slot is optional: delete a block and the UI section collapses.
  template: {
    header: {
      announcement: {
        message: "Mid-year special — 10% off first bookings",
        href: "/services",
      },
      // No logo asset ships with the sample shop — the header falls back
      // to the identity.name wordmark. Forks add:
      // logo: { src: "/api/content-images/logo.svg", alt: "Shop name", width: 160, height: 40 },
      utilityLinks: [
        { label: "About us", href: "/about" },
        { label: "All services", href: "/services" },
      ],
    },
    footer: {
      groups: [
        {
          title: "Services",
          links: [
            { label: "Home cleaning", href: "/services/c/home-cleaning" },
            { label: "Office solutions", href: "/services/c/office-solutions" },
            { label: "All services", href: "/services" },
          ],
        },
        {
          title: "Company",
          links: [
            { label: "About us", href: "/about" },
            { label: "Home", href: "/" },
          ],
        },
        {
          title: "Support",
          links: [
            { label: "Booking help", href: "/about#how-it-works" },
            { label: "Service areas", href: "/about#coverage" },
          ],
        },
      ],
      social: [
        { network: "Facebook", href: "https://facebook.com/example" },
        { network: "Instagram", href: "https://instagram.com/example" },
        { network: "WhatsApp", href: "https://wa.me/60123456789" },
      ],
      legalLinks: [
        { label: "Privacy policy", href: "/about#privacy" },
        { label: "Terms of service", href: "/about#terms" },
      ],
      phone: "+60 3-1234 5678",
      legalText: "© 2026 Aurora Services. All rights reserved.",
    },
  },
});
