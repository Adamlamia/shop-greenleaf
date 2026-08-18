// @vitest-environment jsdom
// CORE — do not edit in forks.
// Event-driven behavior suite (M4-R5, requirement 4) — the five behaviors
// M4-R4 pre-scoped but BLOCKED on a DOM library. Runs under jsdom via the
// per-file pragma above; every other suite keeps the node environment.
// jsdom still has no layout engine: scroll geometry (scrollWidth/clientWidth/
// scrollLeft) is stubbed per element, so these tests prove the event wiring
// and state transitions — real scroll physics stay on the Playwright backlog.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useState } from "react";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { SiteHeader } from "@/components/layout/SiteHeader";
import { AccordionSection } from "@/components/primitives/AccordionSection";
import { CardSlider } from "@/components/primitives/CardSlider";
import { DrawerShell } from "@/components/primitives/DrawerShell";
import { ProductGallery } from "@/components/pdp/ProductGallery";

// RTL auto-cleanup needs vitest globals (off in this repo) — do it explicitly.
afterEach(cleanup);

// jsdom ships no ResizeObserver; CardSlider only needs construct/observe.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("ResizeObserver", ResizeObserverStub);

// jsdom ships no matchMedia; CardSlider reads prefers-reduced-motion from it.
let reducedMotion = false;
Object.defineProperty(window, "matchMedia", {
  configurable: true,
  writable: true,
  value: (query: string) => ({
    matches: reducedMotion,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }),
});

/** Stubs read-only scroll geometry on an element (no layout in jsdom). */
function stubScrollGeometry(
  element: Element,
  { scrollWidth, clientWidth }: { scrollWidth: number; clientWidth: number },
) {
  Object.defineProperty(element, "scrollWidth", { configurable: true, value: scrollWidth });
  Object.defineProperty(element, "clientWidth", { configurable: true, value: clientWidth });
}

/* ------------------------------------------------------------------ */
/* 1. Sticky condensed header (window.scrollY > 32)                    */
/* ------------------------------------------------------------------ */
describe("SiteHeader — condensed state follows window scroll", () => {
  function setScrollY(value: number) {
    Object.defineProperty(window, "scrollY", { configurable: true, writable: true, value });
  }

  beforeEach(() => setScrollY(0));

  it("starts expanded at the top and condenses past 32px", () => {
    render(<SiteHeader storeName="Zz Shop" homeHref="/" navItems={[]} />);
    const paddedRow = screen.getByRole("banner").firstElementChild as HTMLElement;
    expect(paddedRow.className).toContain("py-3");
    expect(paddedRow.className).not.toContain("py-1.5");

    setScrollY(40);
    fireEvent.scroll(window);
    expect(paddedRow.className).toContain("py-1.5");
  });

  it("re-expands when scrolled back to the top (boundary: 32 is not condensed)", () => {
    setScrollY(40);
    render(<SiteHeader storeName="Zz Shop" homeHref="/" navItems={[]} />);
    const paddedRow = screen.getByRole("banner").firstElementChild as HTMLElement;
    // The mount-time onScroll() call picks up the pre-existing offset.
    expect(paddedRow.className).toContain("py-1.5");

    setScrollY(32);
    fireEvent.scroll(window);
    expect(paddedRow.className).toContain("py-3");
  });
});

/* ------------------------------------------------------------------ */
/* 2. DrawerShell — trap, Esc, backdrop, scroll-lock, focus return     */
/* ------------------------------------------------------------------ */
/** Controlled harness mirroring SiteShell's usage: a real opener button so
 *  the defect (a) focus-return contract has a trigger to return to. */
function DrawerHarness() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        zz open drawer
      </button>
      <DrawerShell open={open} onClose={() => setOpen(false)} title="Zz drawer">
        <a href="/zz-first">zz first link</a>
        <button type="button">zz last button</button>
      </DrawerShell>
    </div>
  );
}

