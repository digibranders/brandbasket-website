// e2e/campaign-codes.mjs: the campaigns the platform stand-in serves (e2e/platform-fixture-server.mjs), shared with e2e/campaign.spec.ts.
/** Whole major units; a currency with no offer is null. */
export const TERMS = {
  live: { INR: { campaign: 20000, testimonial: 10000 }, USD: { campaign: 500, testimonial: 250 } },
  noTestimonial: { INR: { campaign: 15000, testimonial: 0 }, USD: null },
  default: { INR: { campaign: 5000, testimonial: 2000 }, USD: { campaign: 100, testimonial: 50 } },
};

export const CODES = {
  LIVE: "K7Q2MX",
  PAUSED: "R5T8WZ",
  ENDED: "E3D9HN",
  NO_TESTIMONIAL: "N4Z8PT",
  DEFAULT: "H8A4YB",
  /** A campaign whose link opens a WhatsApp chat, not the offer page. */
  WHATSAPP: "W6M3KD",
  /** A campaign whose link opens the Pricing page (4 characters, like every new code). */
  PRICING: "P4G8",
  /** Answers 503, as a platform that is down does. */
  DOWN: "S3R6JC",
};
