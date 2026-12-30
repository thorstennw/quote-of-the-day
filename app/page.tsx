"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "@/components/SessionProvider";
import { randomOwnQuote, randomPublicQuote, type ShownQuote } from "@/lib/quotes";

const POSTER_COLORS = ["pine", "marigold", "plum", "sky", "cobalt"];
const LONG_QUOTE_LENGTH = 180;

type Shown = { quote: ShownQuote | null; isOwn: boolean };

async function pickQuote(signedIn: boolean, previousId?: number): Promise<Shown> {
  const own = signedIn ? await randomOwnQuote(previousId) : null;
  if (own) return { quote: own, isOwn: true };
  return { quote: await randomPublicQuote(previousId), isOwn: false };
}

export default function HomePage() {
  const { status } = useSession();
  const signedIn = status === "signedIn";
  const [shown, setShown] = useState<Shown | null>(null);
  const [turn, setTurn] = useState(0);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (status === "checking") return;
    let active = true;
    pickQuote(signedIn)
      .then((next) => {
        if (!active) return;
        setShown(next);
        setFailed(false);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [status, signedIn]);

  async function showAnother() {
    setLoading(true);
    try {
      setShown(await pickQuote(signedIn, shown?.quote?.id));
      setTurn((current) => current + 1);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  const quote = shown?.quote;
  const color = POSTER_COLORS[turn % POSTER_COLORS.length];

  return (
    <div className={`poster poster-${color}`}>
      <div className="poster-body" aria-live="polite">
        {!shown && !failed && <p>Finding a quote…</p>}
        {shown && !quote && <p className="poster-text">No quotes to show yet.</p>}
        {quote && (
          <figure>
            <blockquote
              className={
                quote.text.length > LONG_QUOTE_LENGTH ? "poster-text poster-text-long" : "poster-text"
              }
            >
              {quote.text}
            </blockquote>
            <figcaption>
              {quote.source}
              {quote.link && (
                <a href={quote.link} target="_blank" rel="noopener noreferrer nofollow">
                  {quote.source ? "Read more" : "Open the source"}
                </a>
              )}
            </figcaption>
          </figure>
        )}
        {quote?.reason && (
          <div className="reason">
            <h2>Why this matters to me</h2>
            <p>{quote.reason}</p>
          </div>
        )}
      </div>
      {failed && <p role="alert">Couldn&apos;t load a quote. Check your connection and try again.</p>}
      <div className="poster-actions">
        <button type="button" onClick={showAnother} disabled={loading || status === "checking"}>
          {failed ? "Try again" : "Show another"}
        </button>
        {status === "guest" && <Link href="/sign-in/">Keep your own quotes</Link>}
        {signedIn && shown && !shown.isOwn && <Link href="/quotes/">Add your first quote</Link>}
      </div>
    </div>
  );
}