describe("DrawerShell — open/close lifecycle (M4-R4 blocked behaviors + defect (a))", () => {
  it("opening locks body scroll and moves focus into the panel", async () => {
    const user = userEvent.setup();
    render(<DrawerHarness />);
    expect(document.body.style.overflow).toBe("");

    await user.click(screen.getByRole("button", { name: "zz open drawer" }));
    const panel = screen.getByRole("dialog", { name: "Zz drawer" });
    expect(document.body.style.overflow).toBe("hidden");
    expect(document.activeElement).toBe(panel);
  });

  it("Escape closes, unlocks scroll, and returns focus to the opener (defect (a))", async () => {
    const user = userEvent.setup();
    render(<DrawerHarness />);
    const opener = screen.getByRole("button", { name: "zz open drawer" });

    await user.click(opener);
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).toBeNull(); // aria-hidden wrapper
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(opener);
  });

  it("backdrop click closes and returns focus to the opener (defect (a))", async () => {
    const user = userEvent.setup();
    const { container } = render(<DrawerHarness />);
    const opener = screen.getByRole("button", { name: "zz open drawer" });

    await user.click(opener);
    const backdrop = container.querySelector('[class*="bg-neutral-900/40"]') as HTMLElement;
    await user.click(backdrop);

    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(opener);
  });

  it("the × button closes and returns focus to the opener (defect (a))", async () => {
    const user = userEvent.setup();
    render(<DrawerHarness />);
    const opener = screen.getByRole("button", { name: "zz open drawer" });

    await user.click(opener);
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(opener);
  });

  it("Tab cycles inside the panel — forward from the last and back from the first", async () => {
    const user = userEvent.setup();
    render(<DrawerHarness />);
    await user.click(screen.getByRole("button", { name: "zz open drawer" }));

    const close = screen.getByRole("button", { name: "Close" });
    const last = screen.getByRole("button", { name: "zz last button" });

    // Forward wrap: focus the last focusable, Tab lands on the first (×).
    last.focus();
    await user.tab();
    expect(document.activeElement).toBe(close);

    // Backward wrap: Shift+Tab from the first lands on the last.
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(last);
  });

  it("a pre-existing body overflow value is restored, not blanked", async () => {
    const user = userEvent.setup();
    document.body.style.overflow = "scroll";
    render(<DrawerHarness />);

    await user.click(screen.getByRole("button", { name: "zz open drawer" }));
    expect(document.body.style.overflow).toBe("hidden");
    await user.keyboard("{Escape}");
    expect(document.body.style.overflow).toBe("scroll");
    document.body.style.overflow = "";
  });
});

/* ------------------------------------------------------------------ */
/* 3. AccordionSection — click toggle                                  */
/* ------------------------------------------------------------------ */
describe("AccordionSection — click toggle (M4-R4 blocked behavior)", () => {
  it("toggles aria-expanded, the grid animation class, and the +/− icon", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <AccordionSection title="Zz section">zz panel body</AccordionSection>,
    );
    const toggle = screen.getByRole("button", { name: /Zz section/ });
    const panel = container.querySelector('[id][class*="grid"]') as HTMLElement;

    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(panel.className).toContain("grid-rows-[0fr]");
    expect(toggle.textContent).toContain("+");

    await user.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(panel.className).toContain("grid-rows-[1fr]");
    expect(toggle.textContent).toContain("−");

    await user.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(panel.className).toContain("grid-rows-[0fr]");
  });

  it("keeps the panel mounted in both states (defect (b): resolved-by-decision)", async () => {
    // Accepted deviation: the CSS grid-rows animation needs a mounted panel,
    // and mounted content stays crawlable. Pinned so a refactor is deliberate.
    const user = userEvent.setup();
    render(<AccordionSection title="Zz section">zz panel body</AccordionSection>);
    expect(screen.getByText("zz panel body")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /Zz section/ }));
    expect(screen.getByText("zz panel body")).toBeTruthy();
  });
});

/* ------------------------------------------------------------------ */
/* 4. ProductGallery — stage switching                                 */
/* ------------------------------------------------------------------ */
const GALLERY_MEDIA = [
  { src: "/zz-1.svg", alt: "Zz alt 1" },
  { src: "/zz-2.svg", alt: "Zz alt 2" },
  { src: "/zz-3.svg", alt: "Zz alt 3" },
];

