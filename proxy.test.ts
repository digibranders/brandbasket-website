import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { config, currencyFor } from "./proxy";

// Next compiles each matcher as an anchored regular expression over the request path.
const [pattern = ""] = config.matcher;
const matches = (path: string): boolean => new RegExp(`^${pattern}$`).test(path);

describe("proxy matcher", () => {
  it("handles pages, including a CMS preview token that contains a dot", () => {
    for (const path of ["/", "/pricing", "/blog/some-post", "/blog/preview/abc123", "/blog/preview/eyJhbGciOi.payload.signature"]) expect(matches(path)).toBe(true);
  });

  it("still handles a page whose name only starts with o", () => {
    for (const path of ["/offers", "/o"]) expect(matches(path)).toBe(true);
  });

  it("leaves the API, built assets, the feed, the share image and files with an extension alone", () => {
    for (const path of ["/api/contact", "/o/K7Q2MX", "/o/k7q2mx", "/_next/static/chunks/app.js", "/opengraph-image", "/share/home", "/share/social", "/share/ecommerce", "/share/ecommerce-offer", "/blog/feed.xml", "/favicon.ico", "/robots.txt", "/sitemap.xml", "/llms.txt", "/blog/preview-notes.txt", "/blog/other/file.png"]) expect(matches(path)).toBe(false);
  });
});

describe("currencyFor", () => {
  const abroad = (agent: string): NextRequest => new NextRequest("https://www.brandbasket.in/pricing", { headers: { "user-agent": agent, "x-vercel-ip-country": "US" } });

  it("gives crawlers, AI assistants and our own markdown copy rupees wherever they fetch from", () => {
    for (const agent of ["Googlebot/2.1", "OAI-SearchBot/1.0", "PerplexityBot/1.0", "BrandbasketMarkdownBot/1.0"]) expect(currencyFor(abroad(agent)), agent).toBe("INR");
  });

  it("gives a person outside India dollars", () => {
    expect(currencyFor(abroad("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36"))).toBe("USD");
  });
});
