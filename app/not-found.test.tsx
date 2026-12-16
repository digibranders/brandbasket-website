import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NOT_FOUND_COPY } from "@/content/errors";
import RootNotFound from "./not-found";

describe("root 404", () => {
  it("brands the addresses that never reach the site layout, such as /404 and unknown files", () => {
    const markup = renderToStaticMarkup(<RootNotFound />).replaceAll("&#x27;", "'");
    expect(markup).toContain(NOT_FOUND_COPY.title);
    expect(markup).toContain('href="/"');
    expect(markup).toContain('<main id="main">');
  });
});
