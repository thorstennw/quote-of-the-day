import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeLink, parseQuoteForm } from "../lib/quoteInput.ts";

const emptyForm = { text: "", source: "", link: "", reason: "", isPublic: false };

test("a quote needs its text", () => {
  const parsed = parseQuoteForm({ ...emptyForm, text: "   " });

  assert.equal(parsed.ok, false);
});

test("blank optional fields are stored as null and the quote stays private", () => {
  const parsed = parseQuoteForm({ ...emptyForm, text: " Keep going. ", source: " " });

  assert.deepEqual(parsed, {
    ok: true,
    input: { text: "Keep going.", source: null, link: null, reason: null, is_public: false },
  });
});

test("a link without a scheme becomes https", () => {
  assert.equal(normalizeLink("example.com/page"), "https://example.com/page");
});

test("links that are not web addresses are refused", () => {
  for (const link of ["javascript:alert(1)", "data:text/html,x", "mailto:a@example.com", "nonsense"]) {
    assert.equal(normalizeLink(link), null, link);
  }
});

test("an unusable link is reported on the link field", () => {
  const parsed = parseQuoteForm({ ...emptyForm, text: "Keep going.", link: "javascript:alert(1)" });

  assert.equal(parsed.ok === false && parsed.field, "link");
});
