// CUSTOMIZATION SURFACE — GreenLeaf Landscaping fork
import { defineStore } from "@/lib/config/define";

export default defineStore({
  identity: {
    name: "GreenLeaf Landscaping",
    description: "Professional garden design, lawn care, and outdoor living spaces.",
    locale: "en-MY",
    currency: "MYR",
  },

  theme: {
    // Earthy palette — greens, browns, warm neutrals
    primary: "#2D5016",        // deep forest green
    primaryForeground: "#FFFFFF",
    secondary: "#4A7C29",      // leaf green
    accent: "#D97706",         // warm amber
    background: "#F5F5F0",     // warm off-white
    foreground: "#1C1917",     // near-black
    muted: "#E7E5E4",          // warm gray
    border: "#D6D3D1",         // stone
    destructive: "#DC2626",
    ring: "#2D5016",
    radius: "0.375rem",
    font: "Inter",
    spacing: "1.5rem",
  },

  payment: {
    provider: "billplz",
    sandbox: true,
    // No collectionId — landscaping quotes are custom-priced, no instant checkout
  },

  support: {
    chatdaddy: { enabled: false },
  },

  features: {
    cart: false,
    reviews: false,
    wishlist: false,
    inquiryForm: true,    // "Request a quote" is the primary CTA
    payNow: false,        // No instant payment — quotes are custom
  },

  showcase: {
    catalogRouteLabel: "services",
    featuredCount: 3,
    landingContentFile: "landing.json",
  },

  analytics: {
    provider: null,
  },

  template: {
    header: {
      announcement: {
        message: "Spring special — free garden assessment with first booking",
        href: "/services",
      },
      utilityLinks: [
        { label: "About us", href: "/about" },
        { label: "Our services", href: "/services" },
      ],
    },
    footer: {
      groups: [
        {
          title: "Services",
          links: [
            { label: "Garden design", href: "/services/c/garden-design" },
            { label: "Lawn care", href: "/services/c/lawn-care" },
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
            { label: "Service areas", href: "/about#coverage" },
            { label: "Get a quote", href: "/about#contact" },
          ],
        },
      ],
      social: [
        { network: "Facebook", href: "https://facebook.com/greenleafexample" },
        { network: "Instagram", href: "https://instagram.com/greenleafexample" },
      ],
      legalLinks: [
        { label: "Privacy policy", href: "/about#privacy" },
        { label: "Terms of service", href: "/about#terms" },
      ],
      phone: "+60 3-9876 5432",
      legalText: "© 2026 GreenLeaf Landscaping. All rights reserved.",
    },
  },
});
