"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession } from "./SessionProvider";

export function SiteHeader() {
  const { status, signOut } = useSession();
  const [failed, setFailed] = useState(false);

  async function handleSignOut() {
    try {
      await signOut();
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <header className="site-header">
      <Link href="/" className="site-name">
        Quote of the Day
      </Link>
      <nav aria-label="Main">
        {status === "signedIn" && (
          <>
            <Link href="/quotes/">My quotes</Link>
            <button type="button" className="link-button" onClick={handleSignOut}>
              Sign out
            </button>
          </>
        )}
        {status === "guest" && <Link href="/sign-in/">Sign in</Link>}
      </nav>
      {failed && <p role="alert">Couldn&apos;t sign you out. Try again.</p>}
    </header>
  );
}
