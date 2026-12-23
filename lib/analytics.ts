"use client";
import { prefs } from "@/lib/prefs";
/**
 * Event names (brief §10): cta_click{location,label}, calc_complete{config}, form_submit{form},
 * guide_download, calendly_open, calendly_booked.
 * book_call_click, tool_complete, form_start and scroll_depth keep the names the previous site sent, so the GA4
 * key events and history built on them carry on unbroken.
 * generate_lead (a lead form delivered), book_call (a Calendly open, alongside book_call_click) and calculator_complete
 * (first estimate from the app cost calculator) are the GA4 key events; each carries page_path and no personal data.
 * GA4 only loads after consent; Vercel Analytics is cookieless and always on.
 */
export type EventName =
  | "page_view"
  | "service_view"
  | "portfolio_view"
  | "case_study_view"
  | "calculator_started"
  | "calculator_completed"
  | "proposal_started"
  | "proposal_step_completed"
  | "form_started"
  | "form_validation_error"
  | "form_submission_failed"
  | "email_click"
  | "phone_click"
  | "calendly_opened"
  | "meeting_booked"
  | "resource_download"
  | "generate_lead"
  | "book_call"
  | "calculator_complete"
  | "cta_click"
  | "calc_complete"
  | "form_submit"
  | "guide_download"
  | "calendly_open"
  | "calendly_booked"
  | "calculator_estimate"
  | "post_feedback"
  | "book_call_click"
  | "tool_complete"
  | "form_start"
  | "scroll_depth"
  | "whatsapp_click"
  | "form_step1_complete";

import { site } from "@/content/site";
import { ADS_LEAD_CONVERSION } from "@/lib/ads";

/** GA4 / Tag Manager only ever receive events from the production hostname, never localhost, previews or dev hosts. */
const PROD_HOST = new URL(site.url).hostname;
export const isProdHost = () =>
  typeof location !== "undefined" &&
  (location.hostname === PROD_HOST || location.hostname === `www.${PROD_HOST}`);

declare global {
  interface Window {
    fbq?: (...a: unknown[]) => void;
    gtag?: (...a: unknown[]) => void;
    dataLayer?: unknown[];
    va?: (e: string, p?: unknown) => void;
  }
}

/** Site events that map to a Meta standard event: a delivered lead form (any form), and a booked-call click. */
const META_EVENTS: Partial<Record<EventName, string>> = {
  form_submit: "Lead",
  calendly_booked: "Schedule",
};

/** Meta ViewContent for landing pages (consent mode applies, like every other pixel call). */
export function metaViewContent(name: string) {
  if (prefs.consent() !== "granted") return;
  try {
    window.fbq?.("track", "ViewContent", { content_name: name });
  } catch {}
}

/** `eventId` is passed to Meta as eventID so a later server-side Conversions API call can dedupe against the browser event. */
export function track(
  name: EventName,
  params: Record<string, unknown> = {},
  eventId?: string,
) {
  if (typeof window === "undefined" || prefs.consent() !== "granted") return;
  const alias: Partial<Record<EventName, EventName>> = {
    form_start: "form_started",
    form_step1_complete: "proposal_step_completed",
    calculator_complete: "calculator_completed",
    calendly_open: "calendly_opened",
    calendly_booked: "meeting_booked",
    guide_download: "resource_download",
  };
  const extra = alias[name];
  if (extra) track(extra, params);
  if (name === "form_start" && params.form === "inquiry")
    track("proposal_started", { form: "inquiry" });
  try {
    if (isProdHost()) {
      if (!process.env.NEXT_PUBLIC_GTM_ID) window.gtag?.("event", name, params);
      // Google Ads conversion: a delivered lead form (the event snippet from Google Ads, fired where the lead is confirmed)
      if (name === "generate_lead")
        window.gtag?.("event", "conversion", { send_to: ADS_LEAD_CONVERSION });
      // the same event as a plain dataLayer object, which is the form Tag Manager triggers ("Custom Event") read
      if (process.env.NEXT_PUBLIC_GTM_ID)
        window.dataLayer?.push({ event: name, ...params });
    }
    window.va?.("event", { name, data: flatten(params) });
    // Meta Pixel standard events (the pixel itself is in consent mode, so nothing is sent until analytics cookies are accepted).
    // No form values are sent: just the event.
    const meta = META_EVENTS[name];
    if (meta)
      window.fbq?.(
        ...(eventId
          ? ["track", meta, {}, { eventID: eventId }]
          : ["track", meta]),
      );
  } catch {}
}
function flatten(p: Record<string, unknown>) {
  const o: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(p))
    o[k] =
      typeof v === "object"
        ? JSON.stringify(v)
        : (v as string | number | boolean);
  return o;
}
