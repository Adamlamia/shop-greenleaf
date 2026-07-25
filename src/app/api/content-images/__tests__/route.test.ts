// CORE — do not edit in forks.
// Unit tests for the content-image route's sanitization (M2 test round).
//
// fs is mocked at the module boundary, so the "file exists" branch is
// exercised without touching the real content/ directory. Every rejection
// must be a bare 404 — no path echo, no error body.
import path from "path";

import { beforeEach, describe, expect, it, vi } from "vitest";

const readFileMock = vi.hoisted(() => vi.fn());

vi.mock("fs", () => ({ promises: { readFile: readFileMock } }));

import { GET } from "../[...file]/route";

/** Invokes the handler the way Next does: catch-all segments, decoded. */
function call(file: string[]) {
  const url = `http://unit.test/api/content-images/${file.join("/")}`;
  return GET(new Request(url), { params: Promise.resolve({ file }) });
}

beforeEach(() => {
  readFileMock.mockReset();
});

describe("traversal payloads → 404, fs never touched", () => {
  it.each([
    [["..", "..", ".env"]],          // classic dot-dot segments
    [["../../.env"]],                // decoded %2f collapses into one segment
    [["..%2f..%2f.env"]],            // still-encoded form (percent not allowed)
    [["C:", "secrets", "x.svg"]],    // absolute Windows path (colon rejected)
    [["/etc/passwd"]],               // absolute POSIX path (slash rejected)
    [[".hidden.svg"]],               // leading dot (dotfiles blocked)
    [[]],                            // empty catch-all
  ])("%j is rejected", async (file) => {
    const response = await call(file);
    expect(response.status).toBe(404);
    expect(readFileMock).not.toHaveBeenCalled();
    expect(await response.text()).toBe(""); // no path echo, no leak
    // M2 review: rejections are hardened and uncacheable too.
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("Content-Security-Policy")).toBe("default-src 'none'");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});

describe("extension allowlist → 404 for anything non-image", () => {
  it.each([[["route.ts"]], [["secrets.env"]], [["noextension"]], [["shell.exe"]]])(
    "%j is rejected without reading fs",
    async (file) => {
      const response = await call(file);
      expect(response.status).toBe(404);
      expect(readFileMock).not.toHaveBeenCalled();
    },
  );
});

describe("allowlisted images inside content/images", () => {
  it("serves an svg with hardening headers", async () => {
    readFileMock.mockResolvedValue(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"));
    const response = await call(["hero.svg"]);

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/svg+xml");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("Content-Security-Policy")).toBe("default-src 'none'");
    // Deliberate cache posture: revalidating, never immutable (content/
    // filenames are fork-swappable and not content-hashed).
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=3600, must-revalidate");

    // The read stayed inside the fixed images root.
    const requested = readFileMock.mock.calls[0]?.[0] as string;
    expect(requested.startsWith(path.join(process.cwd(), "content", "images") + path.sep)).toBe(
      true,
    );
  });

  it("serves nested subdirectory images with the mapped content type", async () => {
    readFileMock.mockResolvedValue(Buffer.from("fake-png-bytes"));
    const response = await call(["gallery", "shot.png"]);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/png");
  });

  it("uppercase extension is mapped case-insensitively", async () => {
    readFileMock.mockResolvedValue(Buffer.from("fake-jpeg-bytes"));
    const response = await call(["photo.JPG"]);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/jpeg");
  });

  it("missing file → generic 404 with empty body and hardening headers", async () => {
    readFileMock.mockRejectedValue(
      Object.assign(new Error("ENOENT: no such file"), { code: "ENOENT" }),
    );
    const response = await call(["ghost.svg"]);
    expect(response.status).toBe(404);
    expect(await response.text()).toBe(""); // no ENOENT, no resolved path
    // The fs-error path is hardened exactly like every other rejection.
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("Content-Security-Policy")).toBe("default-src 'none'");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});
