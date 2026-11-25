import { describe, expect, it } from "vitest";
import { normalizeEmail } from "../../../src/modules/identity/utils/normalize-email.js";

describe("normalizeEmail", () => {
  it("trims surrounding whitespace and lowercases the address", () => {
    expect(normalizeEmail("  Learner+course@Example.ORG  ")).toBe(
      "learner+course@example.org"
    );
  });

  it("does not rewrite provider-specific local-part syntax", () => {
    expect(normalizeEmail("first.last+class@example.org")).toBe(
      "first.last+class@example.org"
    );
  });
});
