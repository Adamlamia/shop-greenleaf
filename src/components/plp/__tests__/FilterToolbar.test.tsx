// M4-R4 — PLP toolbar: markup contract + the sort → router.push behavior.
//
// FilterToolbar's only hooks come from next/navigation, which is mocked
// here, so the component function can be invoked directly to obtain its
// element tree. That makes the onChange handler reachable without a DOM —
// the one interactive handler in the baseline that is testable under this
// harness. Everything else that needs real events is reported BLOCKED.
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/zzcatalog",
}));

import { FilterToolbar, type FilterToolbarProps } from "../FilterToolbar";

import { renderHtml, visibleText } from "../../__tests__/helpers";

const sortOptions = [
  { value: "newest", label: "Zznewest" },
  { value: "price-asc", label: "Zzprice" },
];

/** Flattens a React element tree into a list (children only — props that
 *  happen to hold elements are not traversed; the toolbar has none). */
function collectElements(node: ReactNode, acc: ReactElement[] = []): ReactElement[] {
  if (Array.isArray(node)) {
    for (const child of node) collectElements(child, acc);
    return acc;
  }
  if (isValidElement(node)) {
    acc.push(node);
    collectElements((node.props as { children?: ReactNode }).children, acc);
  }
  return acc;
}

/** Invokes the sort <select>'s change handler with a synthetic event. */
function changeSort(props: FilterToolbarProps, value: string): void {
  const tree = FilterToolbar(props);
  const select = collectElements(tree).find((element) => element.type === "select");
  expect(select).toBeDefined();
  const onChange = (select!.props as { onChange: (event: { target: { value: string } }) => void })
    .onChange;
  onChange({ target: { value } });
}

beforeEach(() => {
  push.mockClear();
});

describe("FilterToolbar — markup contract", () => {
  it("labels the item count and the sort control", () => {
    const node = <FilterToolbar itemCount={7} sortOptions={sortOptions} />;
    expect(visibleText(node)).toBe("7 items Sort by Zznewest Zzprice");
    const html = renderHtml(node);
    // The label is programmatically associated with the select.
    expect(html).toContain('for="plp-sort"');
    expect(html).toContain('id="plp-sort"');
  });

  it("selects the server-driven active sort, defaulting to the first option", () => {
    expect(renderHtml(<FilterToolbar itemCount={0} sortOptions={sortOptions} />)).toContain(
      '<option value="newest" selected="">',
    );
    expect(
      renderHtml(<FilterToolbar itemCount={0} sortOptions={sortOptions} activeSort="price-asc" />),
    ).toContain('<option value="price-asc" selected="">');
  });

  it("renders one option per configured sort and no facet UI", () => {
    const html = renderHtml(<FilterToolbar itemCount={0} sortOptions={sortOptions} />);
    expect(html.split("<option").length - 1).toBe(2);
    expect(html).not.toContain("Filter");
  });
});

describe("FilterToolbar — sort selection navigates", () => {
  it("pushes the pathname with ?sort= for a non-default option", () => {
    changeSort({ itemCount: 0, sortOptions }, "price-asc");
    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/zzcatalog?sort=price-asc");
  });

  it("pushes the bare pathname for the default option (canonical URL)", () => {
    changeSort({ itemCount: 0, sortOptions, activeSort: "price-asc" }, "newest");
    expect(push).toHaveBeenCalledWith("/zzcatalog");
  });

  it("drops any existing page param by pushing a fresh query", () => {
    // The handler rebuilds the query from scratch, so changing sort resets
    // pagination — asserted by the absence of a page param in the push.
    changeSort({ itemCount: 0, sortOptions, activeSort: "newest" }, "price-asc");
    expect(push).toHaveBeenCalledWith("/zzcatalog?sort=price-asc");
    expect(push.mock.calls[0][0]).not.toContain("page=");
  });

  it("encodes option values that need escaping", () => {
    changeSort(
      { itemCount: 0, sortOptions: [{ value: "newest", label: "Zzn" }, { value: "a b&c", label: "Zzx" }] },
      "a b&c",
    );
    expect(push).toHaveBeenCalledWith("/zzcatalog?sort=a%20b%26c");
  });
});
