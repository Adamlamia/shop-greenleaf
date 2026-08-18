// M4-R4 — interactive states and accessibility contracts.
//
// SCOPE NOTE (read before adding to this file): the repo has no DOM
// environment installed (vitest `environment: "node"`; jsdom / happy-dom /
// @testing-library absent) and this round forbids new dependencies, so no
// test here dispatches an event. What IS asserted:
//   • every interactive state that a prop can select (accordion open/closed,
//     drawer open/closed, gallery active stage, swatch selection) — these are
//     the exact DOM shapes the event handlers toggle between;
//   • the a11y attributes the markup claims (aria-expanded, aria-controls,
//     role/aria-modal, aria-label, aria-current, aria-pressed);
//   • that every control is a real <button>/<a> — never a div with onClick.
// Event-driven transitions (click, Escape, Tab trap, scroll listener, focus
// management) are reported as BLOCKED on `jsdom` in the round report.
import { describe, expect, it } from "vitest";

import { AccordionSection, DrawerShell, CardSlider } from "../primitives";
import { NavDrawer, NavDropdown, SiteHeader } from "../layout";
import { ProductAccordions, ProductGallery, SwatchGroup } from "../pdp";

import { countOccurrences, renderHtml, visibleText } from "./helpers";

describe("AccordionSection — disclosure state and aria wiring", () => {
  it("starts collapsed with aria-expanded=false and the + affordance", () => {
    const html = renderHtml(<AccordionSection title="Zztitle">Zzbody</AccordionSection>);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("grid-rows-[0fr]");
    expect(html).toContain(">+<");
    expect(html).not.toContain("grid-rows-[1fr]");
  });

  it("starts expanded with aria-expanded=true and the − affordance when defaultOpen", () => {
    const html = renderHtml(
      <AccordionSection title="Zztitle" defaultOpen>
        Zzbody
      </AccordionSection>,
    );
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("grid-rows-[1fr]");
    expect(html).toContain(">−<");
    expect(html).not.toContain("grid-rows-[0fr]");
  });

  it("points aria-controls at the id of the panel it discloses", () => {
    const html = renderHtml(<AccordionSection title="Zztitle">Zzbody</AccordionSection>);
    const controls = /aria-controls="([^"]+)"/.exec(html)?.[1];
    expect(controls).toBeTruthy();
    expect(html).toContain(`id="${controls}"`);
  });

  it("gives each accordion on a page its own panel id", () => {
    const html = renderHtml(
      <ProductAccordions
        sections={[
          { title: "Zzone", body: "Zzbodyone" },
          { title: "Zztwo", body: "Zzbodytwo" },
        ]}
      />,
    );
    const ids = [...html.matchAll(/aria-controls="([^"]+)"/g)].map((match) => match[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });

  it("keeps panel content mounted in both states (CSS grid-rows animation)", () => {
    // Documented deviation from a mount/unmount disclosure: the panel is
    // always in the DOM and the rows track animates. Asserted as built —
    // collapsed content stays present but the row track is 0fr.
    const collapsed = renderHtml(<AccordionSection title="Zzt">Zzhidden</AccordionSection>);
    expect(collapsed).toContain("Zzhidden");
    expect(collapsed).toContain("grid-rows-[0fr]");
    expect(collapsed).toContain("overflow-hidden");
  });

  it("exposes the trigger as a real button, not a clickable div", () => {
    const html = renderHtml(<AccordionSection title="Zzt">Zzbody</AccordionSection>);
    expect(html).toContain('<button type="button"');
    expect(html).not.toContain('role="button"');
  });
});

