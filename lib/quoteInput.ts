export const MAX_TEXT_LENGTH = 1000;
export const MAX_SOURCE_LENGTH = 200;
export const MAX_LINK_LENGTH = 2000;
export const MAX_REASON_LENGTH = 1000;

const ALLOWED_PROTOCOLS = ["http:", "https:"];
const SCHEME_PATTERN = /^[a-z][a-z\d+.-]*:/i;
const DEFAULT_SCHEME = "https://";

export type QuoteInput = {
  text: string;
  source: string | null;
  link: string | null;
  reason: string | null;
  is_public: boolean;
};

export type QuoteFormValues = {
  text: string;
  source: string;
  link: string;
  reason: string;
  isPublic: boolean;
};

export type ParsedQuote =
  | { ok: true; input: QuoteInput }
  | { ok: false; field: "text" | "link"; message: string };

function optional(value: string): string | null {
  return value.trim() || null;
}

/** Returns the full address, or null when it is not a web link. */
export function normalizeLink(value: string): string | null {
  const candidate = SCHEME_PATTERN.test(value) ? value : DEFAULT_SCHEME + value;
  if (!URL.canParse(candidate)) return null;
  const url = new URL(candidate);
  const isWebLink = ALLOWED_PROTOCOLS.includes(url.protocol) && url.hostname.includes(".");
  return isWebLink && url.href.length <= MAX_LINK_LENGTH ? url.href : null;
}

export function parseQuoteForm(values: QuoteFormValues): ParsedQuote {
  const text = values.text.trim();
  if (!text) return { ok: false, field: "text", message: "Enter the quote." };

  const typedLink = optional(values.link);
  const link = typedLink && normalizeLink(typedLink);
  if (typedLink && !link) {
    return { ok: false, field: "link", message: "Enter a web address, like example.com/page." };
  }

  return {
    ok: true,
    input: {
      text,
      link,
      source: optional(values.source),
      reason: optional(values.reason),
      is_public: values.isPublic,
    },
  };
}
