"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useSession } from "@/components/SessionProvider";
import { authErrorMessage } from "@/lib/authErrors";
import { backend } from "@/lib/backend";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";

const RESET_PATH = "/reset-password/";

type FormProps = {
  children: React.ReactNode;
  submitLabel: string;
  /** Returns the message to show when it fails. */
  onSubmit: (form: FormData) => Promise<string | null>;
};

function ResetForm({ children, submitLabel, onSubmit }: FormProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    setError(await onSubmit(form));
    setBusy(false);
  }

  return (
    <form onSubmit={handleSubmit}>
      {children}
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy}>
        {submitLabel}
      </button>
    </form>
  );
}

function RequestLink() {
  const [sent, setSent] = useState(false);

  async function requestLink(form: FormData) {
    const { error } = await backend().auth.requestPasswordReset({
      email: String(form.get("email")),
      redirectTo: window.location.origin + RESET_PATH,
    });
    if (error) return authErrorMessage(error);
    setSent(true);
    return null;
  }

  if (sent) {
    return (
      <>
        <h1>Check your email</h1>
        {/* Doesn't say whether the account exists, so nobody can probe for addresses. */}
        <p role="status">
          If that address has an account, a link to choose a new password is on its way. It works for
          one hour. Check your spam folder if you don&apos;t see it.
        </p>
        <Link href="/sign-in/">Back to sign in</Link>
      </>
    );
  }

  return (
    <>
      <h1>Reset your password</h1>
      <p>Enter your email and we&apos;ll send you a link to choose a new password.</p>
      <ResetForm submitLabel="Send link" onSubmit={requestLink}>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </ResetForm>
      <Link href="/sign-in/">Back to sign in</Link>
    </>
  );
}

function ChoosePassword({ token }: { token: string }) {
  const { refresh } = useSession();
  const [changed, setChanged] = useState(false);

  async function changePassword(form: FormData) {
    const { error } = await backend().auth.resetPassword({
      token,
      newPassword: String(form.get("password")),
    });
    if (error) return authErrorMessage(error);
    // The reset ended every session on the server. Signing out drops this browser's cached
    // copy; an error only means there was no session left to end.
    await backend().auth.signOut();
    await refresh();
    setChanged(true);
    return null;
  }

  if (changed) {
    return (
      <>
        <h1>Password changed</h1>
        <p role="status">You can now sign in with your new password.</p>
        <Link href="/sign-in/">Sign in</Link>
      </>
    );
  }

  return (
    <>
      <h1>Choose a new password</h1>
      <ResetForm submitLabel="Change password" onSubmit={changePassword}>
        <label htmlFor="password">New password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          aria-describedby="password-hint"
          required
        />
        <p id="password-hint" className="hint">
          At least {MIN_PASSWORD_LENGTH} characters.
        </p>
      </ResetForm>
      <Link href={RESET_PATH}>Send me a new link</Link>
    </>
  );
}

function ResetPassword() {
  const token = useSearchParams().get("token");
  return token ? <ChoosePassword token={token} /> : <RequestLink />;
}

export default function ResetPasswordPage() {
  return (
    <div className="page page-narrow">
      <Suspense>
        <ResetPassword />
      </Suspense>
    </div>
  );
}