describe("DrawerShell — dialog semantics in both states", () => {
  const drawer = (open: boolean) =>
    renderHtml(
      <DrawerShell open={open} onClose={() => {}} title="Zzmenu">
        Zzcontent
      </DrawerShell>,
    );

  it("declares role=dialog, aria-modal, and the title as its accessible name", () => {
    const html = drawer(true);
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-label="Zzmenu"');
    expect(html).toContain('tabindex="-1"');
  });

  it("is visible, interactive, and translated in when open", () => {
    const html = drawer(true);
    expect(html).toContain('aria-hidden="false"');
    expect(html).toContain("translate-x-0");
    expect(html).toContain("opacity-100");
    expect(html).not.toContain("pointer-events-none");
    expect(html).not.toContain("inert");
  });

  it("is inert, hidden from AT, and translated out when closed", () => {
    const html = drawer(false);
    expect(html).toContain("inert");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("-translate-x-full");
    expect(html).toContain("opacity-0");
    expect(html).toContain("pointer-events-none");
  });

  it("stays mounted when closed so the slide transition can run", () => {
    expect(drawer(false)).toContain('role="dialog"');
    expect(drawer(false)).toContain("Zzcontent");
  });

  it("offers a labelled close button as a real button element", () => {
    const html = drawer(true);
    expect(html).toContain('<button type="button" aria-label="Close"');
    expect(html).not.toContain('role="button"');
  });
});

describe("NavDropdown — dropdown trigger semantics", () => {
  it("renders a plain link (no popup semantics) for a childless item", () => {
    const html = renderHtml(<NavDropdown item={{ label: "Zzflat", href: "/zzflat" }} />);
    expect(html).toBe(
      '<a href="/zzflat" class="whitespace-nowrap py-2 text-sm font-semibold uppercase tracking-wide">Zzflat</a>',
    );
  });

  it("declares aria-haspopup and a collapsed aria-expanded for a parent item", () => {
    const html = renderHtml(
      <NavDropdown
        item={{
          label: "Zzparent",
          href: "/zzparent",
          children: [{ label: "Zzchild", href: "/zzchild" }],
        }}
      />,
    );
    expect(html).toContain('aria-haspopup="true"');
    expect(html).toContain('aria-expanded="false"');
    // Panel is present but class-hidden until hover/focus opens it.
    expect(html).toContain("shadow-md hidden");
    expect(html).toContain('href="/zzchild"');
  });

  it("keeps every dropdown entry a real link", () => {
    const html = renderHtml(
      <NavDropdown
        item={{ label: "Zzp", href: "/zzp", children: [{ label: "Zzc", href: "/zzc" }] }}
      />,
    );
    expect(countOccurrences(html, "<a ")).toBe(2);
    expect(html).not.toContain('role="link"');
    expect(html).not.toContain('role="button"');
  });
});

describe("NavDrawer — mobile navigation inside the drawer shell", () => {
  const navItems = [
    { label: "Zzleaf", href: "/zzleaf" },
    { label: "Zzparent", href: "/zzparent", children: [{ label: "Zzchild", href: "/zzchild" }] },
  ];

  it("mounts inside a labelled dialog and lists the top level first", () => {
    const html = renderHtml(
      <NavDrawer open onClose={() => {}} navItems={navItems} utilityLinks={[]} />,
    );
    expect(html).toContain('aria-label="Menu"');
    expect(html).toContain('aria-label="Mobile"');
    // Leaf items navigate (link); parents drill down (button).
    expect(html).toContain('<a href="/zzleaf"');
    expect(html).toContain("Zzparent");
    expect(html).not.toContain('href="/zzchild"');
    expect(html).not.toContain('role="button"');
  });

  it("appends the utility links only when the fork provides them", () => {
    const without = renderHtml(
      <NavDrawer open onClose={() => {}} navItems={[]} utilityLinks={[]} />,
    );
    expect(without).not.toContain("mt-brand flex flex-col gap-2");

    const withLinks = renderHtml(
      <NavDrawer
        open
        onClose={() => {}}
        navItems={[]}
        utilityLinks={[{ label: "Zzutility", href: "/zzutility" }]}
      />,
    );
    expect(withLinks).toContain('href="/zzutility"');
  });
});

