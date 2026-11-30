import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { campaignFromSearch, CODE_ALPHABET, CODE_PATTERN, normaliseCode } from "./campaign-code";

// The platform repo sits beside this one on the owner's machine; CI does not have it, so the comparison is skipped there.
const PLATFORM_FILE = "../brandbasket-platform/packages/shared/src/lib/marketing-code.ts";

describe("normaliseCode", () => {
  it("upper-cases and drops spaces and hyphens", () => {
    expect(normaliseCode(" k7q-2mx ")).toBe("K7Q2MX");
    expect(normaliseCode("K7Q 2MX")).toBe("K7Q2MX");
  });

  it("accepts 4 to 6 characters", () => {
    for (const good of ["K7Q2", "k7q-2m", "K7Q2MX"]) expect(normaliseCode(good)).not.toBeNull();
  });

  it("refuses look-alike characters, the wrong length and nothing", () => {
    for (const bad of ["K7Q2M0", "K7Q2MI", "K7Q2ML", "K7Q2MU", "K7Q", "K7Q2MXX", ""]) expect(normaliseCode(bad)).toBeNull();
  });
});

describe.skipIf(!existsSync(PLATFORM_FILE))("the platform's copy", () => {
  it("has the same alphabet and pattern", () => {
    const source = readFileSync(PLATFORM_FILE, "utf8");
    expect(source).toContain(`CODE_ALPHABET = "${CODE_ALPHABET}"`);
    expect(source).toContain(String(CODE_PATTERN));
  });
});

describe("campaignFromSearch", () => {
  it("reads and normalises ?c=, and nothing else", () => {
    expect(campaignFromSearch("?c=k7q-2mx&utm_source=x")).toBe("K7Q2MX");
    expect(campaignFromSearch("?c=K7Q2M0")).toBeUndefined();
    expect(campaignFromSearch("?utm_campaign=K7Q2MX")).toBeUndefined();
    expect(campaignFromSearch("")).toBeUndefined();
  });
});
