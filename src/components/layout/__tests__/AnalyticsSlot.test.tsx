// @vitest-environment jsdom
// CORE — do not edit in forks.
// AnalyticsSlot script injection tests (M4-R3). Deterministic: no real
// network calls, no external services. Tests verify the DOM manipulation
// behavior of the useEffect-driven script injection.
import { afterEach, describe, expect, it } from "vitest";

import { cleanup, render } from "@testing-library/react";

import { AnalyticsSlot } from "../AnalyticsSlot";

afterEach(() => {
  cleanup();
  // Remove any scripts injected during tests.
  document.querySelectorAll("script").forEach((el) => el.remove());
});

describe("AnalyticsSlot — null provider", () => {
  it("injects no scripts when provider is null", () => {
    render(<AnalyticsSlot provider={null} />);
    const scripts = document.head.querySelectorAll("script");
    expect(scripts.length).toBe(0);
  });
});

describe("AnalyticsSlot — GA4 provider", () => {
  it("injects two script elements when provider=ga4 and trackingId is set", () => {
    render(<AnalyticsSlot provider="ga4" trackingId="G-TEST123" />);
    const scripts = document.head.querySelectorAll("script");
    expect(scripts.length).toBe(2);
  });

  it("injects no scripts when provider=ga4 but trackingId is missing", () => {
    render(<AnalyticsSlot provider="ga4" />);
    const scripts = document.head.querySelectorAll("script");
    expect(scripts.length).toBe(0);
  });

  it("the external script has async=true and the correct src URL", () => {
    render(<AnalyticsSlot provider="ga4" trackingId="G-TEST123" />);
    const externalScript = document.getElementById("analytics-tracking-script") as HTMLScriptElement;
    expect(externalScript).toBeTruthy();
    expect(externalScript.async).toBe(true);
    expect(externalScript.src).toBe("https://www.googletagmanager.com/gtag/js?id=G-TEST123");
  });

  it("the inline init script contains the trackingId", () => {
    render(<AnalyticsSlot provider="ga4" trackingId="G-TEST123" />);
    const initScript = document.getElementById("analytics-tracking-script-init") as HTMLScriptElement;
    expect(initScript).toBeTruthy();
    expect(initScript.textContent).toContain("G-TEST123");
    expect(initScript.textContent).toContain("gtag('config'");
  });
});

describe("AnalyticsSlot — cleanup on unmount", () => {
  it("removes injected scripts when the component unmounts", () => {
    const { unmount } = render(<AnalyticsSlot provider="ga4" trackingId="G-TEST123" />);
    expect(document.head.querySelectorAll("script").length).toBe(2);

    unmount();
    expect(document.head.querySelectorAll("script").length).toBe(0);
  });
});

describe("AnalyticsSlot — idempotent injection", () => {
  it("does not inject duplicate scripts if one with the same id already exists", () => {
    // Pre-inject a script with the same id.
    const existing = document.createElement("script");
    existing.id = "analytics-tracking-script";
    document.head.appendChild(existing);

    render(<AnalyticsSlot provider="ga4" trackingId="G-TEST123" />);

    const scripts = document.head.querySelectorAll("#analytics-tracking-script");
    expect(scripts.length).toBe(1);
  });
});
