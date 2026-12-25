// lib/bots.ts: one answer to "is this a crawler?", for the currency (proxy.ts) and the campaign counts (lib/campaign-events.ts).
import { userAgent } from "next/server";

/** Crawlers and AI assistants Next's own list does not name. "bot" must end a word, and CUBOT is an Android phone brand. */
const OTHER_BOTS = /(?<!cu)bot\b|crawler|spider|chatgpt-user|claude-user|perplexity-user|googleother|meta-external/i;

export function isBotAgent(headers: Headers): boolean {
  return userAgent({ headers }).isBot || OTHER_BOTS.test(headers.get("user-agent") ?? "");
}
