import { backend } from "./backend";
import type { QuoteInput } from "./quoteInput";

export type ShownQuote = {
  id: number;
  text: string;
  source: string | null;
  link: string | null;
  /** Present only on the user's own quotes. */
  reason?: string | null;
};

export type OwnQuote = QuoteInput & { id: number; approved: boolean };

const OWN_COLUMNS = "id, text, source, link, reason, is_public, approved";

type Result = { data: unknown; error: { message: string } | null };

function unwrap<T>({ data, error }: Result): T {
  if (error) throw new Error(error.message);
  return data as T;
}

async function randomQuote(fn: string, previousId?: number): Promise<ShownQuote | null> {
  const rows = unwrap<ShownQuote[]>(
    await backend().rpc(fn, { previous_id: previousId ?? null }),
  );
  return rows[0] ?? null;
}

export const randomOwnQuote = (previousId?: number) => randomQuote("random_own_quote", previousId);

export const randomPublicQuote = (previousId?: number) =>
  randomQuote("random_public_quote", previousId);

export async function listOwnQuotes(): Promise<OwnQuote[]> {
  return unwrap(
    await backend().from("quotes").select(OWN_COLUMNS).order("created_at", { ascending: false }),
  );
}

export async function addQuote(input: QuoteInput): Promise<OwnQuote> {
  return unwrap(await backend().from("quotes").insert(input).select(OWN_COLUMNS).single());
}

export async function updateQuote(id: number, input: Partial<QuoteInput>): Promise<OwnQuote> {
  return unwrap(
    await backend().from("quotes").update(input).eq("id", id).select(OWN_COLUMNS).single(),
  );
}

export async function deleteQuote(id: number): Promise<void> {
  unwrap(await backend().from("quotes").delete().eq("id", id));
}
