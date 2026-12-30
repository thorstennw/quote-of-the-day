import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Plain files in `out/`, so any web server can host the site.
  output: "export",
  // Writes /quotes/index.html, which every web server resolves without rewrites.
  trailingSlash: true,
  // Both values are public by design: row level security protects the data.
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL,
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  },
};

export default nextConfig;
