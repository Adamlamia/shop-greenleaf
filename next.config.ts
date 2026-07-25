// CORE — do not edit in forks.
// Next.js configuration. Importing the config loader here forces
// store.config.ts to be validated at build start — an invalid fork
// config fails the build before any page is compiled (blueprint G3).
import type { NextConfig } from "next";

import "./src/lib/config/loader";

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
