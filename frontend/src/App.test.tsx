import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App layout", () => {
  it("renders a responsive workspace without requiring market data", () => {
    const markup = renderToStaticMarkup(createElement(App));

    expect(markup).toContain("Seller Footprints");
    expect(markup).toContain("A clearer view of market positioning.");
    expect(markup).toContain("No analysis yet");
    expect(markup).toContain("No market data has been imported.");
    expect(markup).toContain("No live prices, live OI or intraday seller detection.");
  });
});
