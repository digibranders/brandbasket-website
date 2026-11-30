// lib/campaign-code.ts: a copy of the platform's packages/shared/src/lib/marketing-code.ts (plan 67). lib/campaign-code.test.ts fails if the alphabets differ.
/** No 0, O, 1, I, L or U: nothing that reads as another character when typed from a printout. */
export const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
/** New codes have 4 characters; the 6 character codes made earlier stay valid (plan 67, D19). */
export const CODE_PATTERN = /^[2-9A-HJKMNP-TV-Z]{4,6}$/;

/** Upper-cases, drops spaces and hyphens, and returns null unless the result is a valid campaign code. */
export function normaliseCode(input: string): string | null {
  const code = input.toUpperCase().replace(/[\s-]/g, "");
  return CODE_PATTERN.test(code) ? code : null;
}

/** The campaign code in a page address (`?c=`), normalised, or undefined. Client safe: this is how a form learns which campaign the visitor came from, with no cookie. */
export function campaignFromSearch(search: string): string | undefined {
  return normaliseCode(new URLSearchParams(search).get("c") ?? "") ?? undefined;
}
