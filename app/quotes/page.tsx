"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { QuoteForm } from "@/components/QuoteForm";
import { QuoteItem } from "@/components/QuoteItem";
import { useSession } from "@/components/SessionProvider";
import type { QuoteInput } from "@/lib/quoteInput";
import { addQuote, deleteQuote, listOwnQuotes, updateQuote, type OwnQuote } from "@/lib/quotes";

export default function QuotesPage() {
  const router = useRouter();
  const { status } = useSession();
  const [quotes, setQuotes] = useState<OwnQuote[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (status === "guest") router.replace("/sign-in/");
    if (status !== "signedIn") return;
    let active = true;
    listOwnQuotes()
      .then((loaded) => active && setQuotes(loaded))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [status, router]);

  async function handleAdd(input: QuoteInput) {
    const added = await addQuote(input);
    setQuotes((current) => [added, ...(current ?? [])]);
    setAdding(false);
  }

  async function handleUpdate(id: number, input: Partial<QuoteInput>) {
    const updated = await updateQuote(id, input);
    setQuotes((current) => current?.map((quote) => (quote.id === id ? updated : quote)) ?? null);
  }

  async function handleDelete(id: number) {
    await deleteQuote(id);
    setQuotes((current) => current?.filter((quote) => quote.id !== id) ?? null);
  }

  return (
    <div className="page">
      <h1>My quotes</h1>
      {failed && <p role="alert">Couldn&apos;t load your quotes. Reload the page to try again.</p>}
      {!quotes && !failed && <p>Loading your quotes…</p>}
      {quotes && (
        <>
          {adding ? (
            <QuoteForm submitLabel="Add quote" onSave={handleAdd} onCancel={() => setAdding(false)} />
          ) : (
            <button type="button" onClick={() => setAdding(true)}>
              Add a quote
            </button>
          )}
          {quotes.length === 0 && !adding && (
            <p>Nothing here yet. Add a line that keeps you on track, and it will greet you on the home page.</p>
          )}
          <ul className="quote-list">
            {quotes.map((quote) => (
              <QuoteItem key={quote.id} quote={quote} onUpdate={handleUpdate} onDelete={handleDelete} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
