"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "@/components/SessionProvider";
import { authErrorMessage } from "@/lib/authErrors";
import { backend } from "@/lib/backend";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";

export default function SignInPage() {
  const router = useRouter();
  const { status, refresh } = useSession();
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "signedIn") router.replace("/quotes/");
  }, [status, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setBusy(true);
    setError(null);
    const { auth } = backend();
    const result = isNew
      ? await auth.signUp.email({ email, password, name: email })
      : await auth.signIn.email({ email, password });
    if (result.error) setError(authErrorMessage(result.error));
    else await refresh();
    setBusy(false);
  }

  return (
    <div className="page page-narrow">
      <h1>{isNew ? "Create an account" : "Sign in"}</h1>
      <p>Your quotes stay private unless you choose to share one.</p>
      <form onSubmit={handleSubmit}>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={isNew ? "new-password" : "current-password"}
          minLength={isNew ? MIN_PASSWORD_LENGTH : undefined}
          aria-describedby={isNew ? "password-hint" : undefined}
          required
        />
        {isNew && (
          <p id="password-hint" className="hint">
            At least {MIN_PASSWORD_LENGTH} characters.
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy}>
          {isNew ? "Create account" : "Sign in"}
        </button>
      </form>
      {!isNew && (
        <p>
          <Link href="/reset-password/">Forgot your password?</Link>
        </p>
      )}
      <button
        type="button"
        className="link-button"
        onClick={() => {
          setIsNew(!isNew);
          setError(null);
        }}
      >
        {isNew ? "I already have an account" : "Create an account"}
      </button>
    </div>
  );
}
