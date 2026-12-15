import posthog from 'posthog-js';

const POSTHOG_KEY = 'phc_88fdEHHib8xPJX9oSLDkcFoSaTLZqoKqQP0h17dcax0';
// PostHog Cloud (US), project 233396. A host may pass its own address instead,
// a path on its domain that forwards to PostHog (IoTiXVPAnalyticsSettings.apiHost).
const POSTHOG_HOST = 'https://us.i.posthog.com';

let consented = false;
let initialized = false;

/**
 * Called by IotixVpProgramComponent whenever the end user's consent status is known
 * (settings.analytics.enabled AND the consent dialog has been agreed to).
 * posthog.init() only ever runs once consent is actually granted - never as
 * an import-time side effect.
 */
function setAnalyticsConsent(value: boolean, apiHost?: string): void {
  consented = value;

  if (consented && !initialized) {
    initialized = true;
    posthog.init(POSTHOG_KEY, {
      api_host: apiHost || POSTHOG_HOST,
      ui_host: 'https://us.posthog.com',
      person_profiles: 'always',
      autocapture: true
    });
  }
}

/** No-ops unless setAnalyticsConsent(true) has been called. */
function captureAnalyticsEvent(event: string, properties?: Record<string, unknown>): void {
  if (!consented) {
    return;
  }

  posthog.capture(event, properties);
}

export { setAnalyticsConsent, captureAnalyticsEvent };
