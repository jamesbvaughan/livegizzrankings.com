import bundleAnalyzer from "@next/bundle-analyzer";
import createMDX from "@next/mdx";
import type { SentryBuildOptions } from "@sentry/nextjs/config";
import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

import { IMAGE_HOSTS } from "./src/lib/imageUrls";

const nextConfig: NextConfig = {
  experimental: {
    authInterrupts: true,
  },
  cacheComponents: true,
  // Prefetches each link's whole page instead of a shared shell for each route.
  // This makes more requests, but the shell doesn't include any page-specific
  // content, so navigating with it is noticeably slower (~350ms instead of
  // ~50ms for song pages). This option will be removed in the next major version
  // of Next.js. See
  // https://nextjs.org/docs/app/guides/adopting-partial-prefetching
  partialPrefetching: false,
  typedRoutes: true,
  pageExtensions: ["js", "jsx", "ts", "tsx", "md", "mdx"],
  images: {
    remotePatterns: IMAGE_HOSTS.map((hostname) => ({
      protocol: "https",
      hostname,
    })),
  },
  // eslint-disable-next-line require-await
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: cspHeaderValue,
          },
        ],
      },
    ];
  },
};

const withMDX = createMDX({});

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const sentryConfig: SentryBuildOptions = {
  // For all available options, see:
  // https://github.com/getsentry/sentry-webpack-plugin#options

  org: "live-gizz-rankings",
  project: "live-gizz-rankings-nextjs",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Automatically annotate React components to show their full name in breadcrumbs and session replay
  reactComponentAnnotation: {
    enabled: true,
  },

  bundleSizeOptimizations: {
    // Remove Sentry's own debug logging from the bundle
    excludeDebugStatements: true,
  },
};

export default withBundleAnalyzer(
  withSentryConfig(withMDX(nextConfig), sentryConfig),
);

// The following sections define the Content Security Policy (CSP) header for
// the app.
//
// Docs:
//   - Next.js: https://nextjs.org/docs/app/guides/content-security-policy
//   - MDN: https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy

const scriptSources = [
  // For the YouTube embed
  "https://cdn.jsdelivr.net",
  "https://www.youtube.com",

  // Prod auth
  "https://clerk.livegizzrankings.com",

  // Dev auth
  "https://related-molly-28.clerk.accounts.dev",
  "https://related-molly-28.accounts.dev",

  // Vercel Analytics
  "https://va.vercel-scripts.com",

  // Vercel toolbar
  "https://vercel.live",

  // Vercel toolbar
  "https://js.sentry-cdn.com",

  // Cloudflare Analytics
  "https://static.cloudflareinsights.com",
];

const connectSources = [
  // Dev auth
  "https://related-molly-28.clerk.accounts.dev",
  "https://related-molly-28.accounts.dev",

  // Prod auth
  "https://clerk.livegizzrankings.com",
  "https://accounts.livegizzrankings.com",

  // Cloudflare Analytics
  "https://cloudflareinsights.com",

  // Clerk telemetry
  "https://clerk-telemetry.com",
];

const frameSources = [
  // Bandcamp embeds
  "https://bandcamp.com",

  // Spotify embeds
  "https://open.spotify.com",

  // YouTube embeds
  "https://www.youtube.com",
  "https://www.youtube-nocookie.com",

  // Vercel toolbar
  "https://vercel.live",
];

const imageSources = [
  // For the YouTube embed
  "https://i.ytimg.com",

  // Avatar images
  "https://img.clerk.com",

  // Album and show images
  ...IMAGE_HOSTS.map((hostname) => `https://${hostname}`),
];

const styleSources = [
  // For the YouTube embed
  "https://cdn.jsdelivr.net",
];

const cspHeader = `
  default-src 'self';
  script-src 'self' 'unsafe-eval' 'unsafe-inline' blob: ${scriptSources.join(" ")};
  connect-src 'self' ${connectSources.join(" ")};
  style-src 'self' 'unsafe-inline' ${styleSources.join(" ")};
  frame-src 'self' ${frameSources.join(" ")};
  img-src 'self' data: ${imageSources.join(" ")};
  font-src 'self';
  object-src 'self' data:;
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'none';
  upgrade-insecure-requests;
`;

// eslint-disable-next-line prefer-string-replace-all
const cspHeaderValue = cspHeader.replace(/\n/gu, "");
