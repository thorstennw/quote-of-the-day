"use client";

import { useState } from "react";
import type { OwnQuote } from "@/lib/quotes";
import type { QuoteInput } from "@/lib/quoteInput";
import { QuoteForm } from "./QuoteForm";

type Props = {
  quote: OwnQuote;
  onUpdate: (id: number, input: Partial<QuoteInput>) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
};

type Mode = "view" | "edit" | "confirmDelete";

function visibility(quote: OwnQuote): string {
  if (!quote.is_public) return "Private";
  return quote.approved ? "Public" : "Public once reviewed";
}

export function QuoteItem({ quote, onUpdate, onDelete }: Props) {
  const [mode, setMode] = useState<Mode>("view");
  const [failed, setFailed] = useState(false);

  async function attempt(action: () => Promise<void>) {
    try {
      setFailed(false);
      await action();
    } catch {
      setFailed(true);
    }
  }

  if (mode === "edit") {
    return (
      <li>
        <QuoteForm
          quote={quote}
          submitLabel="Save changes"
          onCancel={() => setMode("view")}
          onSave={async (input) => {
            await onUpdate(quote.id, input);
            setMode("view");
          }}
        />
      </li>
    );
  }

  return (
    <li>
      <blockquote>{quote.text}</blockquote>
      {quote.source && <p>{quote.source}</p>}
      {quote.link && (
        <p>
          <a href={quote.link} target="_blank" rel="noopener noreferrer">
            {new URL(quote.link).hostname}
          </a>
        </p>
      )}
      {quote.reason && <p className="item-reason">{quote.reason}</p>}
      <div className="item-actions">
        <span className={quote.is_public ? "tag tag-public" : "tag"}>{visibility(quote)}</span>
        {mode === "confirmDelete" ? (
          <>
            <span>Delete this quote for good?</span>
            <button
              type="button"
              className="link-button danger"
              onClick={() => attempt(() => onDelete(quote.id))}
            >
              Delete
            </button>
            <button type="button" className="link-button" onClick={() => setMode("view")}>
              Keep
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="link-button"
              onClick={() => attempt(() => onUpdate(quote.id, { is_public: !quote.is_public }))}
            >
              {quote.is_public ? "Make private" : "Make public"}
            </button>
            <button type="button" className="link-button" onClick={() => setMode("edit")}>
              Edit
            </button>
            <button type="button" className="link-button" onClick={() => setMode("confirmDelete")}>
              Delete
            </button>
          </>
        )}
      </div>
      {failed && <p role="alert">That change wasn&apos;t saved. Try again.</p>}
    </li>
  );
}
