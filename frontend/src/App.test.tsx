import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App foundation", () => {
  it("renders the application shell without requiring market data", () => {
    const markup = renderToStaticMarkup(createElement(App));

    expect(markup).toContain("NIFTY SELLER FOOTPRINTS");
    expect(markup).toContain("Application foundation");
    expect(markup).toContain("No market data has been imported.");
  });
});
