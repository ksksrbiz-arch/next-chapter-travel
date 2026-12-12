"use server";

import { getSql, dbConfigured } from "@/lib/db";
import { CONTACT_EMAIL } from "@/lib/site";

export interface LeadState {
  ok: boolean;
  message: string;
  errors?: Record<string, string>;
  /**
   * Set when the request could not be saved on our side. A prefilled mailto:
   * link so the traveler can send the exact same request from their own email
   * app in one tap. A lead is never silently dropped.
   */
  mailto?: string;
  /** What the traveler typed, echoed back so the form keeps it after a failed save. */
  values?: Partial<Record<keyof Lead, string>>;
}

type Lead = {
  full_name: string;
  email: string;
  phone: string;
  interest: string;
  travel_dates: string;
  party_size: string;
  budget: string;
  message: string;
};

const INTEREST_LABEL: Record<string, string> = {
  "theme-parks": "Theme parks & adventures",
  cruises: "Cruises & all-inclusive resorts",
  both: "Both, or not sure yet",
  "not-sure": "Just exploring",
};

/** Builds a prefilled email holding everything the traveler typed. */
function buildMailto(lead: Lead): string {
  const detail = (label: string, value: string) => (value ? `${label}: ${value}` : null);
  const lines = [
    "Hi Jessica and Wendy,",
    "",
    "I'd love help planning a trip. Here are my details:",
    "",
    `Name: ${lead.full_name}`,
    `Email: ${lead.email}`,
    detail("Phone", lead.phone),
    `Interested in: ${INTEREST_LABEL[lead.interest] ?? lead.interest}`,
    detail("Rough dates", lead.travel_dates),
    detail("Party size", lead.party_size),
    detail("Budget", lead.budget),
    ...(lead.message ? ["", lead.message] : []),
    "",
    "(Sent from the Plan your trip form on your website.)",
  ].filter((l): l is string => l !== null);

  const subject = `Trip planning request from ${lead.full_name}`;
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    lines.join("\n"),
  )}`;
}

const FALLBACK_MESSAGE =
  "We couldn't save your request on our side just now, so nothing has reached us yet. Tap the button below to send it from your email app. Everything you typed is already filled in.";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function submitLead(
  _prev: LeadState,
  formData: FormData,
): Promise<LeadState> {
  const get = (k: string) => (formData.get(k) as string | null)?.trim() ?? "";

  const lead: Lead = {
    full_name: get("full_name"),
    email: get("email"),
    phone: get("phone"),
    interest: get("interest") || "not-sure",
    travel_dates: get("travel_dates"),
    party_size: get("party_size"),
    budget: get("budget"),
    message: get("message"),
  };

  const errors: Record<string, string> = {};
  if (lead.full_name.length < 2) errors.full_name = "Just a touch more — what should we call you?";
  if (!EMAIL_RE.test(lead.email))
    errors.email = "Hmm, that email looks off — mind double-checking?";
  if (Object.keys(errors).length) {
    return { ok: false, message: "Almost there — just a couple of quick fixes below.", errors, values: lead };
  }

  // Honeypot — bots fill hidden fields; humans don't.
  if (get("company")) return { ok: true, message: "Thanks! We'll be in touch soon." };

  if (!dbConfigured()) {
    // No database wired yet. Never tell the traveler "thanks" for a request
    // nobody will see: hand it to their email app instead, fully prefilled.
    console.warn("[lead] DATABASE_URL not set; handing lead to the email fallback");
    return { ok: false, message: FALLBACK_MESSAGE, mailto: buildMailto(lead), values: lead };
  }

  try {
    const sql = getSql();
    await sql`
      insert into leads
        (full_name, email, phone, interest, travel_dates, party_size, budget, message)
      values
        (${lead.full_name}, ${lead.email}, ${lead.phone || null}, ${lead.interest},
         ${lead.travel_dates || null}, ${lead.party_size || null}, ${lead.budget || null},
         ${lead.message || null})
    `;

    // TODO: notify the team (Resend / MailerLite) using LEAD_NOTIFICATION_EMAIL.
    // Keep it out of the request path so a slow email provider never blocks
    // the traveler's confirmation.

    return { ok: true, message: "Thanks! One of us will be in touch within one business day." };
  } catch (err) {
    console.error("[lead] insert failed:", err);
    return { ok: false, message: FALLBACK_MESSAGE, mailto: buildMailto(lead), values: lead };
  }
}
