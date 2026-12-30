// Runs against the local backend only: `npm run test:backend` while the app is running.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { createClient } from "@aws-amplifygen3/backend-client-js";

const LOCAL_KEY = "hpk_v1.local";
const PAGE = "http://localhost:3000/reset-password/";
const MAIL_TIMEOUT_MS = 10_000;
const MAIL_POLL_MS = 250;
const { local } = JSON.parse(readFileSync("amplify.local.json", "utf8"));
const mailbox = `http://localhost:${local.mail_port ?? 8025}/api/v1`;

const newClient = () => createClient(local.endpoint, LOCAL_KEY);
const email = `reset-${randomUUID()}@example.com`;

after(() =>
  execFileSync("aws", ["amplifygen3", "local", "backend", "user", "delete", "--email", email, "--yes"]),
);

/** Signs in without the SDK, which would answer from its own cached session. */
async function serverSession(password: string) {
  const headers = { apikey: LOCAL_KEY, "content-type": "application/json", origin: "http://localhost:3000" };
  const signedIn = await fetch(`${local.endpoint}/auth/sign-in/email`, {
    method: "POST",
    headers,
    body: JSON.stringify({ email, password }),
  });
  assert.equal(signedIn.status, 200);
  const cookie = signedIn.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  return {
    isActive: async () =>
      (await fetch(`${local.endpoint}/auth/token`, { headers: { ...headers, cookie } })).ok,
  };
}

/** Follows the emailed link the way a browser does and returns the token our page receives. */
async function tokenFromEmail(): Promise<string> {
  const deadline = Date.now() + MAIL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const query = encodeURIComponent(`to:${email}`);
    const { messages } = await (await fetch(`${mailbox}/search?query=${query}`)).json();
    if (messages.length > 0) {
      const { Text } = await (await fetch(`${mailbox}/message/${messages[0].ID}`)).json();
      const link = Text.match(/https?:\/\/\S+/)[0];
      const { headers } = await fetch(link, { redirect: "manual" });
      const target = new URL(headers.get("location")!);
      assert.equal(target.origin + target.pathname, PAGE);
      return target.searchParams.get("token")!;
    }
    await new Promise((resolve) => setTimeout(resolve, MAIL_POLL_MS));
  }
  throw new Error("The reset email did not arrive.");
}

test("a reset link changes the password once and signs out other devices", async () => {
  const oldPassword = randomUUID();
  const newPassword = randomUUID();
  await newClient().auth.signUp.email({ email, password: oldPassword, name: email });
  const otherDevice = await serverSession(oldPassword);
  const activeBefore = await otherDevice.isActive();
  const visitor = newClient();

  const requested = await visitor.auth.requestPasswordReset({ email, redirectTo: PAGE });
  const token = await tokenFromEmail();
  const changed = await visitor.auth.resetPassword({ token, newPassword });
  const reused = await visitor.auth.resetPassword({ token, newPassword: randomUUID() });
  const oldSignIn = await newClient().auth.signIn.email({ email, password: oldPassword });
  const newSignIn = await newClient().auth.signIn.email({ email, password: newPassword });
  const activeAfter = await otherDevice.isActive();

  assert.deepEqual([requested.error, changed.error, newSignIn.error], [null, null, null]);
  assert.equal(reused.error?.code, "INVALID_TOKEN");
  assert.equal(oldSignIn.error?.code, "INVALID_EMAIL_OR_PASSWORD");
  assert.deepEqual([activeBefore, activeAfter], [true, false]);
});

test("a request for an unknown address looks the same as for a real one", async () => {
  const { error } = await newClient().auth.requestPasswordReset({
    email: `nobody-${randomUUID()}@example.com`,
    redirectTo: PAGE,
  });

  assert.equal(error, null);
});