describe("ProductGallery — stage switching (M4-R4 blocked behavior)", () => {
  it("clicking a thumb switches the stage image and marks the thumb current", async () => {
    const user = userEvent.setup();
    render(<ProductGallery media={GALLERY_MEDIA} />);
    const thumb2 = screen.getByRole("button", { name: "Show image 2: Zz alt 2" });

    await user.click(thumb2);

    expect(thumb2.getAttribute("aria-current")).toBe("true");
    expect(
      screen.getByRole("button", { name: "Show image 1: Zz alt 1" }).getAttribute("aria-current"),
    ).toBeNull();
    const stageImg = screen
      .getByRole("button", { name: "Zoom in" })
      .querySelector("img") as HTMLImageElement;
    expect(stageImg.getAttribute("src")).toBe("/zz-2.svg");
    expect(stageImg.getAttribute("alt")).toBe("Zz alt 2");
  });

  it("clicking the stage toggles zoom; switching thumbs resets it", async () => {
    const user = userEvent.setup();
    render(<ProductGallery media={GALLERY_MEDIA} />);

    const stage = screen.getByRole("button", { name: "Zoom in" });
    await user.click(stage);
    expect(stage.getAttribute("aria-label")).toBe("Zoom out");
    expect((stage.querySelector("img") as HTMLImageElement).className).toContain("scale-150");

    await user.click(screen.getByRole("button", { name: "Show image 3: Zz alt 3" }));
    expect(stage.getAttribute("aria-label")).toBe("Zoom in");
    expect((stage.querySelector("img") as HTMLImageElement).className).not.toContain("scale-150");
  });

  it("the mobile swipe track drives the 'n of m' counter from scroll position", () => {
    const { container } = render(<ProductGallery media={GALLERY_MEDIA} />);
    const track = container.querySelector('[aria-label="Product images"]') as HTMLElement;
    stubScrollGeometry(track, { scrollWidth: 900, clientWidth: 300 });

    expect(screen.getByText("1 of 3")).toBeTruthy();
    track.scrollLeft = 300;
    fireEvent.scroll(track);
    expect(screen.getByText("2 of 3")).toBeTruthy();
    track.scrollLeft = 600;
    fireEvent.scroll(track);
    expect(screen.getByText("3 of 3")).toBeTruthy();
  });
});

/* ------------------------------------------------------------------ */
/* 5. CardSlider — arrow paging, progress, reduced motion              */
/* ------------------------------------------------------------------ */
describe("CardSlider — arrow paging + progress chrome (M4-R4 blocked behavior)", () => {
  beforeEach(() => {
    reducedMotion = false;
  });

  /** Renders a 3-slide slider with stubbed geometry and a scrollBy spy. */
  function renderSlider() {
    const { container } = render(
      <CardSlider heading="Zz rail" slideCount={3}>
        <div>zz slide 1</div>
        <div>zz slide 2</div>
        <div>zz slide 3</div>
      </CardSlider>,
    );
    const track = container.querySelector('[class*="overflow-x-auto"]') as HTMLElement;
    stubScrollGeometry(track, { scrollWidth: 900, clientWidth: 300 });
    const scrollBy = vi.fn();
    (track as HTMLElement & { scrollBy: typeof scrollBy }).scrollBy = scrollBy;
    // Geometry exists now — re-measure via the scroll handler (jsdom fires no
    // ResizeObserver callbacks) so the chrome appears.
    fireEvent.scroll(track);
    return { track, scrollBy };
  }

  it("chrome appears once the track overflows; Previous starts disabled", () => {
    renderSlider();
    expect(screen.getByText("1 / 3")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Previous slide" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Next slide" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("Next pages by 90% of the viewport with smooth scrolling by default", async () => {
    const user = userEvent.setup();
    const { scrollBy } = renderSlider();

    await user.click(screen.getByRole("button", { name: "Next slide" }));
    expect(scrollBy).toHaveBeenCalledWith({ left: 270, behavior: "smooth" });
  });

  it("scroll progress drives the counter, the fill width, and the disabled states", () => {
    const { track } = renderSlider();

    // Mid-track: fraction 300/600 = 0.5 → slide 2, 50% fill.
    track.scrollLeft = 300;
    fireEvent.scroll(track);
    expect(screen.getByText("2 / 3")).toBeTruthy();
    const fill = document.querySelector('[style*="width"]') as HTMLElement;
    expect(fill.style.width).toBe("50%");

    // End of track: fraction 1 → last slide, Next disabled.
    track.scrollLeft = 600;
    fireEvent.scroll(track);
    expect(screen.getByText("3 / 3")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Next slide" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Previous slide" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("prefers-reduced-motion switches paging to instant jumps (behavior: auto)", async () => {
    reducedMotion = true;
    const user = userEvent.setup();
    const { scrollBy } = renderSlider();

    await user.click(screen.getByRole("button", { name: "Previous slide" }));
    // Previous is disabled at fraction 0 — page via Next instead.
    await user.click(screen.getByRole("button", { name: "Next slide" }));
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy).toHaveBeenCalledWith({ left: 270, behavior: "auto" });
  });

  it("renders no chrome when everything fits (no overflow)", () => {
    const { container } = render(
      <CardSlider heading="Zz rail" slideCount={2}>
        <div>zz slide 1</div>
        <div>zz slide 2</div>
      </CardSlider>,
    );
    const track = container.querySelector('[class*="overflow-x-auto"]') as HTMLElement;
    stubScrollGeometry(track, { scrollWidth: 300, clientWidth: 300 });
    fireEvent.scroll(track);
    expect(screen.queryByRole("button", { name: "Next slide" })).toBeNull();
    expect(screen.queryByText("1 / 2")).toBeNull();
  });
});
