"use client";

import { useId, useState } from "react";
import type { OwnQuote } from "@/lib/quotes";
import {
  MAX_LINK_LENGTH,
  MAX_REASON_LENGTH,
  MAX_SOURCE_LENGTH,
  MAX_TEXT_LENGTH,
  parseQuoteForm,
  type QuoteInput,
} from "@/lib/quoteInput";

type Props = {
  quote?: OwnQuote;
  submitLabel: string;
  onSave: (input: QuoteInput) => Promise<void>;
  onCancel: () => void;
};

type FormError = { field?: "text" | "link"; message: string };

export function QuoteForm({ quote, submitLabel, onSave, onCancel }: Props) {
  const id = useId();
  const [error, setError] = useState<FormError | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = parseQuoteForm({
      text: String(form.get("text")),
      source: String(form.get("source")),
      link: String(form.get("link")),
      reason: String(form.get("reason")),
      isPublic: form.has("isPublic"),
    });
    if (!parsed.ok) {
      setError(parsed);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSave(parsed.input);
    } catch {
      setError({ message: "Couldn't save the quote. Check your connection and try again." });
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor={`${id}-text`}>Quote</label>
      <textarea
        id={`${id}-text`}
        name="text"
        rows={3}
        maxLength={MAX_TEXT_LENGTH}
        defaultValue={quote?.text}
        aria-invalid={error?.field === "text"}
        autoFocus
      />
      <label htmlFor={`${id}-reason`}>Why this matters to me (optional, only you see this)</label>
      <textarea
        id={`${id}-reason`}
        name="reason"
        rows={2}
        maxLength={MAX_REASON_LENGTH}
        defaultValue={quote?.reason ?? ""}
      />
      <label htmlFor={`${id}-source`}>Source, such as a person or book (optional)</label>
      <input
        id={`${id}-source`}
        name="source"
        maxLength={MAX_SOURCE_LENGTH}
        defaultValue={quote?.source ?? ""}
      />
      <label htmlFor={`${id}-link`}>Link (optional)</label>
      <input
        id={`${id}-link`}
        name="link"
        inputMode="url"
        maxLength={MAX_LINK_LENGTH}
        defaultValue={quote?.link ?? ""}
        aria-invalid={error?.field === "link"}
      />
      <label className="checkbox">
        <input type="checkbox" name="isPublic" defaultChecked={quote?.is_public} />
        Share with everyone. Guests see it once it has been reviewed.
      </label>
      {error && <p role="alert">{error.message}</p>}
      <div className="form-actions">
        <button type="submit" disabled={busy}>
          {submitLabel}
        </button>
        <button type="button" className="link-button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
