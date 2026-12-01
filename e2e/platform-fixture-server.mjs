// e2e/platform-fixture-server.mjs: stands in for the platform's website routes during e2e tests and CI (plan 67, section 3.6),
// so the campaign flow is tested without a database. It answers like apps/customer's campaign-routes.ts: the same bearer check,
// the same bodies and statuses. It also records every event and lead the website sends, and shows them on /__test/records.
import { createServer } from "node:http";
import { CODES, TERMS } from "./campaign-codes.mjs";

const PORT = Number(process.env.PLATFORM_FIXTURE_PORT ?? 4020);
const TOKEN = process.env.LEADS_API_TOKEN;
/** A copy of the platform's code pattern (lib/campaign-code.ts has the website's). */
const CODE_PATTERN = /^[2-9A-HJKMNP-TV-Z]{4,6}$/;
const EVENTS = ["visit", "qr_visit", "price_click", "whatsapp_click", "booking_start"];

/** The platform's wording for a standee (packages/shared/src/lib/marketing-whatsapp.ts), with the code filled in and `{discount}` left. */
const whatsapp = (code) => ({
  opener: `Hi BrandBasket! I scanned the QR code on your standee in our building and I'm interested in your managed Ecommerce Store. Can you tell me more? Ref ${code}`,
  withDiscount: `Hi BrandBasket! I scanned the QR code on your standee in our building and I'm interested in your managed Ecommerce Store with the {discount} off. Can you tell me more? Ref ${code}`,
});
const campaign = (code, state, terms, destination = "offer_page") => ({ code, type: "standee", offer: "store", destination, state, endsOn: state === "ended" ? "2026-11-01" : "2027-01-31", whatsapp: whatsapp(code), terms });

const campaigns = {
  [CODES.LIVE]: campaign(CODES.LIVE, "live", TERMS.live),
  [CODES.PAUSED]: campaign(CODES.PAUSED, "paused", TERMS.live),
  [CODES.ENDED]: campaign(CODES.ENDED, "ended", TERMS.live),
  [CODES.NO_TESTIMONIAL]: campaign(CODES.NO_TESTIMONIAL, "live", TERMS.noTestimonial),
  [CODES.WHATSAPP]: campaign(CODES.WHATSAPP, "live", TERMS.live, "whatsapp"),
  [CODES.PRICING]: campaign(CODES.PRICING, "live", TERMS.live, "pricing_page"),
};
const defaultCampaign = campaign(CODES.DEFAULT, "live", TERMS.default);

const records = { events: [], leads: [] };

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(body === null ? undefined : JSON.stringify(body));
};

const readBody = (req) => new Promise((resolve) => {
  const chunks = [];
  req.on("data", (chunk) => chunks.push(chunk));
  req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
});

const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

createServer(async (req, res) => {
  const url = new URL(req.url, "http://fixture");
  if (url.pathname === "/__test/records") {
    if (req.method === "DELETE") {
      records.events.length = 0;
      records.leads.length = 0;
      return send(res, 204, null);
    }
    return send(res, 200, records);
  }
  if (req.headers.authorization !== `Bearer ${TOKEN}`) return send(res, 401, { error: "Not authorised." });

  if (req.method === "GET" && url.pathname.startsWith("/api/campaigns/")) {
    const code = decodeURIComponent(url.pathname.split("/")[3] ?? "");
    if (code === CODES.DOWN) return send(res, 503, { error: "Campaigns are not available right now." });
    if (code === "default") return send(res, 200, defaultCampaign);
    return campaigns[code] && CODE_PATTERN.test(code) ? send(res, 200, campaigns[code]) : send(res, 404, { error: "No such campaign." });
  }
  if (req.method === "POST" && url.pathname === "/api/campaign-events") {
    const body = parse(await readBody(req));
    if (body === null || typeof body.code !== "string" || !EVENTS.includes(body.event)) return send(res, 400, { error: "Send { code, event }." });
    // Like the platform: a well-formed body is always counted or dropped quietly, whatever the code.
    records.events.push({ code: body.code, event: body.event });
    return send(res, 204, null);
  }
  if (req.method === "POST" && url.pathname === "/api/leads") {
    const body = parse(await readBody(req));
    if (body === null) return send(res, 400, { error: "Invalid request." });
    records.leads.push(body);
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: "Not found" });
}).listen(PORT, () => console.log(`Platform fixture server on ${PORT}`));
