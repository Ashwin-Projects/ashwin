import { describe, expect, it } from "vitest";
import { withBase } from "../src/lib/withBase";

describe("withBase", () => {
  it("leaves root paths alone when there is no base path", () => {
    expect(withBase("/x.pdf", "")).toBe("/x.pdf");
  });
  it("prefixes root paths with the base path", () => {
    expect(withBase("/x.pdf", "/ashwin-portfolio")).toBe("/ashwin-portfolio/x.pdf");
  });
  it("leaves in-page anchors alone", () => {
    expect(withBase("#research", "/b")).toBe("#research");
  });
  it("leaves absolute URLs alone", () => {
    expect(withBase("https://github.com/a", "/b")).toBe("https://github.com/a");
    expect(withBase("mailto:a@b.c", "/b")).toBe("mailto:a@b.c");
  });
  it("leaves protocol-relative URLs alone", () => {
    expect(withBase("//cdn.example/x", "/b")).toBe("//cdn.example/x");
  });
});
