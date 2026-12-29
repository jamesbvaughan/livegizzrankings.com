// This file configures the initialization of Sentry on the client.
// The config you add here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import {
  browserTracingIntegration,
  captureRouterTransitionStart,
  consoleLoggingIntegration,
  init,
  replayIntegration,
} from "@sentry/nextjs";

init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Send events through our own server to circumvent ad-blockers. They're
  // forwarded by `serveTunnelIntegration` in `sentry.server.config.ts`.
  tunnel: { path: "/monitoring" },

  // Add optional integrations for additional features
  integrations: [
    replayIntegration({
      // Disable masking since I don't have any private user info visible on the
      // site.
      maskAllText: false,
      blockAllMedia: false,
    }),
    consoleLoggingIntegration(),
    browserTracingIntegration(),
  ],

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 1,

  // Define how likely Replay events are sampled.
  // This sets the sample rate to be 10%. You may want this to be 100% while
  // in development and sample at a lower rate in production
  replaysSessionSampleRate: 0.1,

  // Define how likely Replay events are sampled when an error occurs.
  replaysOnErrorSampleRate: 1.0,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,
});

export const onRouterTransitionStart = captureRouterTransitionStart;
