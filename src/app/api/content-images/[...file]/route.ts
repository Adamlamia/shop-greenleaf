// CORE — do not edit in forks.
// Serves fork-owned images from content/images/ so /content remains the
// single customization surface for imagery (using /public would widen the
// fork boundary beyond blueprint §4.1). Strictly sanitized: fixed root,
// per-segment allowlist, extension allowlist — no traversal possible.
import { promises as fs } from "fs";
import path from "path";

import { NextResponse } from "next/server";

const IMAGES_ROOT = path.join(process.cwd(), "content", "images");
// Segments may not start with a dot (blocks "..", ".hidden") and are
// limited to safe filename characters.
const SEGMENT_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
const CONTENT_TYPES: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

// Hardening headers on EVERY response path, including rejections (M2 review):
// an unhardened error response is still an attacker-facing response.
// Content-Disposition stays inline by design — attachment would break direct
// image preview while adding nothing against embedding (CSP 'none' + nosniff
// already neutralize fork-authored SVG script in every context).
const SECURITY_HEADERS = {
  "Content-Security-Policy": "default-src 'none'",
  "X-Content-Type-Options": "nosniff",
} as const;

/** Generic rejection: no path echo, no body, never cached. */
function reject(): NextResponse {
  return new NextResponse(null, {
    status: 404,
    headers: { ...SECURITY_HEADERS, "Cache-Control": "no-store" },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string[] }> },
): Promise<NextResponse> {
  const { file } = await params;

  if (!file?.length || file.some((segment) => !SEGMENT_RE.test(segment))) {
    return reject();
  }

  const contentType = CONTENT_TYPES[path.extname(file[file.length - 1]).toLowerCase()];
  const resolved = path.resolve(IMAGES_ROOT, ...file);
  // Defense in depth: even after segment validation, never leave the root.
  if (!contentType || !resolved.startsWith(IMAGES_ROOT + path.sep)) {
    return reject();
  }

  try {
    const data = await fs.readFile(resolved);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": contentType,
        ...SECURITY_HEADERS,
        // Deliberately NOT immutable: content/ filenames are fork-swappable
        // and never content-hashed, so a replaced image must be re-fetched.
        // 1h shared cache + must-revalidate once stale.
        "Cache-Control": "public, max-age=3600, must-revalidate",
      },
    });
  } catch {
    // Missing file — same generic rejection, no stack leak.
    return reject();
  }
}
