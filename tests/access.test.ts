// Runs against the local backend only: `npm run test:backend` while the app is running.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { createClient } from "@aws-amplifygen3/backend-client-js";

const LOCAL_KEY = "hpk_v1.local";
const STARTER_QUOTES = 8;
const { local } = JSON.parse(readFileSync("amplify.local.json", "utf8"));

type Backend = ReturnType<typeof createClient>;

const newClient = () => createClient(local.endpoint, LOCAL_KEY);
const amplifyLocal = (...args: string[]) => execFileSync("aws", ["amplifygen3", "local", ...args]);
const emails: string[] = [];

async function signedUpUser(name: string): Promise<Backend> {
  const client = newClient();
  const email = `${name}-${randomUUID()}@example.com`;
  const { error } = await client.auth.signUp.email({ email, password: randomUUID(), name });
  assert.equal(error, null);
  emails.push(email);
  return client;
}

async function add(client: Backend, values: object): Promise<{ id: number; approved: boolean }> {
  const { data, error } = await client.from("quotes").insert(values).select().single();
  assert.equal(error, null);
  return data;
}

/** Everything a guest can reach, by drawing until every public quote has very likely shown up. */
async function publicQuotes(): Promise<Record<string, unknown>[]> {
  const draws = await Promise.all(
    Array.from({ length: 150 }, () => newClient().rpc("random_public_quote", {})),
  );
  return draws.map(({ data, error }) => {
    assert.equal(error, null);
    return data[0];
  });
}

const approve = (id: number) =>
  amplifyLocal("db", "query", `update public.quotes set approved = true where id = ${id}`);

let anna: Backend;
let ben: Backend;
const guest = newClient();

before(async () => {
  [anna, ben] = await Promise.all([signedUpUser("anna"), signedUpUser("ben")]);
});

// Deleting a user deletes their quotes.
after(() => emails.forEach((email) => amplifyLocal("backend", "user", "delete", "--email", email, "--yes")));

test("quotes are private by default and only their owner can read them", async () => {
  const quote = await add(anna, { text: "Only mine" });

  const own = await anna.from("quotes").select("is_public").eq("id", quote.id);
  const others = await ben.from("quotes").select("id").eq("id", quote.id);
  const guests = await guest.from("quotes").select("id");

  assert.deepEqual(own.data, [{ is_public: false }]);
  assert.deepEqual(others.data, []);
  assert.equal(guests.error?.code, "42501");
});

test("another user can neither change nor delete a quote", async () => {
  const quote = await add(anna, { text: "Hands off" });

  const changed = await ben.from("quotes").update({ text: "Hacked" }).eq("id", quote.id).select();
  const deleted = await ben.from("quotes").delete().eq("id", quote.id).select();
  const kept = await anna.from("quotes").select("text").eq("id", quote.id);

  assert.deepEqual([changed.data, deleted.data], [[], []]);
  assert.deepEqual(kept.data, [{ text: "Hands off" }]);
});

test("users can neither approve quotes nor choose the owner", async () => {
  const quote = await add(anna, { text: "Approve me", is_public: true });

  const approved = await anna.from("quotes").update({ approved: true }).eq("id", quote.id);
  const inserted = await anna.from("quotes").insert({ text: "x", approved: true });
  const forged = await anna.from("quotes").insert({ text: "x", owner_id: "someone" });

  for (const { error } of [approved, inserted, forged]) assert.equal(error?.code, "42501");
});

test("guests get a public quote only once approved, without its reason or owner", async () => {
  const text = `Shared ${randomUUID()}`;
  const quote = await add(anna, { text, reason: "Personal", is_public: true });
  const beforeApproval = await publicQuotes();
  approve(quote.id);
  const afterApproval = await publicQuotes();

  assert.ok(!beforeApproval.some((shown) => shown.text === text));
  assert.deepEqual(
    afterApproval.find((shown) => shown.text === text),
    { id: quote.id, text, source: null, link: null },
  );
});

test("editing an approved quote sends it back to review, toggling visibility does not", async () => {
  const quote = await add(anna, { text: "Reviewed", is_public: true });
  approve(quote.id);

  const toggled = await anna.from("quotes").update({ is_public: false }).eq("id", quote.id).select("approved");
  const edited = await anna.from("quotes").update({ text: "Swapped" }).eq("id", quote.id).select("approved");

  assert.deepEqual([toggled.data, edited.data], [[{ approved: true }], [{ approved: false }]]);
});

test("another random quote differs from the previous one unless it is the only one", async () => {
  const only = await add(ben, { text: "First" });
  const again = await ben.rpc("random_own_quote", { previous_id: only.id });
  const second = await add(ben, { text: "Second" });
  const next = await ben.rpc("random_own_quote", { previous_id: only.id });

  assert.equal(again.data[0].id, only.id);
  assert.equal(next.data[0].id, second.id);
});

test("the database refuses links that could run code", async () => {
  const { error } = await anna.from("quotes").insert({ text: "x", link: "javascript:alert(1)" });

  assert.ok(error);
});

test("starter quotes are available to guests", async () => {
  const ids = new Set((await publicQuotes()).map((quote) => quote.id));

  assert.ok(ids.size >= STARTER_QUOTES, `saw ${ids.size}`);
});