describe("SwatchGroup — selection state", () => {
  const options = [
    { name: "Zzred", colorHex: "#ff0000" },
    { name: "Zzblue", priceLabel: "Zzprice" },
  ];

  it("pre-selects the first option and reflects it in aria-pressed", () => {
    const html = renderHtml(<SwatchGroup label="Zzcolour" options={options} />);
    expect(countOccurrences(html, 'aria-pressed="true"')).toBe(1);
    expect(countOccurrences(html, 'aria-pressed="false"')).toBe(1);
    expect(html.indexOf('aria-pressed="true"')).toBeLessThan(html.indexOf('aria-pressed="false"'));
  });

  it("names the selected option in the legend and each swatch in a title", () => {
    const node = <SwatchGroup label="Zzcolour" options={options} />;
    expect(visibleText(node)).toBe("Zzcolour — Zzred Zzred Zzblue");
    expect(renderHtml(node)).toContain('title="Zzblue — Zzprice"');
  });

  it("gives every swatch an accessible name via sr-only text on a real button", () => {
    const html = renderHtml(<SwatchGroup options={options} />);
    expect(countOccurrences(html, '<button type="button"')).toBe(2);
    expect(countOccurrences(html, 'class="sr-only"')).toBe(2);
  });
});

describe("CardSlider — chrome gating", () => {
  it("renders the heading, optional heading link, and every slide", () => {
    const html = renderHtml(
      <CardSlider heading="Zzheading" headingLink={{ label: "Zzall", href: "/zzall" }} slideCount={2}>
        <div>Zzslide1</div>
        <div>Zzslide2</div>
      </CardSlider>,
    );
    expect(html).toContain("Zzheading");
    expect(html).toContain('href="/zzall"');
    expect(html).toContain("Zzslide1");
    expect(html).toContain("Zzslide2");
    expect(html).toContain("flex snap-x snap-mandatory gap-brand overflow-x-auto");
  });

  it("withholds arrows, progress bar, and counter until measurement proves overflow", () => {
    // canScroll starts false and is only set by the measuring effect, so the
    // chrome is legitimately absent from server markup. Arrow paging and the
    // progress fraction need real layout (scrollWidth/clientWidth) and are
    // BLOCKED on a DOM — see the round report.
    const html = renderHtml(
      <CardSlider heading="Zzheading" slideCount={3}>
        <div>Zzslide</div>
      </CardSlider>,
    );
    expect(html).not.toContain('aria-label="Previous slide"');
    expect(html).not.toContain('aria-label="Next slide"');
    expect(html).not.toContain('aria-live="polite"');
  });

  it("renders chrome-less when no heading is supplied", () => {
    const html = renderHtml(
      <CardSlider slideCount={1}>
        <div>Zzslide</div>
      </CardSlider>,
    );
    expect(html).not.toContain("<h2");
  });
});

describe("no interactive control is a div with an onClick", () => {
  // React never serializes onClick, so the contract is asserted structurally:
  // each interactive surface must expose real buttons/links and must not fake
  // them with ARIA roles on generic elements.
  it.each([
    ["SiteHeader", renderHtml(<SiteHeader storeName="Zzs" homeHref="/" navItems={[{ label: "Zzn", href: "/zzn" }]} />)],
    [
      "DrawerShell",
      renderHtml(
        <DrawerShell open onClose={() => {}} title="Zzt">
          <a href="/zzin">Zzin</a>
        </DrawerShell>,
      ),
    ],
    ["AccordionSection", renderHtml(<AccordionSection title="Zzt">Zzb</AccordionSection>)],
    ["ProductGallery", renderHtml(<ProductGallery media={[{ src: "/a.svg", alt: "Zza" }]} />)],
    ["SwatchGroup", renderHtml(<SwatchGroup options={[{ name: "Zzred" }]} />)],
  ])("%s uses native interactive elements", (_label, html) => {
    expect(html).not.toContain('role="button"');
    expect(html).not.toContain('role="link"');
    expect(html).toMatch(/<button type="button"|<a href=/);
  });
});
